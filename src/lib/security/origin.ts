import { getServerEnv, publicEnv } from "@/lib/env";

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_TIMEOUT_MS = 5_000;

export interface TurnstileVerificationResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
}

function parseOrigin(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed === "null") {
    return null;
  }
  try {
    const url = new URL(trimmed);
    return url.origin === "null" ? null : url.origin;
  } catch {
    return null;
  }
}

/**
 * Validates Origin / Referer on mutating HTTP requests when present.
 * Allows same-origin requests, an optional explicit allowedOrigin, and
 * the configured NEXT_PUBLIC_APP_URL origin.
 */
export function isAllowedOrigin(request: Request, allowedOrigin?: string): boolean {
  if (SAFE_HTTP_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();

  if (!originHeader && !refererHeader) {
    if (secFetchSite === "cross-site" && !allowedOrigin) {
      return false;
    }
    return true;
  }

  const allowedOrigins = new Set<string>();

  const requestOrigin = parseOrigin(request.url);
  if (requestOrigin) {
    allowedOrigins.add(requestOrigin);
  }

  const hostHeader =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ??
    request.headers.get("host")?.trim();
  if (hostHeader) {
    const protoHeader = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const requestProto = requestOrigin ? new URL(requestOrigin).protocol.replace(":", "") : "http";
    const proto = protoHeader === "https" || protoHeader === "http" ? protoHeader : requestProto;
    const hostOrigin = parseOrigin(`${proto}://${hostHeader}`);
    if (hostOrigin) {
      allowedOrigins.add(hostOrigin);
    }
  }

  const explicitOrigin = parseOrigin(allowedOrigin);
  if (explicitOrigin) {
    allowedOrigins.add(explicitOrigin);
  }

  const configuredAppOrigin = parseOrigin(
    process.env.NEXT_PUBLIC_APP_URL ?? publicEnv.NEXT_PUBLIC_APP_URL
  );
  if (configuredAppOrigin) {
    allowedOrigins.add(configuredAppOrigin);
  }

  if (originHeader !== null) {
    const parsedOrigin = parseOrigin(originHeader);
    return parsedOrigin !== null && allowedOrigins.has(parsedOrigin);
  }

  const parsedReferer = parseOrigin(refererHeader);
  return parsedReferer !== null && allowedOrigins.has(parsedReferer);
}

/**
 * Verifies a Cloudflare Turnstile token when TURNSTILE_SECRET_KEY is configured.
 * Gracefully skips verification when TURNSTILE_SECRET_KEY is unset.
 */
export async function verifyTurnstileToken(
  token?: string,
  remoteIp?: string
): Promise<TurnstileVerificationResult> {
  const { TURNSTILE_SECRET_KEY } = getServerEnv();
  if (!TURNSTILE_SECRET_KEY) {
    return { ok: true, skipped: true };
  }

  const trimmedToken = token?.trim();
  if (!trimmedToken) {
    return { ok: false, reason: "missing_token" };
  }

  const formBody = new URLSearchParams({
    secret: TURNSTILE_SECRET_KEY,
    response: trimmedToken,
  });
  if (remoteIp && remoteIp.trim().length > 0) {
    formBody.set("remoteip", remoteIp.trim());
  }

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formBody.toString(),
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    });

    if (!response.ok) {
      return { ok: false, reason: "verification_unavailable" };
    }

    const payload = (await response.json()) as { success?: boolean };
    if (payload.success === true) {
      return { ok: true };
    }

    return { ok: false, reason: "verification_failed" };
  } catch {
    return { ok: false, reason: "verification_error" };
  }
}
