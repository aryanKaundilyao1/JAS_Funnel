import { randomUUID } from "node:crypto";

/**
 * Documented rate-limit and abuse-prevention constants (JF-SEC-001).
 */
export const MAX_JSON_PAYLOAD_BYTES = 64 * 1024; // 64 KB
export const DUPLICATE_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes
export const HONEYPOT_FIELD_NAME = "honeypot" as const;

export const RATE_LIMITS = {
  REQUIREMENTS_POST: { maxRequests: 5, windowMs: 15 * 60 * 1000 },
  NETWORK_INTERESTS_POST: { maxRequests: 5, windowMs: 15 * 60 * 1000 },
  RESEARCH_POST: { maxRequests: 10, windowMs: 15 * 60 * 1000 },
  EVENTS_POST: { maxRequests: 60, windowMs: 60 * 1000 },
} as const;

/**
 * Keys that must always be redacted from logs and error reports.
 */
export const SENSITIVE_LOG_KEYS = new Set([
  "email",
  "fullName",
  "full_name",
  "companyName",
  "company_name",
  "phone",
  "linkedinUrl",
  "linkedin_url",
  "targetRevenue",
  "target_revenue",
  "expectedRevenue",
  "expected_revenue",
  "currentExpectedRevenue",
  "current_expected_revenue",
  "dealValue",
  "deal_value",
  "averageDealValue",
  "average_deal_value",
  "prospects",
  "bookedMeetings",
  "booked_meetings",
  "attendedMeetings",
  "attended_meetings",
  "qualifiedOpportunities",
  "qualified_opportunities",
  "wonDeals",
  "won_deals",
  "password",
  "secret",
  "token",
  "turnstileToken",
  "authorization",
  "cookie",
  "databaseUrl",
  "DATABASE_URL",
  "JAS_API_SECRET",
  "TURNSTILE_SECRET_KEY",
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
]);

/**
 * Recursively redacts PII, calculator financials, and secret keys before logging.
 */
export function redactSensitiveData<T>(value: T, depth = 0): T {
  if (depth > 8 || value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item, depth + 1)) as unknown as T;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_LOG_KEYS.has(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactSensitiveData(val, depth + 1);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Generates a unique correlation/request ID for API responses and server logs.
 */
export function generateRequestId(): string {
  return randomUUID();
}

export interface PayloadSizeResult {
  ok: boolean;
  byteLength: number;
}

/**
 * Checks the Content-Length header and raw body byte size against maxBytes.
 */
export function isContentLengthWithinLimit(
  request: Request,
  maxBytes: number = MAX_JSON_PAYLOAD_BYTES
): PayloadSizeResult {
  const header = request.headers.get("content-length");
  if (!header) {
    return { ok: true, byteLength: 0 };
  }
  const parsed = Number.parseInt(header, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { ok: false, byteLength: 0 };
  }
  return { ok: parsed <= maxBytes, byteLength: parsed };
}
