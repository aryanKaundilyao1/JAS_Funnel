import type {
  CalculationMode,
  CalculatorInput,
  CalculatorResult,
  DiagnosticFinding,
  FunnelCounts,
  FunnelStage,
  FunnelStageKey,
} from "@/types/calculator";
import { PLANNING_DISCLAIMER, PLANNING_HORIZON_DAYS, STAGE_LABELS, STAGE_ORDER } from "./constants";
import { ceilActivity, percentageToDecimal, safeDivide } from "./conversions";

const ZERO_FUNNEL: FunnelCounts = {
  prospects: 0,
  bookedMeetings: 0,
  attendedMeetings: 0,
  qualifiedOpportunities: 0,
  wonDeals: 0,
};

function buildStages(requiredFunnel: FunnelCounts, input: CalculatorInput): FunnelStage[] {
  const rateByStage: Partial<Record<FunnelStageKey, number>> = {
    prospects: input.assumptions.contactToBookingRate,
    bookedMeetings: input.assumptions.meetingAttendanceRate,
    attendedMeetings: input.assumptions.qualificationRate,
    qualifiedOpportunities: input.assumptions.opportunityWinRate,
  };

  const canShowCurrent = input.businessContext?.currentComparisonConfirmed === true;

  return STAGE_ORDER.map((key) => {
    const required = requiredFunnel[key];
    const rawCurrent = canShowCurrent ? input.currentActivity?.[key] : undefined;
    const current = typeof rawCurrent === "number" ? rawCurrent : undefined;
    const delta = current !== undefined ? Math.max(0, required - current) : undefined;

    return {
      key,
      label: STAGE_LABELS[key],
      required,
      current,
      delta,
      conversionRateToNext: rateByStage[key],
    };
  });
}

function findZeroConversionRates(input: CalculatorInput): string[] {
  const { assumptions } = input;
  const zeroRates: string[] = [];
  if (assumptions.contactToBookingRate <= 0) {
    zeroRates.push("contactToBookingRate");
  }
  if (assumptions.meetingAttendanceRate <= 0) {
    zeroRates.push("meetingAttendanceRate");
  }
  if (assumptions.qualificationRate <= 0) {
    zeroRates.push("qualificationRate");
  }
  if (assumptions.opportunityWinRate <= 0) {
    zeroRates.push("opportunityWinRate");
  }
  return zeroRates;
}

/**
 * Calculates the reverse-engineered sales funnel for either total target or
 * incremental revenue gap mode.
 */
