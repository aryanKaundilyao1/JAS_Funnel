import type {
  CalculationMode,
  CalculatorInput,
  ScenarioComparisonResult,
} from "@/types/calculator";
import type {
  RadarAxisDatum,
  RadarVisualizationDataset,
  ScenarioChartDatum,
  ScenarioVisualizationDataset,
} from "@/types/visualization";

const SCENARIO_DISCLAIMER =
  "Scenario outputs are modeled planning estimates holding all unmodified assumptions constant. Improved conversion projections do not guarantee actual pipeline or revenue outcomes.";

const RADAR_METHODOLOGY_NOTE =
  "Axes display conditional stage-to-stage conversion rates (not cumulative end-to-end conversion rates). No external or industry benchmarks are invented.";

export function buildScenarioVisualizationData(
  scenarios: ScenarioComparisonResult[],
  mode: CalculationMode
): ScenarioVisualizationDataset {
  const firstScenario = scenarios[0];
  if (!firstScenario) {
    return {
      kind: "scenario_comparison",
      mode,
      currency: "USD",
      status: "UNAVAILABLE",
      reason: "No scenario comparison results provided.",
      activitySeries: [],
      estimateDisclaimer: SCENARIO_DISCLAIMER,
    };
  }

  const firstResult =
    mode === "gap" ? firstScenario.incrementalGapResult : firstScenario.totalTargetResult;

  const activitySeries: ScenarioChartDatum[] = scenarios.map((scenario) => {
    const res = mode === "gap" ? scenario.incrementalGapResult : scenario.totalTargetResult;
    return {
      scenarioId: scenario.id,
      label: scenario.label,
      scenarioType: scenario.type,
      prospects: res.requiredFunnel.prospects,
      bookedMeetings: res.requiredFunnel.bookedMeetings,
      attendedMeetings: res.requiredFunnel.attendedMeetings,
      qualifiedOpportunities: res.requiredFunnel.qualifiedOpportunities,
      deals: res.requiredFunnel.wonDeals,
      nominalPipelineValue: res.nominalQualifiedPipelineValue,
      bookedMeetingsDelta: scenario.deltaFromBaseline?.bookedMeetingsDelta ?? null,
      bookedMeetingsReductionPct: scenario.deltaFromBaseline?.bookedMeetingsReductionPct ?? null,
    };
  });

  const hasAnyValid = scenarios.some((scenario) => {
    const res = mode === "gap" ? scenario.incrementalGapResult : scenario.totalTargetResult;
    return res.status === "VALID";
  });

  return {
    kind: "scenario_comparison",
    mode,
    currency: firstResult.currency,
    status: hasAnyValid ? "AVAILABLE" : "UNAVAILABLE",
    reason: hasAnyValid
      ? undefined
      : "None of the supplied scenarios produced a valid funnel calculation.",
    activitySeries,
    estimateDisclaimer: SCENARIO_DISCLAIMER,
  };
}

export function buildRadarVisualizationData(
  input: CalculatorInput,
  comparisonScenario?: ScenarioComparisonResult
): RadarVisualizationDataset {
  const axisDefinitions: Array<{
    axisKey: RadarAxisDatum["axisKey"];
    label: string;
  }> = [
    { axisKey: "contactToBookingRate", label: "Contact to Booking (%)" },
    { axisKey: "meetingAttendanceRate", label: "Meeting Attendance (%)" },
    { axisKey: "qualificationRate", label: "Qualification (%)" },
    { axisKey: "opportunityWinRate", label: "Opportunity Win (%)" },
  ];

  const axes: RadarAxisDatum[] = axisDefinitions.map(({ axisKey, label }) => ({
    axisKey,
    label,
    baselinePct: input.assumptions[axisKey],
    comparisonPct: comparisonScenario ? comparisonScenario.modifiedAssumptions[axisKey] : null,
  }));

  return {
    kind: "radar",
    comparisonLabel: comparisonScenario?.label ?? null,
    axes,
    methodologyNote: RADAR_METHODOLOGY_NOTE,
  };
}
