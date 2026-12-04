import { createHash } from "node:crypto";
import { getDb } from "@/lib/database/client";
import { checkPostgresRateLimit } from "./rate-limit-pg";

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

export type RateLimiterBackendMode = "IN_MEMORY_SINGLE_INSTANCE";

/**
 * Abstract rate-limiter backend contract.
 *
 * PRODUCTION REQUIREMENT: Multi-instance Cloud Run deployments MUST enforce
 * rate limits at GCP Cloud Armor / edge or via a shared distributed store;
 * the built-in in-memory backend only tracks per-instance state.
 */
export interface RateLimiterBackend {
  readonly mode: RateLimiterBackendMode;
  check(key: string, config: RateLimitConfig, nowMs?: number): RateLimitResult;
  clear(): void;
}

export function getRateLimiterBackendMode(): RateLimiterBackendMode {
  return "IN_MEMORY_SINGLE_INSTANCE";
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

function parseTrustedProxyHops(override?: number): number {
  if (override !== undefined) {
    return Number.isFinite(override) && override > 0 ? Math.floor(override) : 0;
  }
  const raw = process.env.TRUSTED_PROXY_HOPS?.trim();
  if (!raw) {
    return 0;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function sanitizeIpCandidate(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 45 || /\s/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Extracts client IP from proxy headers only when TRUSTED_PROXY_HOPS > 0.
 * When TRUSTED_PROXY_HOPS is unset or 0, client-supplied forwarding headers
 * are ignored to prevent trivial rate-limit bypass via header spoofing.
 */
export function extractClientIp(request: Request, trustedProxyHops?: number): string {
  const hops = parseTrustedProxyHops(trustedProxyHops);
  if (hops <= 0) {
    return "127.0.0.1";
  }

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => sanitizeIpCandidate(part))
      .filter((part): part is string => part !== null);
    if (parts.length > 0) {
      const index = Math.max(0, parts.length - hops);
      return parts[index] ?? "127.0.0.1";
    }
  }

  const realIp = sanitizeIpCandidate(request.headers.get("x-real-ip") ?? undefined);
  return realIp ?? "127.0.0.1";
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

/**
 * Distributed rate-limit check: uses PostgreSQL when getDb() is available,
 * falling back to the in-memory limiter when unconfigured or unavailable.
 */
export async function checkRateLimitDistributed(
  key: string,
  config: RateLimitConfig,
  nowMs: number = Date.now()
): Promise<RateLimitResult> {
  const db = getDb();
  if (!db) {
    return checkRateLimit(key, config, nowMs);
  }

  try {
    return await checkPostgresRateLimit(key, config, nowMs, db);
  } catch {
    return checkRateLimit(key, config, nowMs);
  }
}

export const inMemoryRateLimiterBackend: RateLimiterBackend = {
  mode: getRateLimiterBackendMode(),
  check: checkRateLimit,
  clear: clearRateLimitBuckets,
};

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
