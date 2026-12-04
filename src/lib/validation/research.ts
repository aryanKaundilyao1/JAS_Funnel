import { z } from "zod";

const bandString = z.string().trim().min(1).max(32);

export const researchContributionSchema = z
  .object({
    toolId: z.string().trim().min(1).max(32),
    industry: z.string().trim().max(100).optional(),
    companySizeBand: bandString.optional(),
    market: z.string().trim().max(100).optional(),
    dealValueBand: bandString.optional(),
    revenueGapBand: bandString.optional(),
    qualificationRateBand: bandString.optional(),
    winRateBand: bandString.optional(),
    salesTeamSizeBand: bandString.optional(),
    primaryBottleneck: z.string().trim().max(64).optional(),
    noticeVersion: z.string().trim().min(1).max(32),
  })
  .strict();

export type ResearchContributionInput = z.infer<typeof researchContributionSchema>;
