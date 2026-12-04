import { z } from "zod";
import { NETWORK_INTEREST_TYPES } from "@/types/network";

export const networkInterestSchema = z
  .object({
    interestType: z.enum(NETWORK_INTEREST_TYPES),
    fullName: z.string().trim().min(2, "Full name is required").max(160),
    email: z.string().trim().email("Valid email address is required").max(255),
    companyName: z.string().trim().min(2, "Company name is required").max(200),
    designation: z.string().trim().max(120).optional(),
    phone: z.string().trim().max(40).optional(),
    linkedinUrl: z
      .string()
      .trim()
      .url("Must be a valid LinkedIn URL")
      .max(255)
      .optional()
      .or(z.literal("")),
    expertiseIndustries: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    geographicCoverage: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    opportunityCategories: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    capabilitiesSummary: z.string().trim().max(2000).optional(),
    contributionPreferences: z.string().trim().max(1000).optional(),
    preferredCustomerTypes: z.string().trim().max(500).optional(),
    targetMarkets: z.string().trim().max(500).optional(),
    minEngagementValue: z.string().trim().max(64).optional(),
    commercialPreferences: z.string().trim().max(1000).optional(),
    sourceToolId: z.string().trim().max(32).optional(),
    guidelinesAccepted: z.literal(true, {
      errorMap: () => ({
        message: "You must accept the network guidelines to register.",
      }),
    }),
    noticeVersion: z.string().trim().min(1).max(32),
    honeypot: z.string().max(0, "Invalid submission").optional().default(""),
    turnstileToken: z.string().trim().max(2048).optional(),
  })
  .strict();

export type NetworkInterestInput = z.infer<typeof networkInterestSchema>;
