import { TOOL_ID } from "../calculator/constants";
import {
  researchContributionSchema,
  type ResearchContributionInput,
} from "@/lib/validation/research";
import type {
  CalculatorInput,
  CalculatorResult,
  Currency,
  SalesDiagnostic,
} from "@/types/calculator";

function bandDealValue(dealValue: number, currency: Currency): string {
  if (!Number.isFinite(dealValue) || dealValue <= 0) {
    return `${currency} Unspecified`;
  }
  if (dealValue < 5_000) return `${currency} <5k`;
  if (dealValue < 25_000) return `${currency} 5k-25k`;
  if (dealValue < 100_000) return `${currency} 25k-100k`;
  if (dealValue < 500_000) return `${currency} 100k-500k`;
  return `${currency} 500k+`;
}

function bandRevenueGap(gap: number, currency: Currency): string {
  if (!Number.isFinite(gap) || gap <= 0) {
    return `${currency} 0 (No gap)`;
  }
  if (gap < 50_000) return `${currency} <50k`;
  if (gap < 250_000) return `${currency} 50k-250k`;
  if (gap < 1_000_000) return `${currency} 250k-1M`;
  return `${currency} 1M+`;
}

function bandPercentage(rate: number): string {
  if (!Number.isFinite(rate) || rate < 0) return "0%";
  if (rate < 15) return "<15%";
  if (rate < 30) return "15%-30%";
  if (rate < 50) return "30%-50%";
  if (rate < 75) return "50%-75%";
  return "75%+";
}

function bandTeamSize(teamSize?: number): string | undefined {
  if (teamSize === undefined || teamSize === null || !Number.isFinite(teamSize) || teamSize <= 0) {
    return undefined;
  }
  if (teamSize <= 2) return "1-2";
  if (teamSize <= 5) return "3-5";
  if (teamSize <= 15) return "6-15";
  if (teamSize <= 50) return "16-50";
  return "50+";
}

/**
 * Normalizes calculator inputs and diagnostics into broad, non-identifying
 * research bands and validates against `researchContributionSchema`.
 * Currency labels are preserved without speculative FX conversion.
 */
export function normalizeResearchContribution(params: {
  input: CalculatorInput;
  result: CalculatorResult;
  diagnostics: SalesDiagnostic[];
  noticeVersion: string;
}): ResearchContributionInput {
  const { input, result, diagnostics, noticeVersion } = params;

  const industry = input.businessContext?.industry?.trim().slice(0, 100);
  const companySizeBand = input.businessContext?.companySize?.trim().slice(0, 32);
  const market = (input.businessContext?.targetMarkets ?? input.businessContext?.country)
    ?.trim()
    .slice(0, 100);

  const primaryDiagnostic =
    diagnostics.find(
      (d) => d.category !== "INSUFFICIENT_DATA" && d.category !== "TARGET_ALREADY_ACHIEVED"
    ) ?? diagnostics[0];

  const payload: ResearchContributionInput = {
    toolId: TOOL_ID,
    ...(industry ? { industry } : {}),
    ...(companySizeBand ? { companySizeBand } : {}),
    ...(market ? { market } : {}),
    dealValueBand: bandDealValue(input.averageDealValue, input.currency),
    revenueGapBand: bandRevenueGap(result.revenueGap, input.currency),
    qualificationRateBand: bandPercentage(input.assumptions.qualificationRate),
    winRateBand: bandPercentage(input.assumptions.opportunityWinRate),
    ...(bandTeamSize(input.businessContext?.salesTeamSize)
      ? { salesTeamSizeBand: bandTeamSize(input.businessContext?.salesTeamSize) }
      : {}),
    ...(primaryDiagnostic ? { primaryBottleneck: primaryDiagnostic.category } : {}),
    noticeVersion,
  };

  return researchContributionSchema.parse(payload);
}
