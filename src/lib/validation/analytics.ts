import { z } from "zod";
import { ANALYTICS_EVENT_NAMES } from "@/types/analytics";
import { CURRENCIES, PLANNING_PERIODS } from "@/types/calculator";

/**
 * Keys that must NEVER appear anywhere in analytics event payloads.
 */
export const FORBIDDEN_ANALYTICS_KEYS = new Set([
  "email",
  "fullName",
  "full_name",
  "companyName",
  "company_name",
  "phone",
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
  "description",
  "requirementDescription",
]);

export const analyticsAttributionSchema = z
  .object({
    utmSource: z.string().trim().max(120).optional(),
    utmMedium: z.string().trim().max(120).optional(),
    utmCampaign: z.string().trim().max(120).optional(),
    referrerDomain: z.string().trim().max(255).optional(),
  })
  .strict();

export const analyticsMetadataSchema = z
  .object({
    toolId: z.string().trim().max(32).optional(),
    referrerDomain: z.string().trim().max(255).optional(),
    utmSource: z.string().trim().max(120).optional(),
    utmMedium: z.string().trim().max(120).optional(),
    utmCampaign: z.string().trim().max(120).optional(),
    reportingPeriod: z.enum(PLANNING_PERIODS).optional(),
    currency: z.enum(CURRENCIES).optional(),
    mode: z.enum(["total", "gap"]).optional(),
    hasDiagnostics: z.boolean().optional(),
    changedField: z.string().trim().max(64).optional(),
    exportType: z.enum(["copy", "print"]).optional(),
    entryPoint: z.enum(["calculator", "direct", "quick_enquiry"]).optional(),
    category: z.string().trim().max(64).optional(),
    diagnosticAttached: z.boolean().optional(),
    sourceRoute: z.string().trim().max(120).optional(),
    visualizationId: z.string().trim().max(64).optional(),
    chartType: z.string().trim().max(32).optional(),
    analysisSection: z.string().trim().max(48).optional(),
    exportFormat: z.enum(["svg", "png", "csv", "print"]).optional(),
  })
  .strict();

export const analyticsEventSchema = z
  .object({
    toolId: z.string().trim().min(1).max(32),
    eventName: z.enum(ANALYTICS_EVENT_NAMES),
    sessionNonce: z.string().trim().max(64).optional(),
    attribution: analyticsAttributionSchema.optional(),
    metadata: analyticsMetadataSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const inspect = (obj: unknown, pathPrefix: string[]) => {
      if (!obj || typeof obj !== "object") return;
      for (const [key, val] of Object.entries(obj)) {
        if (FORBIDDEN_ANALYTICS_KEYS.has(key)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...pathPrefix, key],
            message: `Forbidden PII or financial field "${key}" is not allowed in analytics.`,
          });
        }
        if (val && typeof val === "object" && !Array.isArray(val)) {
          inspect(val, [...pathPrefix, key]);
        }
      }
    };
    inspect(data, []);
  });

export type AnalyticsEventInput = z.infer<typeof analyticsEventSchema>;
