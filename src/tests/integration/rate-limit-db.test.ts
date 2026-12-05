import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/database/client";
import { rateLimitBuckets } from "@/lib/database/schema";
import { checkRateLimitDistributed } from "@/lib/security/rate-limit";
import { checkPostgresRateLimit, pruneExpiredRateLimitBuckets } from "@/lib/security/rate-limit-pg";

const execFileAsync = promisify(execFile);

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

describe.skipIf(!hasDatabaseUrl)("PostgreSQL Integration — Distributed Rate Limit Buckets", () => {
  const createdBucketKeys: string[] = [];

  beforeAll(async () => {
    await execFileAsync("node", ["scripts/db-migrate.mjs"], {
      env: process.env,
    });
  });

  afterAll(async () => {
    const db = getDb();
    if (!db || createdBucketKeys.length === 0) {
      return;
    }

    for (const key of createdBucketKeys) {
      await db.delete(rateLimitBuckets).where(eq(rateLimitBuckets.bucketKey, key));
    }
  });

  it("persists request counts in PostgreSQL and enforces maxRequests", async () => {
    const db = getDb();
    expect(db).not.toBeNull();
    if (!db) return;

    const bucketKey = `test-pg-rl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    createdBucketKeys.push(bucketKey);

    const baseNowMs = Date.now();
    const config = { maxRequests: 3, windowMs: 60_000 };

    const r1 = await checkPostgresRateLimit(bucketKey, config, baseNowMs, db);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = await checkPostgresRateLimit(bucketKey, config, baseNowMs + 1_000, db);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = await checkPostgresRateLimit(bucketKey, config, baseNowMs + 2_000, db);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);

    const r4 = await checkPostgresRateLimit(bucketKey, config, baseNowMs + 3_000, db);
    expect(r4.allowed).toBe(false);
    expect(r4.remaining).toBe(0);
    expect(r4.resetAtMs).toBe(baseNowMs + config.windowMs);

    const rows = await db
      .select()
      .from(rateLimitBuckets)
      .where(eq(rateLimitBuckets.bucketKey, bucketKey));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.requestCount).toBe(4);
  });

  it("resets the bucket after window expiry and works through checkRateLimitDistributed", async () => {
    const db = getDb();
    expect(db).not.toBeNull();
    if (!db) return;

    const bucketKey = `test-pg-rl-expiry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    createdBucketKeys.push(bucketKey);

    const baseNowMs = Date.now();
    const config = { maxRequests: 2, windowMs: 10_000 };

    const r1 = await checkRateLimitDistributed(bucketKey, config, baseNowMs);
    const r2 = await checkRateLimitDistributed(bucketKey, config, baseNowMs + 1_000);
    const r3 = await checkRateLimitDistributed(bucketKey, config, baseNowMs + 2_000);

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);

    // Advance past resetAt
    const expiredNowMs = baseNowMs + config.windowMs + 500;
    const rAfterExpiry = await checkRateLimitDistributed(bucketKey, config, expiredNowMs);
    expect(rAfterExpiry.allowed).toBe(true);
    expect(rAfterExpiry.remaining).toBe(1);
    expect(rAfterExpiry.resetAtMs).toBe(expiredNowMs + config.windowMs);

    const rows = await db
      .select()
      .from(rateLimitBuckets)
      .where(eq(rateLimitBuckets.bucketKey, bucketKey));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.requestCount).toBe(1);
  });

  it("pruneExpiredRateLimitBuckets removes expired buckets without deleting active buckets", async () => {
    const db = getDb();
    expect(db).not.toBeNull();
    if (!db) return;

    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const expiredKey = `test-pg-rl-prune-expired-${suffix}`;
    const activeKey = `test-pg-rl-prune-active-${suffix}`;
    createdBucketKeys.push(expiredKey, activeKey);

    const nowMs = Date.now();
    await checkPostgresRateLimit(
      expiredKey,
      { maxRequests: 5, windowMs: 10_000 },
      nowMs - 30_000,
      db
    );
    await checkPostgresRateLimit(activeKey, { maxRequests: 5, windowMs: 60_000 }, nowMs, db);

    const unconfiguredCount = await pruneExpiredRateLimitBuckets(nowMs, null);
    expect(unconfiguredCount).toBe(0);

    const deletedCount = await pruneExpiredRateLimitBuckets(nowMs, db);
    expect(deletedCount).toBeGreaterThanOrEqual(1);

    const expiredRows = await db
      .select()
      .from(rateLimitBuckets)
      .where(eq(rateLimitBuckets.bucketKey, expiredKey));
    expect(expiredRows).toHaveLength(0);

    const activeRows = await db
      .select()
      .from(rateLimitBuckets)
      .where(eq(rateLimitBuckets.bucketKey, activeKey));
    expect(activeRows).toHaveLength(1);
  });
});
