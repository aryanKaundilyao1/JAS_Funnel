import {
  DIAGNOSTIC_CATEGORIES,
  type CalculatorInput,
  type CalculatorResult,
  type CapacityResult,
  type ConversionAssumptions,
  type DiagnosticCategory,
  type DiagnosticSeverity,
  type SalesCycleAnalysis,
  type SalesDiagnostic,
  type StageComparison,
} from "@/types/calculator";
import type { RequirementCategory } from "@/types/requirements";

export interface DiagnosticsInput {
  input: CalculatorInput;
  result: CalculatorResult;
  comparison: StageComparison[];
  capacity: CapacityResult;
  salesCycle: SalesCycleAnalysis;
}

const SEVERITY_ORDER: Record<DiagnosticSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const CATEGORY_ORDER: Record<DiagnosticCategory, number> = Object.fromEntries(
  DIAGNOSTIC_CATEGORIES.map((category, index) => [category, index])
) as Record<DiagnosticCategory, number>;

interface ConversionCheckSpec {
  rateKey: keyof ConversionAssumptions;
  category: DiagnosticCategory;
  id: string;
  label: string;
  suggestedRequirementCategory: RequirementCategory;
  recommendedAction: string;
}

const CONVERSION_CHECKS: ConversionCheckSpec[] = [
  {
    rateKey: "contactToBookingRate",
    category: "BOOKING_CONVERSION_GAP",
    id: "diag-booking-conversion-gap",
    label: "Contact-to-booking conversion rate",
    suggestedRequirementCategory: "Lead generation",
    recommendedAction:
      "Review outreach messaging, targeting criteria, and follow-up cadence against your target booking rate.",
  },
  {
    rateKey: "meetingAttendanceRate",
    category: "ATTENDANCE_CONVERSION_GAP",
    id: "diag-attendance-conversion-gap",
    label: "Meeting attendance rate",
    suggestedRequirementCategory: "Qualified meeting generation",
    recommendedAction:
      "Strengthen pre-meeting reminders, calendar confirmation workflows, and agenda clarity to reduce no-shows.",
  },
  {
    rateKey: "qualificationRate",
    category: "QUALIFICATION_CONVERSION_GAP",
    id: "diag-qualification-conversion-gap",
    label: "Meeting-to-qualified-opportunity rate",
    suggestedRequirementCategory: "Customer acquisition",
    recommendedAction:
      "Tighten ICP qualification criteria before booking and standardize discovery call qualification.",
  },
  {
    rateKey: "opportunityWinRate",
    category: "OPPORTUNITY_WIN_RATE_GAP",
    id: "diag-opportunity-win-rate-gap",
    label: "Opportunity win rate",
    suggestedRequirementCategory: "Business consulting",
    recommendedAction:
      "Audit late-stage deal loss reasons, proposal positioning, and stakeholder alignment to close the win-rate gap.",
  },
];

function checkTargetAchieved(result: CalculatorResult): SalesDiagnostic | null {
  if (result.status !== "VALID" || result.mode !== "gap") {
    return null;
  }
  if (result.revenueGap > 0) {
    return null;
  }

  return {
    id: "diag-target-already-achieved",
    category: "TARGET_ALREADY_ACHIEVED",
    severity: "info",
    title: "Revenue target already covered by expected revenue",
    explanation:
      "Current expected revenue meets or exceeds the target revenue for this planning period, leaving zero incremental revenue gap.",
    supportingEvidence: [
      `Modeled revenue gap: ${result.currency} 0`,
      `Attainment percentage: ${result.attainmentPercentage !== null ? `${result.attainmentPercentage.toFixed(1)}%` : "100%+"}`,
    ],
    recommendedAction:
      "Maintain existing pipeline hygiene and focus on protecting expected close rates and building pipeline for the next period.",
    dataLimitations: [
      "Expected revenue is user-supplied and assumes current pipeline closes as anticipated.",
    ],
  };
}

