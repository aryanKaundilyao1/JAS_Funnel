import { createHash } from "node:crypto";

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

/**
 * In-memory sliding-window rate limiter for single-instance / development use.
 *
 * PRODUCTION NOTE: Multi-instance Cloud Run deployments require an external
 * shared store (or GCP Cloud Armor / Edge rate limiting) to enforce limits
 * consistently across instances.
 */
const buckets = new Map<string, BucketEntry>();

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "127.0.0.1";
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  nowMs: number = Date.now()
): RateLimitResult {
  const existing = buckets.get(key);
  if (!existing || nowMs >= existing.resetAtMs) {
    const resetAtMs = nowMs + config.windowMs;
    buckets.set(key, { count: 1, resetAtMs });
    return {
      allowed: true,
      remaining: Math.max(0, config.maxRequests - 1),
      resetAtMs,
    };
  }

  if (existing.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAtMs: existing.resetAtMs,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - existing.count),
    resetAtMs: existing.resetAtMs,
  };
}

export function clearRateLimitBuckets(): void {
  buckets.clear();
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
