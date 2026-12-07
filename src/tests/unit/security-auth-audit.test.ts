import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { publicEnv, getServerEnv, isLocalAuthHarnessEnabled, resetServerEnvCache } from "@/lib/env";
import { sanitizeCsvCell, serializeRowsToCsv } from "@/lib/internal/exports";
import { logApiError, logApiEvent } from "@/lib/monitoring/logger";
import { SENSITIVE_LOG_KEYS, redactSensitiveData } from "@/lib/security";
import { isAllowedOrigin } from "@/lib/security/origin";

describe("Security & Auth Audit Regression Tests", () => {
  const originalEnv = { ...process.env };
  const originalWindow = (globalThis as { window?: unknown }).window;

  beforeEach(() => {
    resetServerEnvCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetServerEnvCache();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
    vi.restoreAllMocks();
  });

  describe("Logger & SENSITIVE_LOG_KEYS redaction of WorkOS, session, and verification secrets", () => {
    const authSecretKeys = [
      "workosApiKey",
      "WORKOS_API_KEY",
      "cookiePassword",
      "WORKOS_COOKIE_PASSWORD",
      "authSessionSecret",
      "AUTH_SESSION_SECRET",
      "verificationCode",
      "code",
      "jas_tools_session",
      "wos-session",
    ] as const;

    it("includes all WorkOS, session, and verification code keys in SENSITIVE_LOG_KEYS", () => {
      for (const key of authSecretKeys) {
        expect(SENSITIVE_LOG_KEYS.has(key)).toBe(true);
      }
    });

    it("redacts all auth/session/code keys in redactSensitiveData", () => {
      const input: Record<string, unknown> = {
        safeField: "ok",
        nested: {},
      };
      for (const key of authSecretKeys) {
        input[key] = `secret-${key}-value`;
        (input.nested as Record<string, unknown>)[key] = `nested-${key}-value`;
      }

      const redacted = redactSensitiveData(input);
      expect(redacted.safeField).toBe("ok");
      for (const key of authSecretKeys) {
        expect(redacted[key]).toBe("[REDACTED]");
        expect((redacted.nested as Record<string, unknown>)[key]).toBe("[REDACTED]");
      }
    });

    it("redacts all auth/session/code keys in logApiEvent and logApiError", () => {
      const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const meta: Record<string, unknown> = { routeHint: "/auth/callback" };
      for (const key of authSecretKeys) {
        meta[key] = `raw-${key}-123456`;
      }

      const eventEntry = logApiEvent({
        event: "auth.audit.test_event",
        route: "/api/auth/harness-verify",
        status: 200,
        requestId: "req-audit-1",
        meta,
      });

      const errorEntry = logApiError({
        event: "auth.audit.test_error",
        route: "/api/auth/me",
        status: 500,
        requestId: "req-audit-2",
        error: new Error("auth failure"),
        meta,
      });

      for (const key of authSecretKeys) {
        expect(eventEntry.meta?.[key]).toBe("[REDACTED]");
        expect(errorEntry.meta?.[key]).toBe("[REDACTED]");
      }

      const infoSerialized = String(infoSpy.mock.calls[0]?.[0] ?? "");
      const errorSerialized = String(errorSpy.mock.calls[0]?.[0] ?? "");
      for (const key of authSecretKeys) {
        expect(infoSerialized).not.toContain(`raw-${key}-123456`);
        expect(errorSerialized).not.toContain(`raw-${key}-123456`);
      }
    });
  });

  describe("NEXT_PUBLIC_* client bundle isolation", () => {
    it("exposes only NEXT_PUBLIC_* keys in publicEnv and excludes all server secrets", () => {
      for (const key of Object.keys(publicEnv)) {
        expect(key.startsWith("NEXT_PUBLIC_")).toBe(true);
      }

      const forbiddenKeys = [
        "DATABASE_URL",
        "JAS_API_SECRET",
        "TURNSTILE_SECRET_KEY",
        "WORKOS_API_KEY",
        "WORKOS_COOKIE_PASSWORD",
        "WORKOS_CLIENT_ID",
        "AUTH_SESSION_SECRET",
      ];
      for (const forbidden of forbiddenKeys) {
        expect(forbidden in publicEnv).toBe(false);
      }
    });

    it("throws when getServerEnv() is invoked in a browser context (window defined)", () => {
      (globalThis as { window?: unknown }).window = {};
      expect(() => getServerEnv()).toThrow("getServerEnv() must only be called on the server.");
    });
  });

  describe("CSV formula injection neutralization", () => {
    it("neutralizes leading formula triggers (=, +, -, @, \\t, \\r) and preserves RFC 4180 quoting", () => {
      expect(sanitizeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
      expect(sanitizeCsvCell("+SUM(1,2)")).toBe('"\'+SUM(1,2)"');
      expect(sanitizeCsvCell("-1+1")).toBe("'-1+1");
      expect(sanitizeCsvCell('@HYPERLINK("https://evil.example")')).toBe(
        '"\'@HYPERLINK(""https://evil.example"")"'
      );
      expect(sanitizeCsvCell("\t=1+1")).toBe("'\t=1+1");
      expect(sanitizeCsvCell("\r=1+1")).toBe('"\'\r=1+1"');
    });

    it("serializes rows with only allowlisted headers and neutralized cells", () => {
      const csv = serializeRowsToCsv(["referenceCode", "companyName"] as const, [
        {
          referenceCode: "REQ-2026-0001",
          companyName: "=1+1",
          secretField: "should_not_appear",
        },
      ]);
      expect(csv).toBe("referenceCode,companyName\nREQ-2026-0001,'=1+1");
      expect(csv).not.toContain("should_not_appear");
    });
  });

  describe("Origin & CSRF validation (isAllowedOrigin)", () => {
    it("allows safe HTTP methods regardless of Origin", () => {
      const req = new Request("https://tools.jasconnect.co.in/api/auth/me", {
        method: "GET",
        headers: { origin: "https://evil.example" },
      });
      expect(isAllowedOrigin(req)).toBe(true);
    });

    it("allows same-origin and configured NEXT_PUBLIC_APP_URL mutating requests", () => {
      const sameOriginReq = new Request("https://tools.jasconnect.co.in/api/auth/onboarding", {
        method: "POST",
        headers: { origin: "https://tools.jasconnect.co.in" },
      });
      expect(isAllowedOrigin(sameOriginReq)).toBe(true);

      process.env.NEXT_PUBLIC_APP_URL = "https://tools.jasconnect.co.in";
      const appUrlReq = new Request("http://127.0.0.1:8080/api/requirements", {
        method: "POST",
        headers: { origin: "https://tools.jasconnect.co.in" },
      });
      expect(isAllowedOrigin(appUrlReq)).toBe(true);
    });

    it("rejects mismatched Origin, mismatched Referer, Origin: null, and Sec-Fetch-Site: cross-site", () => {
      const badOrigin = new Request("https://tools.jasconnect.co.in/api/auth/me", {
        method: "PATCH",
        headers: { origin: "https://attacker.example" },
      });
      expect(isAllowedOrigin(badOrigin)).toBe(false);

      const badReferer = new Request("https://tools.jasconnect.co.in/api/auth/me", {
        method: "DELETE",
        headers: { referer: "https://attacker.example/csrf.html" },
      });
      expect(isAllowedOrigin(badReferer)).toBe(false);

      const nullOrigin = new Request("https://tools.jasconnect.co.in/api/auth/onboarding", {
        method: "POST",
        headers: { origin: "null" },
      });
      expect(isAllowedOrigin(nullOrigin)).toBe(false);

      const crossSiteFetch = new Request("https://tools.jasconnect.co.in/api/auth/logout", {
        method: "POST",
        headers: { "sec-fetch-site": "cross-site" },
      });
      expect(isAllowedOrigin(crossSiteFetch)).toBe(false);
    });
  });

  describe("Hosted Runtime Fail-Closed Auth Harness Guard", () => {
    it("disables local auth harness on hosted environments (RENDER or non-localhost APP_URL) even if JAS_LOCAL_E2E_AUTH_HARNESS=true", () => {
      const mutableEnv = process.env as Record<string, string | undefined>;
      mutableEnv.NODE_ENV = "production";
      mutableEnv.JAS_LOCAL_E2E_AUTH_HARNESS = "true";
      mutableEnv.RENDER = "true";
      resetServerEnvCache();
      expect(isLocalAuthHarnessEnabled()).toBe(false);

      delete mutableEnv.RENDER;
      mutableEnv.RENDER_SERVICE_ID = "srv-test-123";
      resetServerEnvCache();
      expect(isLocalAuthHarnessEnabled()).toBe(false);

      delete mutableEnv.RENDER_SERVICE_ID;
      mutableEnv.NEXT_PUBLIC_APP_URL = "https://jas-tools.onrender.com";
      resetServerEnvCache();
      expect(isLocalAuthHarnessEnabled()).toBe(false);
    });
  });
});
