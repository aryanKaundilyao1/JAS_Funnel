import { FORBIDDEN_ANALYTICS_KEYS } from "@/lib/validation/analytics";
import { ANALYTICS_EVENT_NAMES, type AnalyticsEventName } from "@/types/analytics";

export { FORBIDDEN_ANALYTICS_KEYS };

export const ALLOWED_ANALYTICS_EVENTS: ReadonlySet<AnalyticsEventName> = new Set(
  ANALYTICS_EVENT_NAMES
);

export const ALLOWED_ANALYTICS_ATTRIBUTION_KEYS: ReadonlySet<string> = new Set([
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "referrerDomain",
]);

export const ALLOWED_ANALYTICS_METADATA_KEYS: ReadonlySet<string> = new Set([
  "toolId",
  "referrerDomain",
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "reportingPeriod",
  "currency",
  "mode",
  "hasDiagnostics",
  "changedField",
  "exportType",
  "entryPoint",
  "category",
  "diagnosticAttached",
  "sourceRoute",
  "visualizationId",
  "chartType",
  "analysisSection",
  "exportFormat",
]);

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

export function isAllowedAnalyticsEvent(eventName: string): eventName is AnalyticsEventName {
  return ALLOWED_ANALYTICS_EVENTS.has(eventName as AnalyticsEventName);
}

/**
 * Recursively inspects an analytics payload for forbidden PII/financial keys
 * or embedded email addresses.
 */
export function containsForbiddenAnalyticsData(value: unknown, depth = 0): boolean {
  if (depth > 6 || value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return EMAIL_PATTERN.test(value);
  }

  if (Array.isArray(value)) {
    return value.some((item) => containsForbiddenAnalyticsData(item, depth + 1));
  }

  if (typeof value === "object") {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_ANALYTICS_KEYS.has(key)) {
        return true;
      }
      if (containsForbiddenAnalyticsData(val, depth + 1)) {
        return true;
      }
    }
  }

  return false;
}
