import { redactSensitiveData } from "@/lib/security";

export type LogLevel = "info" | "warn" | "error";

export interface StructuredLogEntry {
  level: LogLevel;
  service: "jas-funnel";
  event: string;
  requestId: string | null;
  route: string;
  status: number | null;
  durationMs: number | null;
  errorCategory: string | null;
  timestamp: string;
  meta?: Record<string, unknown>;
}

export interface ApiEventLogInput {
  level?: Exclude<LogLevel, "error">;
  event: string;
  requestId?: string | null;
  route: string;
  status?: number | null;
  durationMs?: number | null;
  errorCategory?: string | null;
  meta?: Record<string, unknown>;
}

export interface ApiErrorLogInput {
  event: string;
  requestId?: string | null;
  route: string;
  status?: number | null;
  durationMs?: number | null;
  errorCategory?: string | null;
  error?: unknown;
  meta?: Record<string, unknown>;
}

const SERVICE_NAME = "jas-funnel" as const;

/**
 * Additional operational keys that must never appear in logs (raw bodies,
 * descriptions, and calculator input payloads), layered on top of
 * `redactSensitiveData` from `@/lib/security`.
 */
const BLOCKED_LOG_KEYS = new Set([
  "rawBody",
  "raw_body",
  "body",
  "payload",
  "description",
  "projectDescription",
  "project_description",
  "calculatorInputs",
  "calculator_inputs",
  "inputs",
  "funnelCounts",
  "funnel_counts",
  "connectionString",
  "connection_string",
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

function stripBlockedAndSensitive<T>(value: T, depth = 0): T {
  if (depth > 8 || value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripBlockedAndSensitive(item, depth + 1)) as unknown as T;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (BLOCKED_LOG_KEYS.has(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = stripBlockedAndSensitive(val, depth + 1);
      }
    }
    return redactSensitiveData(out) as T;
  }
  return value;
}

function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta || typeof meta !== "object") {
    return undefined;
  }
  const sanitized = stripBlockedAndSensitive(meta);
  if (Object.keys(sanitized).length === 0) {
    return undefined;
  }
  return sanitized;
}

function resolveErrorCategory(explicitCategory?: string | null, error?: unknown): string {
  if (explicitCategory && explicitCategory.trim().length > 0) {
    return explicitCategory.trim();
  }
  if (error instanceof Error && error.name) {
    return error.name;
  }
  return "INTERNAL_ERROR";
}

function emitLog(entry: StructuredLogEntry): StructuredLogEntry {
  const safeEntry = redactSensitiveData(entry);
  const serialized = JSON.stringify(safeEntry);

  if (safeEntry.level === "error") {
    console.error(serialized);
  } else if (safeEntry.level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }

  return safeEntry;
}

/**
 * Emits a structured JSON operational event for Cloud Logging.
 * Never logs raw request bodies, calculator inputs, descriptions, PII, or secrets.
 */
export function logApiEvent(input: ApiEventLogInput): StructuredLogEntry {
  const sanitizedMeta = sanitizeMeta(input.meta);
  const entry: StructuredLogEntry = {
    level: input.level ?? "info",
    service: SERVICE_NAME,
    event: input.event,
    requestId: input.requestId ?? null,
    route: input.route,
    status: input.status ?? null,
    durationMs:
      typeof input.durationMs === "number" && Number.isFinite(input.durationMs)
        ? Math.max(0, Math.round(input.durationMs))
        : null,
    errorCategory: input.errorCategory ?? null,
    timestamp: new Date().toISOString(),
    ...(sanitizedMeta ? { meta: sanitizedMeta } : {}),
  };

  return emitLog(entry);
}

/**
 * Emits a structured JSON operational error for Cloud Logging.
 * Never logs stack traces, SQL queries, raw bodies, PII, or DB credentials.
 */
export function logApiError(input: ApiErrorLogInput): StructuredLogEntry {
  const sanitizedMeta = sanitizeMeta(input.meta);
  const entry: StructuredLogEntry = {
    level: "error",
    service: SERVICE_NAME,
    event: input.event,
    requestId: input.requestId ?? null,
    route: input.route,
    status: input.status ?? 500,
    durationMs:
      typeof input.durationMs === "number" && Number.isFinite(input.durationMs)
        ? Math.max(0, Math.round(input.durationMs))
        : null,
    errorCategory: resolveErrorCategory(input.errorCategory, input.error),
    timestamp: new Date().toISOString(),
    ...(sanitizedMeta ? { meta: sanitizedMeta } : {}),
  };

  return emitLog(entry);
}
