import type { NextRequest, NextResponse } from "next/server";
import type { HandleAuthOptions } from "@workos-inc/authkit-nextjs";
import { getServerEnv, isLocalAuthHarnessEnabled, isWorkOsConfigured } from "@/lib/env";

export const LOCAL_SESSION_COOKIE_NAME = "jas_tools_session" as const;
export const WORKOS_SESSION_COOKIE_NAME = "wos-session" as const;
export const LOCAL_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const DEV_ONLY_FALLBACK_SESSION_SECRET =
  "jas-tools-dev-only-session-secret-do-not-use-in-production";

export interface LocalSessionPayload {
  sessionId: string;
  userId: string;
  authProvider: "local_test_harness";
  email: string;
  providerUserId: string;
  iat: number;
  exp: number;
}

export interface CreateLocalSessionTokenInput {
  userId: string;
  email: string;
  providerUserId: string;
  sessionId?: string;
  ttlSeconds?: number;
  nowMs?: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array | null {
  if (!value || !/^[A-Za-z0-9_-]+$/.test(value)) {
    return null;
  }
  const padded =
    value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function getHmacSecret(): string | null {
  if (!isLocalAuthHarnessEnabled()) {
    return null;
  }
  const env = getServerEnv();
  if (env.AUTH_SESSION_SECRET) {
    return env.AUTH_SESSION_SECRET;
  }
  if (env.NODE_ENV !== "production") {
    return DEV_ONLY_FALLBACK_SESSION_SECRET;
  }
  return null;
}

async function importHmacKey(secret: string, usage: KeyUsage): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage]
  );
}

/**
 * Signs a local test-harness session token using HMAC-SHA256.
 * Fails closed (throws) if WorkOS is configured or local harness auth is disabled.
 */
export async function createLocalSessionToken(
  input: CreateLocalSessionTokenInput
): Promise<string> {
  const secret = getHmacSecret();
  if (!secret) {
    throw new Error(
      "Local session signing is disabled because WorkOS is configured or local harness auth is not permitted."
    );
  }

  const nowSeconds = Math.floor((input.nowMs ?? Date.now()) / 1000);
  const ttl = input.ttlSeconds ?? LOCAL_SESSION_TTL_SECONDS;
  const payload: LocalSessionPayload = {
    sessionId: input.sessionId ?? globalThis.crypto.randomUUID(),
    userId: input.userId,
    authProvider: "local_test_harness",
    email: input.email.trim().toLowerCase(),
    providerUserId: input.providerUserId,
    iat: nowSeconds,
    exp: nowSeconds + ttl,
  };

  const encoder = new TextEncoder();
  const encodedPayload = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret, "sign");
  const signatureBuffer = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(encodedPayload)
  );
  const encodedSignature = toBase64Url(new Uint8Array(signatureBuffer));
  return `${encodedPayload}.${encodedSignature}`;
}

/**
 * Verifies an HMAC-SHA256 signed local session token.
 * Fails closed (returns null) when local harness auth is disabled, expired, or tampered.
 */
export async function verifyLocalSessionToken(
  token: string | undefined | null,
  nowMs: number = Date.now()
): Promise<LocalSessionPayload | null> {
  if (!token || typeof token !== "string") {
    return null;
  }
  const secret = getHmacSecret();
  if (!secret) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [encodedPayload, encodedSignature] = parts;
  if (!encodedPayload || !encodedSignature) {
    return null;
  }

  const signatureBytes = fromBase64Url(encodedSignature);
  if (!signatureBytes) {
    return null;
  }

  try {
    const encoder = new TextEncoder();
    const key = await importHmacKey(secret, "verify");
    const isValid = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes as BufferSource,
      encoder.encode(encodedPayload)
    );
    if (!isValid) {
      return null;
    }

    const payloadBytes = fromBase64Url(encodedPayload);
    if (!payloadBytes) {
      return null;
    }
    const decoded = new TextDecoder().decode(payloadBytes);
    const parsed = JSON.parse(decoded) as Partial<LocalSessionPayload>;

    if (
      !parsed ||
      typeof parsed.sessionId !== "string" ||
      !parsed.sessionId ||
      typeof parsed.userId !== "string" ||
      !parsed.userId ||
      parsed.authProvider !== "local_test_harness" ||
      typeof parsed.email !== "string" ||
      !parsed.email ||
      typeof parsed.providerUserId !== "string" ||
      !parsed.providerUserId ||
      typeof parsed.exp !== "number" ||
      !Number.isFinite(parsed.exp) ||
      typeof parsed.iat !== "number" ||
      !Number.isFinite(parsed.iat)
    ) {
      return null;
    }

    const nowSeconds = Math.floor(nowMs / 1000);
    if (parsed.exp <= nowSeconds) {
      return null;
    }

    return parsed as LocalSessionPayload;
  } catch {
    return null;
  }
}

