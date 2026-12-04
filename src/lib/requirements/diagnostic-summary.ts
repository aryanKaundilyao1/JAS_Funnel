import { CALCULATION_VERSION, TOOL_ID } from "../calculator/constants";
import type {
  ActionPlanItem,
  CalculationMode,
  CalculatorInput,
  CalculatorResult,
  Currency,
  DiagnosticCategory,
  PlanningPeriod,
  SalesDiagnostic,
} from "@/types/calculator";

/**
 * Strictly allowlisted diagnostic summary safe for optional attachment to a
 * commercial requirement submission. Never includes exact financial figures,
 * raw funnel counts, PII, or free-text inputs.
 */
export interface SafeDiagnosticSummary {
  toolId: string;
  calculationVersion: string;
  reportingPeriod: PlanningPeriod;
  currency: Currency;
  selectedMode: CalculationMode;
  bottleneckCategories: DiagnosticCategory[];
  revenueGapBand: string;
  meetingRequirementBand: string;
  dealValueBand: string;
  selectedActionTitles: string[];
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

function bandMeetings(bookedMeetings: number): string {
  if (!Number.isFinite(bookedMeetings) || bookedMeetings <= 0) {
    return "0 meetings";
  }
  if (bookedMeetings < 25) return "1-24 meetings";
  if (bookedMeetings < 100) return "25-99 meetings";
  if (bookedMeetings < 250) return "100-249 meetings";
  if (bookedMeetings < 500) return "250-499 meetings";
  return "500+ meetings";
}

/**
 * Builds an allowlisted SafeDiagnosticSummary containing only banded metrics,
 * diagnostic category codes, and deterministic action titles.
 */
export function generateSafeDiagnosticSummary(params: {
  input: CalculatorInput;
  result: CalculatorResult;
  diagnostics: SalesDiagnostic[];
  actionPlan: ActionPlanItem[];
}): SafeDiagnosticSummary {
  const { input, result, diagnostics, actionPlan } = params;

  const bottleneckCategories = Array.from(new Set(diagnostics.map((d) => d.category)));

  const selectedActionTitles = actionPlan.map((item) => item.title);

  return {
    toolId: TOOL_ID,
    calculationVersion: CALCULATION_VERSION,
    reportingPeriod: input.planningPeriod,
    currency: input.currency,
    selectedMode: input.mode,
    bottleneckCategories,
    revenueGapBand: bandRevenueGap(result.revenueGap, input.currency),
    meetingRequirementBand: bandMeetings(result.requiredFunnel.bookedMeetings),
    dealValueBand: bandDealValue(input.averageDealValue, input.currency),
    selectedActionTitles,
  };
}
