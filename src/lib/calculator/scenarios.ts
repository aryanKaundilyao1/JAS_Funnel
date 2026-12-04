import { ceilActivity, percentageToDecimal } from "./conversions";
import { calculateBothModes } from "./funnel";
import type {
  CalculatorInput,
  CalculatorResult,
  ConversionAssumptions,
  ForwardModeledOutcomes,
  ScenarioComparisonResult,
  ScenarioDelta,
  ScenarioOverrides,
  ScenarioType,
} from "@/types/calculator";

export interface ScenarioDefinition {
  id: string;
  type: ScenarioType;
  label: string;
  overrides: ScenarioOverrides;
}

function cloneInputWithOverrides(
  baseline: CalculatorInput,
  overrides: ScenarioOverrides
): CalculatorInput {
  const modifiedAssumptions: ConversionAssumptions = {
    contactToBookingRate:
      overrides.assumptions?.contactToBookingRate ?? baseline.assumptions.contactToBookingRate,
    meetingAttendanceRate:
      overrides.assumptions?.meetingAttendanceRate ?? baseline.assumptions.meetingAttendanceRate,
    qualificationRate:
      overrides.assumptions?.qualificationRate ?? baseline.assumptions.qualificationRate,
    opportunityWinRate:
      overrides.assumptions?.opportunityWinRate ?? baseline.assumptions.opportunityWinRate,
  };

  return {
    ...baseline,
    averageDealValue: overrides.averageDealValue ?? baseline.averageDealValue,
    assumptions: modifiedAssumptions,
    currentActivity: baseline.currentActivity ? { ...baseline.currentActivity } : undefined,
    extendedActivity: baseline.extendedActivity ? { ...baseline.extendedActivity } : undefined,
    economics:
      overrides.acquisitionBudget !== undefined
        ? {
            ...(baseline.economics ?? {}),
            acquisitionSpend: overrides.acquisitionBudget,
          }
        : baseline.economics
          ? { ...baseline.economics }
          : undefined,
    businessContext: baseline.businessContext
      ? {
          ...baseline.businessContext,
          targetAssumptions: baseline.businessContext.targetAssumptions
            ? { ...baseline.businessContext.targetAssumptions }
            : undefined,
        }
      : undefined,
  };
}

function computeDelta(
  baselineResult: CalculatorResult,
  modifiedResult: CalculatorResult
): ScenarioDelta {
  const baseFunnel = baselineResult.requiredFunnel;
  const modFunnel = modifiedResult.requiredFunnel;

  const bookedMeetingsReductionPct =
    baseFunnel.bookedMeetings > 0
      ? Math.round(
          ((baseFunnel.bookedMeetings - modFunnel.bookedMeetings) / baseFunnel.bookedMeetings) *
            10000
        ) / 100
      : null;

  return {
    dealsDelta: modFunnel.wonDeals - baseFunnel.wonDeals,
    qualifiedOpportunitiesDelta:
      modFunnel.qualifiedOpportunities - baseFunnel.qualifiedOpportunities,
    attendedMeetingsDelta: modFunnel.attendedMeetings - baseFunnel.attendedMeetings,
    bookedMeetingsDelta: modFunnel.bookedMeetings - baseFunnel.bookedMeetings,
    prospectsDelta: modFunnel.prospects - baseFunnel.prospects,
    bookedMeetingsReductionPct,
    pipelineValueDelta:
      modifiedResult.nominalQualifiedPipelineValue - baselineResult.nominalQualifiedPipelineValue,
    revenueGapDelta: modifiedResult.revenueGap - baselineResult.revenueGap,
  };
}

