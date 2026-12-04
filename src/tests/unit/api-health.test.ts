import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { GET as getHealth } from "@/app/api/health/route";
import { errorResponse, okResponse, validationErrorResponse } from "@/lib/api/response";
import { resetServerEnvCache } from "@/lib/env";

describe("API Response Helpers & /api/health", () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;

  beforeEach(() => {
    resetServerEnvCache();
  });

  afterEach(() => {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
    resetServerEnvCache();
  });

  it("okResponse formats standard success envelope", async () => {
    const res = okResponse({ hello: "world" }, 201, "req-1");
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.data).toEqual({ hello: "world" });
    expect(json.requestId).toBe("req-1");
    expect(typeof json.timestamp).toBe("string");
  });

  it("errorResponse formats standard error envelope", async () => {
    const res = errorResponse("RATE_LIMITED", "Too many requests", 429, undefined, "req-2");
    expect(res.status).toBe(429);
    const json = await res.json();
    expect(json).toMatchObject({
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests",
      },
      requestId: "req-2",
    });
  });

  it("validationErrorResponse converts ZodError into HTTP 400 field details", async () => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse({ email: "bad" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const res = validationErrorResponse(parsed.error, "req-3");
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error.code).toBe("VALIDATION_ERROR");
      expect(json.error.details.email).toBeDefined();
      expect(json.requestId).toBe("req-3");
    }
  });

  it("GET /api/health returns 200 with database=unconfigured and no leaked env vars when DATABASE_URL is unset", async () => {
    delete process.env.DATABASE_URL;
    resetServerEnvCache();

    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("ok");
    expect(json.service).toBe("jas-funnel");
    expect(json.database).toBe("unconfigured");
    expect(typeof json.timestamp).toBe("string");

    const serialized = JSON.stringify(json);
    expect(serialized).not.toContain("DATABASE_URL");
    expect(serialized).not.toContain("JAS_API_SECRET");
    expect(serialized).not.toContain("TURNSTILE_SECRET_KEY");
  });
});