function checkInsufficientData(params: DiagnosticsInput): SalesDiagnostic | null {
  const { input, result, comparison, capacity, salesCycle } = params;
  const missingItems: string[] = [];

  if (result.status !== "VALID") {
    missingItems.push(
      result.statusReason ?? "Core funnel calculation is unavailable or impossible."
    );
  }
  if (!input.businessContext?.currentComparisonConfirmed) {
    missingItems.push(
      "Observed performance bottlenecks cannot yet be established: current activity comparison is unconfirmed."
    );
  } else if (comparison.every((c) => c.status !== "AVAILABLE")) {
    missingItems.push(
      "Observed performance bottlenecks cannot yet be established: no confirmed current activity counts were provided."
    );
  }
  if (capacity.status !== "AVAILABLE") {
    missingItems.push(capacity.reason ?? "Sales team size or rep capacity was not supplied.");
  }
  if (salesCycle.status !== "AVAILABLE") {
    missingItems.push("Average sales cycle days were not supplied for timing feasibility.");
  }
  if (!input.businessContext?.targetAssumptions) {
    missingItems.push(
      "No explicit target conversion assumptions were supplied; conversion-rate gaps are not inferred from external benchmarks (use Scenarios for hypothetical modeled improvement opportunities)."
    );
  }

  if (missingItems.length === 0) {
    return null;
  }

  return {
    id: "diag-insufficient-data",
    category: "INSUFFICIENT_DATA",
    severity: result.status !== "VALID" ? "warning" : "info",
    title: "Additional context needed for full funnel diagnostics",
    explanation:
      "Observed performance bottlenecks cannot be fully established when comparable current activity counts, cohort confirmation, or target assumptions are missing.",
    supportingEvidence: missingItems,
    baselineOrComparison: "Data Readiness / Limitation",
    recommendedAction:
      "Provide confirmed current activity counts, team capacity, sales cycle length, and your own target conversion rates to isolate observed bottlenecks, or explore hypothetical sensitivity in Scenarios.",
    dataLimitations: [
      "JAS Funnel never fabricates industry benchmarks or missing operational metrics, and never labels a stage rate as poor merely because its percentage is lower than another stage's percentage.",
    ],
  };
}

function checkVolumeShortfalls(
  comparison: StageComparison[],
  input: CalculatorInput
): SalesDiagnostic[] {
  if (!input.businessContext?.currentComparisonConfirmed) {
    return [];
  }

  const findings: SalesDiagnostic[] = [];

  const prospectsStage = comparison.find((s) => s.stage === "prospects");
  if (
    prospectsStage &&
    prospectsStage.status === "AVAILABLE" &&
    (prospectsStage.additionalNeeded ?? 0) > 0
  ) {
    const pct = prospectsStage.achievementPercentage;
    findings.push({
      id: "diag-insufficient-prospect-volume",
      category: "INSUFFICIENT_PROSPECT_VOLUME",
      severity: pct !== null && pct < 50 ? "critical" : "warning",
      title: "Confirmed prospect volume is below required funnel volume",
      explanation:
        "Confirmed current prospect outreach is lower than the prospect volume required to sustain your target funnel.",
      supportingEvidence: [
        `Current prospects: ${prospectsStage.current ?? 0}`,
        `Required prospects: ${prospectsStage.required}`,
        `Additional prospects needed: ${prospectsStage.additionalNeeded ?? 0}`,
      ],
      baselineOrComparison:
        pct !== null
          ? `Observed Performance Bottleneck — ${pct.toFixed(1)}% of required prospect volume`
          : "Observed Performance Bottleneck",
      recommendedAction:
        "Expand qualified prospect sourcing or improve contact-to-booking conversion to reduce required outreach volume.",
      dataLimitations: ["Comparison relies on user-confirmed current prospect activity."],
      suggestedRequirementCategory: "Lead generation",
    });
  }

  const bookedStage = comparison.find((s) => s.stage === "bookedMeetings");
  const attendedStage = comparison.find((s) => s.stage === "attendedMeetings");
  const meetingShortfalls = [bookedStage, attendedStage].filter((s): s is StageComparison =>
    Boolean(s && s.status === "AVAILABLE" && (s.additionalNeeded ?? 0) > 0)
  );

  if (meetingShortfalls.length > 0) {
    const primary = meetingShortfalls[0]!;
    const minAchievement = meetingShortfalls.reduce<number | null>((min, item) => {
      if (item.achievementPercentage === null) return min;
      if (min === null) return item.achievementPercentage;
      return Math.min(min, item.achievementPercentage);
    }, null);

    findings.push({
      id: "diag-insufficient-meeting-volume",
      category: "INSUFFICIENT_MEETING_VOLUME",
      severity: minAchievement !== null && minAchievement < 50 ? "critical" : "warning",
      title: "Confirmed meeting volume is below required funnel volume",
      explanation:
        "Confirmed booked or attended meetings fall short of the meeting volume needed to generate target qualified opportunities.",
      supportingEvidence: meetingShortfalls.map(
        (s) =>
          `${s.label}: ${s.current ?? 0} current vs. ${s.required} required (${s.additionalNeeded ?? 0} additional needed)`
      ),
      baselineOrComparison:
        primary.achievementPercentage !== null
          ? `Observed Performance Bottleneck — ${primary.achievementPercentage.toFixed(1)}% of required ${primary.label.toLowerCase()}`
          : "Observed Performance Bottleneck",
      recommendedAction:
        "Increase booked meeting output or improve attendance and qualification rates so fewer meetings are required.",
      dataLimitations: ["Comparison relies on user-confirmed meeting counts."],
      suggestedRequirementCategory: "Qualified meeting generation",
    });
  }

  return findings;
}

