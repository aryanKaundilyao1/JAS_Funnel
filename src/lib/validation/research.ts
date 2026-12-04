import { z } from "zod";
import { CURRENCIES } from "@/types/calculator";

const bandString = z.string().trim().min(1).max(32);

export const researchContributionSchema = z
  .object({
    toolId: z.string().trim().min(1).max(32),
    toolVersion: z.string().trim().max(24).optional(),
    currency: z.enum(CURRENCIES).optional(),
    industry: z.string().trim().max(100).optional(),
    companySizeBand: bandString.optional(),
    market: z.string().trim().max(100).optional(),
    dealValueBand: bandString.optional(),
    revenueGapBand: bandString.optional(),
    meetingVolumeBand: bandString.optional(),
    qualificationRateBand: bandString.optional(),
    winRateBand: bandString.optional(),
    salesTeamSizeBand: bandString.optional(),
    primaryBottleneck: z.string().trim().max(64).optional(),
    noticeVersion: z.string().trim().min(1).max(32),
  })
  .strict();

export const researchSubmissionSchema = researchContributionSchema
  .extend({
    researchConsent: z.literal(true, {
      errorMap: () => ({
        message: "Explicit voluntary authorization is required to submit research data.",
      }),
    }),
  })
  .strict();

export type ResearchContributionInput = z.infer<typeof researchContributionSchema>;
export type ResearchSubmissionInput = z.infer<typeof researchSubmissionSchema>;
