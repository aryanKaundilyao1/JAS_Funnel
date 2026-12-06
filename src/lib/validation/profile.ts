import { z } from "zod";
import { TOOLKIT_ACTIVITY_TYPES } from "@/types/auth";

export const DEFAULT_POLICY_VERSION = "2026-12-v1";

const optionalPhoneSchema = z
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
  .nullable()
  .optional();

const optionalShortText = (max: number) => z.string().trim().max(max).nullable().optional();

/**
 * Validates first-time visitor onboarding and explicit terms/privacy acceptance.
 * `.strict()` rejects any mass-assignment attempts (`staffRole`, `accountStatus`, `userId`, `id`).
 */
export const profileOnboardingSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required (2–160 characters).").max(160),
    companyName: z.string().trim().min(2, "Company name is required (2–200 characters).").max(200),
    designation: z
      .string()
      .trim()
      .min(2, "Role or designation is required (2–120 characters).")
      .max(120),
    phone: optionalPhoneSchema,
    country: optionalShortText(100),
    industry: optionalShortText(100),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "You must accept the Terms of Use to continue." }),
    }),
    acknowledgePrivacy: z.literal(true, {
      errorMap: () => ({ message: "You must acknowledge the Privacy Notice to continue." }),
    }),
    policyVersion: z.string().trim().min(1).max(32).default(DEFAULT_POLICY_VERSION),
  })
  .strict();

export type ProfileOnboardingInput = z.infer<typeof profileOnboardingSchema>;

/**
 * Validates authenticated profile updates. Strictly excludes privilege,
 * identity, and account-status fields.
 */
export const profileUpdateSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(160)
      .optional(),
    companyName: z
      .string()
      .trim()
      .min(2, "Company name must be at least 2 characters.")
      .max(200)
      .optional(),
    designation: z
      .string()
      .trim()
      .min(2, "Role or designation must be at least 2 characters.")
      .max(120)
      .optional(),
    phone: optionalPhoneSchema,
    country: optionalShortText(100),
    industry: optionalShortText(100),
  })
  .strict();

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

/**
 * Validates authenticated toolkit activity logging payloads.
 */
export const activityRecordSchema = z
  .object({
    toolId: z.string().trim().min(1).max(32).default("JAS-TOOL-001"),
    activityType: z.enum(TOOLKIT_ACTIVITY_TYPES),
    metadata: z.record(z.string(), z.unknown()).optional().default({}),
  })
  .strict();

export type ActivityRecordInput = z.infer<typeof activityRecordSchema>;