function computeForwardModeledOutcomes(
  modifiedInput: CalculatorInput,
  overrides: ScenarioOverrides
): ForwardModeledOutcomes | undefined {
  const hasProspectCap =
    overrides.prospectsCapacity !== undefined &&
    Number.isFinite(overrides.prospectsCapacity) &&
    overrides.prospectsCapacity >= 0;
  const hasMeetingCap =
    overrides.meetingCapacity !== undefined &&
    Number.isFinite(overrides.meetingCapacity) &&
    overrides.meetingCapacity >= 0;

  if (!hasProspectCap && !hasMeetingCap) {
    return undefined;
  }

  const bookingRate = percentageToDecimal(modifiedInput.assumptions.contactToBookingRate);
  const attendanceRate = percentageToDecimal(modifiedInput.assumptions.meetingAttendanceRate);
  const qualificationRate = percentageToDecimal(modifiedInput.assumptions.qualificationRate);
  const winRate = percentageToDecimal(modifiedInput.assumptions.opportunityWinRate);

  const expectedBookedMeetings = hasProspectCap
    ? Math.floor((overrides.prospectsCapacity as number) * bookingRate)
    : Math.floor(overrides.meetingCapacity as number);

  const expectedAttendedMeetings = Math.floor(expectedBookedMeetings * attendanceRate);
  const expectedQualifiedOpportunities = Math.floor(expectedAttendedMeetings * qualificationRate);
  const expectedDeals = Math.floor(expectedQualifiedOpportunities * winRate);
  const expectedRevenue = expectedDeals * modifiedInput.averageDealValue;

  return {
    expectedBookedMeetings,
    expectedAttendedMeetings,
    expectedQualifiedOpportunities,
    expectedDeals,
    expectedRevenue,
    disclaimer:
      "Forward-modeled outcomes are mathematical estimates derived by applying your conversion assumptions to the modeled outreach or meeting volume; they are not guaranteed pipeline or revenue results.",
  };
}

/**
 * Simulates a single scenario against an immutable baseline CalculatorInput.
 */
export function simulateScenario(
  baseline: CalculatorInput,
  params: ScenarioDefinition
): ScenarioComparisonResult {
  const modifiedInput = cloneInputWithOverrides(baseline, params.overrides);

  const baselineResults = calculateBothModes(baseline);
  const modifiedResults = calculateBothModes(modifiedInput);

  const activeBaseline =
    baseline.mode === "gap" ? baselineResults.incrementalGap : baselineResults.totalTarget;
  const activeModified =
    baseline.mode === "gap" ? modifiedResults.incrementalGap : modifiedResults.totalTarget;

  const warnings: string[] = [];
  if (modifiedResults.totalTarget.status !== "VALID") {
    warnings.push(
      modifiedResults.totalTarget.statusReason ??
        "Total target calculation is not valid under these scenario assumptions."
    );
  }
  if (modifiedResults.incrementalGap.status !== "VALID") {
    warnings.push(
      modifiedResults.incrementalGap.statusReason ??
        "Incremental gap calculation is not valid under these scenario assumptions."
    );
  }

  const forwardModeledOutcomes = computeForwardModeledOutcomes(modifiedInput, params.overrides);

  if (params.type === "INCREASED_OUTREACH" && !forwardModeledOutcomes) {
    warnings.push(
      "No prospectsCapacity or meetingCapacity override was supplied for outreach forward modeling."
    );
  }

  if (
    params.type === "IMPROVED_CONVERSION" ||
    (params.type === "CUSTOM" && params.overrides.assumptions !== undefined)
  ) {
    warnings.push(
      "Improved conversion rates are modeled planning assumptions, not guaranteed operational outcomes."
    );
  }

  if (
    params.type === "IMPROVED_DEAL_VALUE" &&
    params.overrides.averageDealValue !== undefined &&
    ceilActivity(params.overrides.averageDealValue) <= 0
  ) {
    warnings.push("Average deal value must be positive for valid modeling.");
  }

  return {
    id: params.id,
    type: params.type,
    label: params.label,
    originalAssumptions: { ...baseline.assumptions },
    modifiedAssumptions: { ...modifiedInput.assumptions },
    totalTargetResult: modifiedResults.totalTarget,
    incrementalGapResult: modifiedResults.incrementalGap,
    forwardModeledOutcomes,
    deltaFromBaseline:
      params.type === "BASELINE" ? null : computeDelta(activeBaseline, activeModified),
    warnings,
  };
}

/**
 * Simulates multiple scenarios against an immutable baseline CalculatorInput.
 */
export function simulateScenarios(
  baseline: CalculatorInput,
  scenarios: ScenarioDefinition[]
): ScenarioComparisonResult[] {
  return scenarios.map((scenario) => simulateScenario(baseline, scenario));
}

/**
 * Returns a clean baseline ScenarioComparisonResult without mutating baseline.
 */
export function resetScenario(baseline: CalculatorInput): ScenarioComparisonResult {
  return simulateScenario(baseline, {
    id: "baseline",
    type: "BASELINE",
    label: "Baseline",
    overrides: {},
  });
}