export function calculateFunnelForMode(
  input: CalculatorInput,
  modeOverride?: CalculationMode
): CalculatorResult {
  const mode = modeOverride ?? input.mode;
  const revenueGap = Math.max(0, input.targetRevenue - input.currentExpectedRevenue);
  const relevantRevenue = mode === "total" ? input.targetRevenue : revenueGap;

  const attainmentRatio = safeDivide(input.currentExpectedRevenue, input.targetRevenue);
  const attainmentPercentage =
    attainmentRatio === null ? null : Number((attainmentRatio * 100).toFixed(10));

  const rCb = percentageToDecimal(input.assumptions.contactToBookingRate);
  const rAtt = percentageToDecimal(input.assumptions.meetingAttendanceRate);
  const rQual = percentageToDecimal(input.assumptions.qualificationRate);
  const rWin = percentageToDecimal(input.assumptions.opportunityWinRate);

  const overallConversionRate = Number((rCb * rAtt * rQual * rWin * 100).toFixed(12));

  const diagnostics: DiagnosticFinding[] = [];
  const horizonDays = PLANNING_HORIZON_DAYS[input.planningPeriod];
  if (
    input.businessContext?.salesCycleDays !== undefined &&
    input.businessContext.salesCycleDays > horizonDays
  ) {
    diagnostics.push({
      code: "SALES_CYCLE_EXCEEDS_HORIZON",
      title: "Sales cycle exceeds planning horizon",
      message: `Average sales cycle (${input.businessContext.salesCycleDays} days) exceeds the ${input.planningPeriod} planning horizon (${horizonDays} days). Pipeline generated in this period may close in a future period.`,
      severity: "warning",
    });
  }

  if (relevantRevenue === 0) {
    if (input.targetRevenue > 0 && mode === "gap") {
      diagnostics.push({
        code: "TARGET_ALREADY_MET",
        title: "Revenue target already covered",
        message:
          "Current expected revenue meets or exceeds the target revenue; incremental gap activity required is 0.",
        severity: "info",
      });
    }

    const requiredFunnel = { ...ZERO_FUNNEL };
    return {
      status: "VALID",
      mode,
      currency: input.currency,
      planningPeriod: input.planningPeriod,
      targetRevenue: input.targetRevenue,
      currentExpectedRevenue: input.currentExpectedRevenue,
      revenueGap,
      relevantRevenue,
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel,
      stages: buildStages(requiredFunnel, input),
      diagnostics,
      planningDisclaimer: PLANNING_DISCLAIMER,
    };
  }

  if (input.averageDealValue <= 0) {
    const statusReason =
      "Average deal value must be greater than 0 when required revenue is greater than 0.";
    diagnostics.push({
      code: "ZERO_DEAL_VALUE",
      title: "Average deal value is zero",
      message: statusReason,
      severity: "critical",
    });
    const requiredFunnel = { ...ZERO_FUNNEL };
    return {
      status: "UNAVAILABLE",
      statusReason,
      mode,
      currency: input.currency,
      planningPeriod: input.planningPeriod,
      targetRevenue: input.targetRevenue,
      currentExpectedRevenue: input.currentExpectedRevenue,
      revenueGap,
      relevantRevenue,
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel,
      stages: buildStages(requiredFunnel, input),
      diagnostics,
      planningDisclaimer: PLANNING_DISCLAIMER,
    };
  }

  const zeroRates = findZeroConversionRates(input);
  if (zeroRates.length > 0) {
    const statusReason = `Cannot reverse-calculate funnel because conversion rate(s) are 0%: ${zeroRates.join(", ")}.`;
    diagnostics.push({
      code: "ZERO_CONVERSION_RATE",
      title: "Zero conversion rate blocks funnel calculation",
      message: statusReason,
      severity: "critical",
    });
    const requiredFunnel = { ...ZERO_FUNNEL };
    return {
      status: "IMPOSSIBLE",
      statusReason,
      mode,
      currency: input.currency,
      planningPeriod: input.planningPeriod,
      targetRevenue: input.targetRevenue,
      currentExpectedRevenue: input.currentExpectedRevenue,
      revenueGap,
      relevantRevenue,
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel,
      stages: buildStages(requiredFunnel, input),
      diagnostics,
      planningDisclaimer: PLANNING_DISCLAIMER,
    };
  }

  const wonDeals = ceilActivity(relevantRevenue / input.averageDealValue);
  const qualifiedOpportunities = ceilActivity(wonDeals / rWin);
  const attendedMeetings = ceilActivity(qualifiedOpportunities / rQual);
  const bookedMeetings = ceilActivity(attendedMeetings / rAtt);
  const prospects = ceilActivity(bookedMeetings / rCb);

  const requiredFunnel: FunnelCounts = {
    prospects,
    bookedMeetings,
    attendedMeetings,
    qualifiedOpportunities,
    wonDeals,
  };

  const nominalQualifiedPipelineValue = qualifiedOpportunities * input.averageDealValue;

  return {
    status: "VALID",
    mode,
    currency: input.currency,
    planningPeriod: input.planningPeriod,
    targetRevenue: input.targetRevenue,
    currentExpectedRevenue: input.currentExpectedRevenue,
    revenueGap,
    relevantRevenue,
    attainmentPercentage,
    nominalQualifiedPipelineValue,
    overallConversionRate,
    requiredFunnel,
    stages: buildStages(requiredFunnel, input),
    diagnostics,
    planningDisclaimer: PLANNING_DISCLAIMER,
  };
}

/**
 * Computes both Total Target and Incremental Gap funnel results for a single input.
 */
export function calculateBothModes(input: CalculatorInput): {
  totalTarget: CalculatorResult;
  incrementalGap: CalculatorResult;
} {
  return {
    totalTarget: calculateFunnelForMode(input, "total"),
    incrementalGap: calculateFunnelForMode(input, "gap"),
  };
}