function checkConversionGaps(input: CalculatorInput): SalesDiagnostic[] {
  const targetAssumptions = input.businessContext?.targetAssumptions;
  if (!targetAssumptions) {
    return [];
  }

  const findings: SalesDiagnostic[] = [];

  for (const spec of CONVERSION_CHECKS) {
    const targetRate = targetAssumptions[spec.rateKey];
    if (targetRate === undefined || targetRate === null || !Number.isFinite(targetRate)) {
      continue;
    }

    const currentRate = input.assumptions[spec.rateKey];
    const pointGap = targetRate - currentRate;
    if (pointGap <= 0) {
      continue;
    }

    const relativeGapPct = targetRate > 0 ? (pointGap / targetRate) * 100 : 0;
    const severity: DiagnosticSeverity =
      pointGap >= 15 || relativeGapPct >= 30 ? "critical" : "warning";

    const isObservedCohort = input.businessContext?.historicalCohortConfirmed === true;
    const distinctionPrefix = isObservedCohort
      ? "Observed Performance Bottleneck"
      : "Modeled Improvement Opportunity";

    findings.push({
      id: spec.id,
      category: spec.category,
      severity,
      title: `${spec.label} is below your target assumption`,
      explanation: `Your ${isObservedCohort ? "confirmed" : "modeled"} ${spec.label.toLowerCase()} (${currentRate}%) is ${pointGap.toFixed(1)} percentage points below your explicitly supplied target (${targetRate}%).`,
      supportingEvidence: [
        `Current assumption: ${currentRate}%`,
        `User-supplied target assumption: ${targetRate}%`,
        `Gap: ${pointGap.toFixed(1)} percentage points`,
      ],
      baselineOrComparison: `${distinctionPrefix} — Current ${currentRate}% vs. user target ${targetRate}%`,
      recommendedAction: spec.recommendedAction,
      dataLimitations: [
        "Evaluated strictly against your user-supplied targetAssumptions; no external industry benchmarks were used, and lower percentage rates are never judged poor in isolation.",
      ],
      suggestedRequirementCategory: spec.suggestedRequirementCategory,
    });
  }

  return findings;
}

function checkDealValuePressure(
  input: CalculatorInput,
  result: CalculatorResult
): SalesDiagnostic | null {
  if (result.status !== "VALID" || result.relevantRevenue <= 0 || input.averageDealValue <= 0) {
    return null;
  }

  const wonDeals = result.requiredFunnel.wonDeals;
  const dealShareOfTarget = input.averageDealValue / result.relevantRevenue;

  if (wonDeals < 20 || dealShareOfTarget >= 0.05) {
    return null;
  }

  return {
    id: "diag-low-deal-value",
    category: "LOW_DEAL_VALUE_RELATIVE_TO_TARGET",
    severity: "warning",
    title: "High deal volume required relative to average deal value",
    explanation: `At the current average deal value, achieving the modeled revenue requires ${wonDeals} closed deals in a single ${input.planningPeriod} period, creating substantial top-of-funnel volume pressure.`,
    supportingEvidence: [
      `Required closed deals: ${wonDeals}`,
      `Each deal represents ${(dealShareOfTarget * 100).toFixed(1)}% of relevant target revenue`,
      `Required prospects: ${result.requiredFunnel.prospects}`,
    ],
    recommendedAction:
      "Evaluate multi-year contracts, packaging/upsell tiers, or higher-ACV segments to reduce required deal count.",
    dataLimitations: ["Assumes uniform average deal value across all closed deals."],
    suggestedRequirementCategory: "Customer acquisition",
  };
}

