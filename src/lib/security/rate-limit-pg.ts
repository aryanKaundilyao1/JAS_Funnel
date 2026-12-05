import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { type DatabaseClient, getDb } from "@/lib/database/client";
import type { RateLimitConfig, RateLimitResult } from "./rate-limit";

const MAX_BUCKET_KEY_LENGTH = 128;

function normalizeBucketKey(key: string): string {
  if (key.length <= MAX_BUCKET_KEY_LENGTH) {
    return key;
  }
  return createHash("sha256").update(key).digest("hex");
}

/**
 * Atomic PostgreSQL-backed fixed-window rate limiter using INSERT ... ON CONFLICT DO UPDATE.
 */
export async function checkPostgresRateLimit(
  key: string,
  config: RateLimitConfig,
  nowMs: number = Date.now(),
  dbClient?: DatabaseClient | null
): Promise<RateLimitResult> {
  const db = dbClient ?? getDb();
  if (!db) {
    throw new Error("PostgreSQL client is not configured.");
  }

  const bucketKey = normalizeBucketKey(key);
  const nowIso = new Date(nowMs).toISOString();
  const nextResetIso = new Date(nowMs + config.windowMs).toISOString();

  const result = await db.execute<{
    request_count: number;
    reset_at: Date | string;
  }>(sql`
    INSERT INTO rate_limit_buckets (bucket_key, request_count, reset_at, updated_at)
    VALUES (${bucketKey}, 1, ${nextResetIso}::timestamptz, ${nowIso}::timestamptz)
    ON CONFLICT (bucket_key) DO UPDATE SET
      request_count = CASE
        WHEN rate_limit_buckets.reset_at <= ${nowIso}::timestamptz THEN 1
        ELSE rate_limit_buckets.request_count + 1
      END,
      reset_at = CASE
        WHEN rate_limit_buckets.reset_at <= ${nowIso}::timestamptz THEN ${nextResetIso}::timestamptz
        ELSE rate_limit_buckets.reset_at
      END,
      updated_at = ${nowIso}::timestamptz
    RETURNING request_count, reset_at
  `);

  const row = result.rows[0];
  if (!row) {
    throw new Error("Failed to evaluate PostgreSQL rate limit bucket.");
  }

  const count = Number(row.request_count);
  const resetAtMs =
    row.reset_at instanceof Date ? row.reset_at.getTime() : new Date(row.reset_at).getTime();

  return {
    allowed: count <= config.maxRequests,
    remaining: Math.max(0, config.maxRequests - count),
    resetAtMs,
  };
}

/**
 * Deletes expired rate-limit buckets (`reset_at < now`) to bound table storage growth.
 * Returns the number of deleted rows, or `0` when PostgreSQL is unconfigured.
 */
export async function pruneExpiredRateLimitBuckets(
  nowMs: number = Date.now(),
  dbClient?: DatabaseClient | null
): Promise<number> {
  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    return 0;
  }

  const nowIso = new Date(nowMs).toISOString();
  const result = await db.execute<{ bucket_key: string }>(sql`
    DELETE FROM rate_limit_buckets
    WHERE reset_at < ${nowIso}::timestamptz
    RETURNING bucket_key
  `);

  return result.rows.length;
}
