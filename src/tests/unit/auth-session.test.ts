import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AuthSessionError,
  DEFAULT_RETURN_TO,
  getVerifiedSession,
  requireActiveToolkitUser,
  requireAuthenticatedSession,
  sanitizeReturnTo,
} from "@/lib/auth/session";
import {
  createLocalSessionToken,
  getLocalSessionCookieOptions,
  verifyLocalSessionToken,
} from "@/lib/auth/workos";
import { resetServerEnvCache } from "@/lib/env";

const ORIGINAL_ENV = { ...process.env };

function restoreEnv(): void {
  vi.unstubAllEnvs();
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) {
      delete process.env[key];
    }
  }
  Object.assign(process.env, ORIGINAL_ENV);
  resetServerEnvCache();
}

describe("sanitizeReturnTo", () => {
  it("falls back to /funnel for empty, null, or undefined inputs", () => {
    expect(sanitizeReturnTo()).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo(null)).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("   ")).toBe(DEFAULT_RETURN_TO);
  });

  it("blocks external URLs, protocol-relative URLs, backslashes, and schemes", () => {
    expect(sanitizeReturnTo("https://evil.com")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("http://evil.com/funnel")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("//evil.com")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("///evil.com")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("javascript:alert(1)")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("data:text/html,<script>alert(1)</script>")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("/\\evil.com")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("\\evil.com")).toBe(DEFAULT_RETURN_TO);
    expect(sanitizeReturnTo("/funnel\r\nSet-Cookie: evil=1")).toBe(DEFAULT_RETURN_TO);
  });

  it("allows relative same-origin paths and query strings", () => {
    expect(sanitizeReturnTo("/funnel")).toBe("/funnel");
    expect(sanitizeReturnTo("/requirements?tab=1")).toBe("/requirements?tab=1");
    expect(sanitizeReturnTo("/account")).toBe("/account");
    expect(sanitizeReturnTo("/sales-funnel-calculator?source=home")).toBe(
      "/sales-funnel-calculator?source=home"
    );
  });
});