function checkCapacityConstraint(capacity: CapacityResult): SalesDiagnostic | null {
  if (capacity.status !== "AVAILABLE") {
    return null;
  }

  const additionalNeeded = capacity.additionalCapacityNeeded ?? 0;
  const teamOver =
    capacity.requiredTeamSizeAtSuppliedProductivity !== null &&
    capacity.teamSize !== null &&
    capacity.requiredTeamSizeAtSuppliedProductivity > capacity.teamSize;

  if (additionalNeeded <= 0 && !teamOver) {
    return null;
  }

  const isCritical =
    capacity.requiredTeamSizeAtSuppliedProductivity !== null &&
    capacity.teamSize !== null &&
    capacity.teamSize > 0 &&
    capacity.requiredTeamSizeAtSuppliedProductivity >= capacity.teamSize * 1.5;

  const evidence: string[] = [];
  if (capacity.teamSize !== null) {
    evidence.push(`Current team size: ${capacity.teamSize}`);
  }
  if (capacity.requiredTeamSizeAtSuppliedProductivity !== null) {
    evidence.push(
      `Estimated team size needed at supplied productivity: ${capacity.requiredTeamSizeAtSuppliedProductivity}`
    );
  }
  if (additionalNeeded > 0) {
    evidence.push(`Additional capacity needed: ${additionalNeeded}`);
  }

  return {
    id: "diag-capacity-constraint",
    category: "CAPACITY_CONSTRAINT",
    severity: isCritical ? "critical" : "warning",
    title: "Required funnel activity exceeds reported team capacity",
    explanation:
      "The required outreach or meeting load exceeds the capacity implied by your supplied team size and per-rep productivity.",
    supportingEvidence: evidence,
    recommendedAction:
      "Improve conversion rates to lower required activity, automate workflow bottlenecks, or add selling capacity.",
    dataLimitations: [
      "Capacity estimate is derived strictly from user-supplied team size and per-rep capacity.",
    ],
    suggestedRequirementCategory: "Recruitment",
  };
}

function checkSalesCycleRisk(salesCycle: SalesCycleAnalysis): SalesDiagnostic | null {
  if (salesCycle.status !== "AVAILABLE" || !salesCycle.exceedsHorizon) {
    return null;
  }

  return {
    id: "diag-sales-cycle-timing-risk",
    category: "SALES_CYCLE_TIMING_RISK",
    severity: "warning",
    title: "Average sales cycle exceeds the planning horizon",
    explanation:
      salesCycle.warning ??
      `Reported sales cycle (${salesCycle.salesCycleDays} days) is longer than the ${salesCycle.planningHorizonDays}-day planning horizon.`,
    supportingEvidence: [
      `Average sales cycle: ${salesCycle.salesCycleDays} days`,
      `Planning horizon: ${salesCycle.planningHorizonDays} days`,
    ],
    recommendedAction:
      "Separate in-period revenue closing (from existing pipeline) from pipeline-generation targets for future periods.",
    dataLimitations: [
      "Average cycle length does not predict exact close dates for individual deals.",
    ],
    suggestedRequirementCategory: "Business consulting",
  };
}

/**
 * Generates deterministic, non-invented sales diagnostics from funnel,
 * comparison, capacity, and sales-cycle analyses.
 */
export function generateDiagnostics(params: DiagnosticsInput): SalesDiagnostic[] {
  const diagnostics: SalesDiagnostic[] = [];

  const targetAchieved = checkTargetAchieved(params.result);
  if (targetAchieved) {
    diagnostics.push(targetAchieved);
  }

  diagnostics.push(...checkVolumeShortfalls(params.comparison, params.input));
  diagnostics.push(...checkConversionGaps(params.input));

  const dealValueDiag = checkDealValuePressure(params.input, params.result);
  if (dealValueDiag) {
    diagnostics.push(dealValueDiag);
  }

  const capacityDiag = checkCapacityConstraint(params.capacity);
  if (capacityDiag) {
    diagnostics.push(capacityDiag);
  }

  const cycleDiag = checkSalesCycleRisk(params.salesCycle);
  if (cycleDiag) {
    diagnostics.push(cycleDiag);
  }

  const insufficientData = checkInsufficientData(params);
  if (insufficientData) {
    diagnostics.push(insufficientData);
  }

  return diagnostics.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
  });
}
