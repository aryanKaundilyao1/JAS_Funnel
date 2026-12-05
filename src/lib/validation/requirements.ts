import { z } from "zod";
import {
  CALCULATION_MODES,
  CURRENCIES,
  DIAGNOSTIC_CATEGORIES,
  PLANNING_PERIODS,
} from "@/types/calculator";
import { REQUIREMENT_CATEGORIES } from "@/types/requirements";

export const safeDiagnosticSummarySchema = z
  .object({
    toolId: z.string().trim().min(1).max(32),
    calculationVersion: z.string().trim().min(1).max(24),
    reportingPeriod: z.enum(PLANNING_PERIODS),
    currency: z.enum(CURRENCIES),
    selectedMode: z.enum(CALCULATION_MODES),
    bottleneckCategories: z.array(z.enum(DIAGNOSTIC_CATEGORIES)).max(11),
    revenueGapBand: z.string().trim().min(1).max(48),
    meetingRequirementBand: z.string().trim().min(1).max(48),
    dealValueBand: z.string().trim().min(1).max(48),
    selectedActionTitles: z.array(z.string().trim().min(1).max(160)).max(10),
  })
  .strict();

export const requirementConsentsSchema = z
  .object({
    requirementContact: z.literal(true, {
      errorMap: () => ({
        message: "Consent to be contacted about this requirement is required.",
      }),
    }),
    diagnosticAttachment: z.boolean().default(false),
    communityInterest: z.boolean().default(false),
    contributorInterest: z.boolean().default(false),
    providerInterest: z.boolean().default(false),
    marketingOptIn: z.boolean().default(false),
    thirdPartyIntro: z.boolean().default(false),
    noticeVersion: z.string().trim().min(1).max(32),
  })
  .strict();

export const campaignAttributionSchema = z
  .object({
    utmSource: z.string().trim().max(120).optional(),
    utmMedium: z.string().trim().max(120).optional(),
    utmCampaign: z.string().trim().max(120).optional(),
    referrerDomain: z.string().trim().max(255).optional(),
  })
  .strict();

export const requirementSubmissionSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(160),
    email: z.string().trim().email("Valid email address is required").max(255),
    companyName: z.string().trim().min(2, "Company name is required").max(200),
    designation: z.string().trim().max(120).optional(),
    phone: z
      .string()
      .trim()
      .max(40)
      .refine(
        (val) => {
          if (!val) return true;
          const digits = val.replace(/\D/g, "");
          return /^\+?[0-9\s().-]+$/.test(val) && digits.length >= 6 && digits.length <= 15;
        },
        { message: "Please enter a valid phone number (6–15 digits, optional + country code)." }
      )
      .optional(),
    companyWebsite: z
      .string()
      .trim()
      .url("Must be a valid URL")
      .max(255)
      .optional()
      .or(z.literal("")),
    industry: z.string().trim().max(100).optional(),
    country: z.string().trim().max(100).optional(),
    companySize: z.string().trim().max(64).optional(),

    requirementCategory: z.enum(REQUIREMENT_CATEGORIES),
    requirementDescription: z.string().trim().max(4000).optional().default(""),
    submissionEntryPoint: z.enum(["detailed_form", "quick_enquiry"]).optional(),
    productsServices: z.string().trim().max(1000).optional(),
    targetCustomers: z.string().trim().max(1000).optional(),
    targetMarkets: z.string().trim().max(1000).optional(),
    budgetRange: z.string().trim().max(64).optional(),
    budgetCurrency: z.enum(CURRENCIES).optional(),
    purchaseTimeline: z.string().trim().max(64).optional(),
    desiredOutcome: z.string().trim().max(1500).optional(),

    sourceToolId: z.string().trim().min(1).max(32),
    toolVersion: z.string().trim().min(1).max(24),

    diagnosticSummary: safeDiagnosticSummarySchema.optional(),
    campaignAttribution: campaignAttributionSchema.optional(),
    partnerReferral: z.string().trim().max(120).optional(),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),

    honeypot: z.string().max(0, "Invalid submission").optional().default(""),
    turnstileToken: z.string().trim().max(2048).optional(),
    consents: requirementConsentsSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      (data.submissionEntryPoint ?? "detailed_form") !== "quick_enquiry" &&
      data.requirementDescription.length < 10
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["requirementDescription"],
        message: "Please describe your requirement (at least 10 characters)",
      });
    }
    if (data.diagnosticSummary && !data.consents.diagnosticAttachment) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["diagnosticSummary"],
        message:
          "Diagnostic summary cannot be attached without explicit diagnosticAttachment consent.",
      });
    }
  });

export type RequirementSubmissionInput = z.infer<typeof requirementSubmissionSchema>;
