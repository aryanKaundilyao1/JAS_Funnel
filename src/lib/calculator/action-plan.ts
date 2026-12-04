import type {
  ActionPlanItem,
  CalculatorResult,
  DiagnosticCategory,
  DiagnosticSeverity,
  SalesDiagnostic,
} from "@/types/calculator";

const SEVERITY_RANK: Record<DiagnosticSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const CATEGORY_IMPACT_RANK: Record<DiagnosticCategory, number> = {
  CAPACITY_CONSTRAINT: 1,
  QUALIFICATION_CONVERSION_GAP: 2,
  OPPORTUNITY_WIN_RATE_GAP: 3,
  BOOKING_CONVERSION_GAP: 4,
  ATTENDANCE_CONVERSION_GAP: 5,
  INSUFFICIENT_MEETING_VOLUME: 6,
  INSUFFICIENT_PROSPECT_VOLUME: 7,
  LOW_DEAL_VALUE_RELATIVE_TO_TARGET: 8,
  SALES_CYCLE_TIMING_RISK: 9,
  INSUFFICIENT_DATA: 10,
  TARGET_ALREADY_ACHIEVED: 11,
};

const ACTION_TITLES: Record<DiagnosticCategory, string> = {
  CAPACITY_CONSTRAINT: "Rebalance team capacity or reduce activity load",
  QUALIFICATION_CONVERSION_GAP: "Improve meeting-to-qualified-opportunity conversion",
  OPPORTUNITY_WIN_RATE_GAP: "Strengthen late-stage opportunity win rate",
  BOOKING_CONVERSION_GAP: "Optimize outreach-to-booking conversion",
  ATTENDANCE_CONVERSION_GAP: "Reduce meeting no-shows and improve attendance",
  INSUFFICIENT_MEETING_VOLUME: "Close the booked and attended meeting gap",
  INSUFFICIENT_PROSPECT_VOLUME: "Expand qualified top-of-funnel prospect volume",
  LOW_DEAL_VALUE_RELATIVE_TO_TARGET: "Evaluate deal packaging or higher-ACV segments",
  SALES_CYCLE_TIMING_RISK: "Separate in-period closing from future pipeline generation",
  INSUFFICIENT_DATA: "Confirm baseline activity and operational context",
  TARGET_ALREADY_ACHIEVED: "Protect expected closes and build next-period pipeline",
};

function buildPotentialBenefit(
  diagnostic: SalesDiagnostic,
  result: CalculatorResult
): string | undefined {
  if (diagnostic.category === "TARGET_ALREADY_ACHIEVED") {
    return undefined;
  }
  if (diagnostic.category === "INSUFFICIENT_DATA") {
    return "Enables stage-by-stage bottleneck isolation without guesswork.";
  }
  if (result.status !== "VALID") {
    return undefined;
  }
  if (
    diagnostic.category === "QUALIFICATION_CONVERSION_GAP" ||
    diagnostic.category === "BOOKING_CONVERSION_GAP" ||
    diagnostic.category === "ATTENDANCE_CONVERSION_GAP"
  ) {
    return `Improving conversion efficiency reduces the ${result.requiredFunnel.prospects} prospects and ${result.requiredFunnel.bookedMeetings} booked meetings currently required.`;
  }
  if (diagnostic.category === "OPPORTUNITY_WIN_RATE_GAP") {
    return `Raising win rate lowers the ${result.requiredFunnel.qualifiedOpportunities} qualified opportunities needed for ${result.requiredFunnel.wonDeals} won deals.`;
  }
  return undefined;
}

/**
 * Generates a deterministic, prioritized action plan from diagnostic findings.
 * Any external JAS assistance is strictly optional.
 */
export function generateActionPlan(
  diagnostics: SalesDiagnostic[],
  result: CalculatorResult
): ActionPlanItem[] {
  const sorted = [...diagnostics].sort((a, b) => {
    const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return CATEGORY_IMPACT_RANK[a.category] - CATEGORY_IMPACT_RANK[b.category];
  });

  return sorted.map((diagnostic, index) => {
    const numericalEvidence =
      diagnostic.supportingEvidence.length > 0
        ? diagnostic.supportingEvidence.join("; ")
        : `Required funnel: ${result.requiredFunnel.wonDeals} deals from ${result.requiredFunnel.bookedMeetings} booked meetings`;

    const optionalJasNote = diagnostic.suggestedRequirementCategory
      ? ` (Optional: if you want external support, you may submit a "${diagnostic.suggestedRequirementCategory}" requirement to JAS.)`
      : "";

    return {
      priority: index + 1,
      title: ACTION_TITLES[diagnostic.category],
      explanation: diagnostic.explanation,
      relatedDiagnosticId: diagnostic.id,
      numericalEvidence,
      suggestedNextStep: `${diagnostic.recommendedAction}${optionalJasNote}`,
      potentialModeledBenefit: buildPotentialBenefit(diagnostic, result),
    };
  });
}
