import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getServerEnv, publicEnv, resetServerEnvCache } from "@/lib/env";
import {
  isContentLengthWithinLimit,
  MAX_JSON_PAYLOAD_BYTES,
  redactSensitiveData,
} from "@/lib/security";

describe("Environment & Security Helpers", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetServerEnvCache();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetServerEnvCache();
  });

  it("exposes publicEnv defaults without server secrets", () => {
    expect(publicEnv.NEXT_PUBLIC_APP_URL).toMatch(/^https?:\/\//);
    expect(publicEnv.NEXT_PUBLIC_JAS_WEBSITE_URL).toMatch(/^https?:\/\//);
    expect(publicEnv.NEXT_PUBLIC_JAS_COMMUNITY_URL).toMatch(/^https?:\/\//);
    expect("DATABASE_URL" in publicEnv).toBe(false);
    expect("JAS_API_SECRET" in publicEnv).toBe(false);
  });

  it("allows empty DATABASE_URL in getServerEnv() for calculator-only mode", () => {
    process.env.DATABASE_URL = "";
    const env = getServerEnv();
    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.PRIVACY_NOTICE_VERSION).toBeTruthy();
  });

  it("throws in getServerEnv() when JAS_API_BASE_URL is invalid", () => {
    process.env.JAS_API_BASE_URL = "not-a-valid-url";
    expect(() => getServerEnv()).toThrow(/JAS_API_BASE_URL/);
  });

  it("recursively redacts PII, calculator financials, and secrets while keeping safe fields", () => {
    const input = {
      requestId: "req-123",
      email: "founder@acme.com",
      fullName: "Priya Sharma",
      targetRevenue: 1000000,
      nested: {
        averageDealValue: 25000,
        wonDeals: 40,
        DATABASE_URL: "postgres://user:pass@localhost:5432/db",
        safeMode: "gap",
      },
      items: [{ phone: "+91-9999999999", currency: "INR" }],
    };

    const redacted = redactSensitiveData(input);
    expect(redacted.requestId).toBe("req-123");
    expect(redacted.email).toBe("[REDACTED]");
    expect(redacted.fullName).toBe("[REDACTED]");
    expect(redacted.targetRevenue).toBe("[REDACTED]");
    expect(redacted.nested.averageDealValue).toBe("[REDACTED]");
    expect(redacted.nested.wonDeals).toBe("[REDACTED]");
    expect(redacted.nested.DATABASE_URL).toBe("[REDACTED]");
    expect(redacted.nested.safeMode).toBe("gap");
    expect(redacted.items[0]?.phone).toBe("[REDACTED]");
    expect(redacted.items[0]?.currency).toBe("INR");
  });

  it("validates Content-Length against MAX_JSON_PAYLOAD_BYTES", () => {
    const noHeaderReq = new Request("http://localhost/api/health", { method: "POST" });
    expect(isContentLengthWithinLimit(noHeaderReq)).toEqual({ ok: true, byteLength: 0 });

    const validReq = new Request("http://localhost/api/health", {
      method: "POST",
      headers: { "content-length": "1024" },
    });
    expect(isContentLengthWithinLimit(validReq)).toEqual({ ok: true, byteLength: 1024 });

    const oversizedReq = new Request("http://localhost/api/health", {
      method: "POST",
      headers: { "content-length": String(MAX_JSON_PAYLOAD_BYTES + 1) },
    });
    expect(isContentLengthWithinLimit(oversizedReq)).toEqual({
      ok: false,
      byteLength: MAX_JSON_PAYLOAD_BYTES + 1,
    });

    const invalidHeaderReq = new Request("http://localhost/api/health", {
      method: "POST",
      headers: { "content-length": "-10" },
    });
    expect(isContentLengthWithinLimit(invalidHeaderReq)).toEqual({ ok: false, byteLength: 0 });
  });
});
