import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import * as dbClientModule from "@/lib/database/client";
import { checkDatabaseSchemaReadiness, shutdownDatabasePool } from "@/lib/database/client";
import { resetServerEnvCache } from "@/lib/env";
import { isAllowedOrigin, verifyTurnstileToken } from "@/lib/security/origin";
import {
  extractClientIp,
  getRateLimiterBackendMode,
  inMemoryRateLimiterBackend,
} from "@/lib/security/rate-limit";

describe("Phase 5 Security Hardening & Readiness", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetServerEnvCache();
    vi.restoreAllMocks();
  });

  afterEach(async () => {
    process.env = { ...originalEnv };
    resetServerEnvCache();
    vi.restoreAllMocks();
    await shutdownDatabasePool();
  });

  describe("isAllowedOrigin", () => {
    it("allows safe HTTP methods regardless of origin header", () => {
      const req = new Request("https://funnel.jasconnect.co.in/api/health", {
        method: "GET",
        headers: { origin: "https://evil.example" },
      });
      expect(isAllowedOrigin(req)).toBe(true);
    });

    it("allows mutating requests when Origin and Referer are both absent", () => {
      const req = new Request("https://funnel.jasconnect.co.in/api/requirements", {
        method: "POST",
      });
      expect(isAllowedOrigin(req)).toBe(true);
    });

    it("allows same-origin mutating requests", () => {
      const req = new Request("https://funnel.jasconnect.co.in/api/requirements", {
        method: "POST",
        headers: { origin: "https://funnel.jasconnect.co.in" },
      });
      expect(isAllowedOrigin(req)).toBe(true);
    });

    it("allows configured NEXT_PUBLIC_APP_URL and explicit allowedOrigin", () => {
      process.env.NEXT_PUBLIC_APP_URL = "https://app.jasconnect.co.in";
      const reqByAppUrl = new Request("http://127.0.0.1:8080/api/requirements", {
        method: "POST",
        headers: { origin: "https://app.jasconnect.co.in" },
      });
      expect(isAllowedOrigin(reqByAppUrl)).toBe(true);

      const reqByExplicit = new Request("http://127.0.0.1:8080/api/requirements", {
        method: "POST",
        headers: { referer: "https://partner.jasconnect.co.in/form" },
      });
      expect(isAllowedOrigin(reqByExplicit, "https://partner.jasconnect.co.in")).toBe(true);
    });

    it("rejects mismatched Origin, mismatched Referer, and null Origin", () => {
      const badOriginReq = new Request("https://funnel.jasconnect.co.in/api/requirements", {
        method: "POST",
        headers: { origin: "https://evil.example" },
      });
      expect(isAllowedOrigin(badOriginReq)).toBe(false);

      const badRefererReq = new Request("https://funnel.jasconnect.co.in/api/requirements", {
        method: "POST",
        headers: { referer: "https://evil.example/phish" },
      });
      expect(isAllowedOrigin(badRefererReq)).toBe(false);

      const nullOriginReq = new Request("https://funnel.jasconnect.co.in/api/requirements", {
        method: "POST",
        headers: { origin: "null" },
      });
      expect(isAllowedOrigin(nullOriginReq)).toBe(false);
    });
  });

  describe("verifyTurnstileToken", () => {
    it("gracefully skips verification when TURNSTILE_SECRET_KEY is unset", async () => {
      delete process.env.TURNSTILE_SECRET_KEY;
      resetServerEnvCache();

      const result = await verifyTurnstileToken(undefined, "203.0.113.10");
      expect(result).toEqual({ ok: true, skipped: true });
    });

    it("fails with missing_token when TURNSTILE_SECRET_KEY is configured and token is missing", async () => {
      process.env.TURNSTILE_SECRET_KEY = "test-secret-key";
      resetServerEnvCache();

      const result = await verifyTurnstileToken("", "203.0.113.10");
      expect(result).toEqual({ ok: false, reason: "missing_token" });
    });

    it("verifies token against Cloudflare Turnstile siteverify when configured", async () => {
      process.env.TURNSTILE_SECRET_KEY = "test-secret-key";
      resetServerEnvCache();

      const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );

      const okResult = await verifyTurnstileToken("valid-token", "203.0.113.10");
      expect(okResult).toEqual({ ok: true });
      expect(fetchSpy).toHaveBeenCalledTimes(1);

      fetchSpy.mockResolvedValueOnce(
        new Response(JSON.stringify({ success: false }), {
          status: 200,
          headers: { "content-type": "application/json" },
        })
      );

      const failResult = await verifyTurnstileToken("bad-token");
      expect(failResult).toEqual({ ok: false, reason: "verification_failed" });
    });
  });

  describe("extractClientIp & rate limiter backend", () => {
    it("ignores client-supplied forwarding headers when TRUSTED_PROXY_HOPS is unset", () => {
      delete process.env.TRUSTED_PROXY_HOPS;
      const req = new Request("https://funnel.jasconnect.co.in/api/requirements", {
        headers: {
          "x-forwarded-for": "198.51.100.99",
          "x-real-ip": "198.51.100.88",
        },
      });
      expect(extractClientIp(req)).toBe("127.0.0.1");
    });

    it("extracts rightmost trusted proxy hop from x-forwarded-for when TRUSTED_PROXY_HOPS is set", () => {
      process.env.TRUSTED_PROXY_HOPS = "1";
      const req = new Request("https://funnel.jasconnect.co.in/api/requirements", {
        headers: {
          "x-forwarded-for": "1.2.3.4, 203.0.113.55",
        },
      });
      expect(extractClientIp(req)).toBe("203.0.113.55");
      expect(extractClientIp(req, 2)).toBe("1.2.3.4");
    });

    it("falls back to x-real-ip when TRUSTED_PROXY_HOPS > 0 and x-forwarded-for is absent", () => {
      const req = new Request("https://funnel.jasconnect.co.in/api/requirements", {
        headers: {
          "x-real-ip": "203.0.113.77",
        },
      });
      expect(extractClientIp(req, 1)).toBe("203.0.113.77");
    });

    it("reports IN_MEMORY_SINGLE_INSTANCE rate limiter backend mode", () => {
      expect(getRateLimiterBackendMode()).toBe("IN_MEMORY_SINGLE_INSTANCE");
      expect(inMemoryRateLimiterBackend.mode).toBe("IN_MEMORY_SINGLE_INSTANCE");
    });
  });

  describe("Database schema readiness & GET /api/health", () => {
    it("checkDatabaseSchemaReadiness returns unconfigured when DATABASE_URL is unset", async () => {
      delete process.env.DATABASE_URL;
      resetServerEnvCache();

      await expect(checkDatabaseSchemaReadiness()).resolves.toBe("unconfigured");
    });

    it("GET /api/health returns 200 with schemaReady=false and submissionsOperational=false when unconfigured", async () => {
      delete process.env.DATABASE_URL;
      resetServerEnvCache();

      const res = await getHealth();
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json).toMatchObject({
        status: "ok",
        service: "jas-funnel",
        database: "unconfigured",
        schemaReady: false,
        submissionsOperational: false,
      });
    });

    it("GET /api/health returns submissionsOperational=true only when connected and schemaReady=true", async () => {
      vi.spyOn(dbClientModule, "checkDatabaseConnection").mockResolvedValueOnce("connected");
      vi.spyOn(dbClientModule, "checkDatabaseSchemaReadiness").mockResolvedValueOnce("ready");

      const readyRes = await getHealth();
      expect(readyRes.status).toBe(200);
      expect(await readyRes.json()).toMatchObject({
        status: "ok",
        service: "jas-funnel",
        database: "connected",
        schemaReady: true,
        submissionsOperational: true,
      });

      vi.spyOn(dbClientModule, "checkDatabaseConnection").mockResolvedValueOnce("connected");
      vi.spyOn(dbClientModule, "checkDatabaseSchemaReadiness").mockResolvedValueOnce(
        "missing_schema"
      );

      const missingSchemaRes = await getHealth();
      expect(missingSchemaRes.status).toBe(200);
      expect(await missingSchemaRes.json()).toMatchObject({
        database: "connected",
        schemaReady: false,
        submissionsOperational: false,
      });
    });

    it("GET /api/health returns 503 when database is unavailable", async () => {
      vi.spyOn(dbClientModule, "checkDatabaseConnection").mockResolvedValueOnce("unavailable");

      const res = await getHealth();
      expect(res.status).toBe(503);
      expect(await res.json()).toMatchObject({
        status: "ok",
        service: "jas-funnel",
        database: "unavailable",
        schemaReady: false,
        submissionsOperational: false,
      });
    });
  });
});