export function getLocalSessionCookieOptions(maxAgeSeconds: number = LOCAL_SESSION_TTL_SECONDS): {
  httpOnly: true;
  sameSite: "lax";
  path: "/";
  secure: boolean;
  maxAge: number;
} {
  const env = getServerEnv();
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: env.NODE_ENV === "production",
    maxAge: maxAgeSeconds,
  };
}

export async function getWorkOsSignInUrl(options?: { returnTo?: string }): Promise<string> {
  if (!isWorkOsConfigured()) {
    throw new Error("WorkOS AuthKit is not configured.");
  }
  const { getSignInUrl } = await import("@workos-inc/authkit-nextjs");
  return getSignInUrl(options);
}

export async function getWorkOsSignUpUrl(options?: { returnTo?: string }): Promise<string> {
  if (!isWorkOsConfigured()) {
    throw new Error("WorkOS AuthKit is not configured.");
  }
  const { getSignUpUrl } = await import("@workos-inc/authkit-nextjs");
  return getSignUpUrl(options);
}

export async function getWorkOsAuthSession(): Promise<{
  user: { id: string; email: string; emailVerified?: boolean };
  sessionId: string;
} | null> {
  if (!isWorkOsConfigured()) {
    return null;
  }
  try {
    const { withAuth } = await import("@workos-inc/authkit-nextjs");
    const auth = await withAuth({ ensureSignedIn: false });
    if (!auth.user || !auth.user.id || !auth.user.email) {
      return null;
    }
    return {
      user: {
        id: auth.user.id,
        email: auth.user.email,
        emailVerified: auth.user.emailVerified,
      },
      sessionId: auth.sessionId,
    };
  } catch {
    return null;
  }
}

export async function signOutWorkOs(options?: { returnTo?: string }): Promise<void> {
  if (!isWorkOsConfigured()) {
    return;
  }
  const { signOut } = await import("@workos-inc/authkit-nextjs");
  await signOut(options);
}

export async function handleWorkOsCallback(
  request: NextRequest,
  options: HandleAuthOptions = {}
): Promise<Response> {
  if (!isWorkOsConfigured()) {
    throw new Error("WorkOS AuthKit is not configured.");
  }
  const { handleAuth } = await import("@workos-inc/authkit-nextjs");
  const handler = handleAuth(options);
  return handler(request);
}

export async function runWorkOsAuthkitMiddleware(request: NextRequest): Promise<{
  authenticated: boolean;
  nextResponse: () => NextResponse;
  applyResponseHeaders: (response: NextResponse) => NextResponse;
}> {
  const {
    authkit,
    handleAuthkitHeaders,
    partitionAuthkitHeaders,
    applyResponseHeaders: applyAuthkitResponseHeaders,
  } = await import("@workos-inc/authkit-nextjs");
  const { session, headers } = await authkit(request);
  return {
    authenticated: Boolean(session.user),
    nextResponse: () => handleAuthkitHeaders(request, headers),
    applyResponseHeaders: (response: NextResponse) => {
      const { responseHeaders } = partitionAuthkitHeaders(request, headers);
      return applyAuthkitResponseHeaders(response, responseHeaders);
    },
  };
}