describe("HMAC local session tokens & fail-closed behavior", () => {
  beforeEach(() => {
    restoreEnv();
    vi.stubEnv("NODE_ENV", "test");
    delete process.env.WORKOS_CLIENT_ID;
    delete process.env.WORKOS_API_KEY;
    delete process.env.WORKOS_COOKIE_PASSWORD;
    delete process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI;
    process.env.AUTH_SESSION_SECRET = "unit-test-session-secret-32-chars!!";
    resetServerEnvCache();
  });

  afterEach(() => {
    restoreEnv();
  });

  it("creates and verifies a valid HMAC-SHA256 session token", async () => {
    const nowMs = 1_700_000_000_000;
    const token = await createLocalSessionToken({
      userId: "11111111-1111-4111-8111-111111111111",
      email: "User@Example.com",
      providerUserId: "prov-hash-123",
      sessionId: "sess-123",
      ttlSeconds: 3600,
      nowMs,
    });

    const verified = await verifyLocalSessionToken(token, nowMs + 60_000);
    expect(verified).not.toBeNull();
    expect(verified).toMatchObject({
      sessionId: "sess-123",
      userId: "11111111-1111-4111-8111-111111111111",
      authProvider: "local_test_harness",
      email: "user@example.com",
      providerUserId: "prov-hash-123",
    });
    expect(verified!.exp).toBe(Math.floor(nowMs / 1000) + 3600);
  });

  it("rejects expired tokens", async () => {
    const nowMs = 1_700_000_000_000;
    const token = await createLocalSessionToken({
      userId: "11111111-1111-4111-8111-111111111111",
      email: "user@example.com",
      providerUserId: "prov-hash-123",
      ttlSeconds: 60,
      nowMs,
    });

    expect(await verifyLocalSessionToken(token, nowMs + 60_000)).toBeNull();
    expect(await verifyLocalSessionToken(token, nowMs + 120_000)).toBeNull();
  });

  it("rejects tampered payloads, tampered signatures, and malformed tokens", async () => {
    const nowMs = 1_700_000_000_000;
    const token = await createLocalSessionToken({
      userId: "11111111-1111-4111-8111-111111111111",
      email: "user@example.com",
      providerUserId: "prov-hash-123",
      nowMs,
    });

    const [payloadPart, sigPart] = token.split(".");
    expect(payloadPart).toBeTruthy();
    expect(sigPart).toBeTruthy();

    // Tamper signature
    const flippedSig = (sigPart![0] === "A" ? "B" : "A") + sigPart!.slice(1);
    expect(await verifyLocalSessionToken(`${payloadPart}.${flippedSig}`, nowMs)).toBeNull();

    // Tamper payload
    const forgedPayload = Buffer.from(
      JSON.stringify({
        sessionId: "sess-evil",
        userId: "22222222-2222-4222-8222-222222222222",
        authProvider: "local_test_harness",
        email: "admin@example.com",
        providerUserId: "evil",
        iat: Math.floor(nowMs / 1000),
        exp: Math.floor(nowMs / 1000) + 3600,
      })
    ).toString("base64url");
    expect(await verifyLocalSessionToken(`${forgedPayload}.${sigPart}`, nowMs)).toBeNull();

    // Malformed tokens
    expect(await verifyLocalSessionToken("", nowMs)).toBeNull();
    expect(await verifyLocalSessionToken("not-a-token", nowMs)).toBeNull();
    expect(await verifyLocalSessionToken("a.b.c", nowMs)).toBeNull();
  });

  it("rejects tokens signed with a different secret", async () => {
    const nowMs = 1_700_000_000_000;
    const token = await createLocalSessionToken({
      userId: "11111111-1111-4111-8111-111111111111",
      email: "user@example.com",
      providerUserId: "prov-hash-123",
      nowMs,
    });

    process.env.AUTH_SESSION_SECRET = "completely-different-secret-key-32!";
    resetServerEnvCache();

    expect(await verifyLocalSessionToken(token, nowMs)).toBeNull();
  });

  it("fails closed in production when WorkOS is unconfigured and harness is disabled", async () => {
    const nowMs = 1_700_000_000_000;
    const devToken = await createLocalSessionToken({
      userId: "11111111-1111-4111-8111-111111111111",
      email: "user@example.com",
      providerUserId: "prov-hash-123",
      nowMs,
    });

    vi.stubEnv("NODE_ENV", "production");
    delete process.env.JAS_LOCAL_E2E_AUTH_HARNESS;
    resetServerEnvCache();

    await expect(
      createLocalSessionToken({
        userId: "11111111-1111-4111-8111-111111111111",
        email: "user@example.com",
        providerUserId: "prov-hash-123",
        nowMs,
      })
    ).rejects.toThrow();

    expect(await verifyLocalSessionToken(devToken, nowMs)).toBeNull();
    expect(await getVerifiedSession()).toBeNull();
  });

  it("sets HttpOnly, SameSite=Lax, Path=/, and Secure in production for cookie options", () => {
    vi.stubEnv("NODE_ENV", "test");
    resetServerEnvCache();
    expect(getLocalSessionCookieOptions(3600)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: false,
      maxAge: 3600,
    });

    vi.stubEnv("NODE_ENV", "production");
    resetServerEnvCache();
    expect(getLocalSessionCookieOptions(3600)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: true,
      maxAge: 3600,
    });
  });

  it("returns null from getVerifiedSession when DB is unavailable and throws 401 from require helpers", async () => {
    delete process.env.DATABASE_URL;
    resetServerEnvCache();

    const token = await createLocalSessionToken({
      userId: "11111111-1111-4111-8111-111111111111",
      email: "user@example.com",
      providerUserId: "prov-hash-123",
    });

    const req = new Request("http://localhost:3000/funnel", {
      headers: {
        cookie: `jas_tools_session=${token}`,
      },
    });

    expect(await getVerifiedSession(req)).toBeNull();

    await expect(requireAuthenticatedSession(req)).rejects.toThrowError(AuthSessionError);
    try {
      await requireAuthenticatedSession(req);
    } catch (err) {
      expect(err).toBeInstanceOf(AuthSessionError);
      expect((err as AuthSessionError).status).toBe(401);
    }

    await expect(requireActiveToolkitUser(req)).rejects.toThrowError(AuthSessionError);
  });
});
