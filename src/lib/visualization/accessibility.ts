import {
  PLANNING_DISCLAIMER,
  formatCurrency,
  formatInteger,
  formatPercentage,
} from "@/lib/calculator";
import type { CalculationMode } from "@/types/calculator";
import type {
  AccessibleChartSummary,
  ComparisonVisualizationDataset,
  FunnelVisualizationDataset,
  PictorialVisualizationDataset,
  RadarVisualizationDataset,
  RevenueProgressDataset,
  ScenarioVisualizationDataset,
  SensitivityVariable,
  SensitivityVisualizationDataset,
  WaterfallVisualizationDataset,
} from "@/types/visualization";

export type AnyVisualizationDataset =
  | FunnelVisualizationDataset
  | ComparisonVisualizationDataset
  | RevenueProgressDataset
  | PictorialVisualizationDataset
  | ScenarioVisualizationDataset
  | SensitivityVisualizationDataset
  | RadarVisualizationDataset
  | WaterfallVisualizationDataset;

function formatModeLabel(mode: CalculationMode): string {
  return mode === "gap" ? "Incremental Gap" : "Total Target";
}

function formatSensitivityVariable(variable: SensitivityVariable): string {
  switch (variable) {
    case "contactToBookingRate":
      return "Contact-to-Booking Rate";
    case "meetingAttendanceRate":
      return "Meeting Attendance Rate";
    case "qualificationRate":
      return "Qualification Rate";
    case "opportunityWinRate":
      return "Opportunity Win Rate";
    case "averageDealValue":
      return "Average Deal Value";
  }
}

function buildFunnelSummary(dataset: FunnelVisualizationDataset): AccessibleChartSummary {
  const modeLabel = formatModeLabel(dataset.mode);
  const title = `Required Sales Funnel (${modeLabel})`;
  const firstStage = dataset.stages[0];
  const lastStage = dataset.stages[dataset.stages.length - 1];

  const summaryText =
    dataset.status !== "AVAILABLE"
      ? (dataset.reason ?? "Funnel visualization is currently unavailable.")
      : firstStage && lastStage
        ? `Requires ${formatInteger(firstStage.required)} ${firstStage.label.toLowerCase()} to achieve ${formatInteger(lastStage.required)} ${lastStage.label.toLowerCase()} (${modeLabel.toLowerCase()}, ${dataset.planningPeriod}).`
        : `Required sales funnel across ${dataset.stages.length} stages (${modeLabel.toLowerCase()}).`;

  return {
    title,
    ariaLabel: `${title} chart across ${dataset.stages.length} stages (${dataset.planningPeriod} planning period, ${dataset.currency}).`,
    summaryText,
    headers: ["Stage", "Required", "Current", "Shortfall", "Conversion to Next", "Status"],
    rows: dataset.stages.map((stage) => [
      stage.label,
      stage.required,
      stage.current ?? "—",
      stage.shortfall ?? "—",
      stage.conversionRateToNextPct !== null
        ? formatPercentage(stage.conversionRateToNextPct)
        : "—",
      stage.status,
    ]),
    notes: [
      dataset.widthScalingNote,
      ...(dataset.reason ? [dataset.reason] : []),
      PLANNING_DISCLAIMER,
    ],
  };
}

function buildComparisonSummary(dataset: ComparisonVisualizationDataset): AccessibleChartSummary {
  const modeLabel = formatModeLabel(dataset.mode);
  const title = `Current vs Required Funnel (${modeLabel})`;
  const availableItems = dataset.items.filter((item) => item.status === "AVAILABLE");
  const shortfallCount = availableItems.filter(
    (item) => item.additionalNeeded !== null && item.additionalNeeded > 0
  ).length;

  const summaryText =
    dataset.status !== "AVAILABLE" || !dataset.hasCompatibleCurrentData
      ? (dataset.reason ??
        "Current vs required comparison is unavailable until compatible current activity counts are provided.")
      : `${availableItems.length} of ${dataset.items.length} stages compared; ${shortfallCount} stage${shortfallCount === 1 ? "" : "s"} currently below required volume.`;

  const warnings = dataset.items
    .filter((item) => Boolean(item.warning))
    .map((item) => `${item.label}: ${item.warning}`);

  return {
    title,
    ariaLabel: `${title} ${dataset.orientation} bar chart across ${dataset.items.length} stages.`,
    summaryText,
    headers: ["Stage", "Current", "Required", "Additional Needed", "Achievement %", "Status"],
    rows: dataset.items.map((item) => [
      item.label,
      item.current ?? "—",
      item.required,
      item.additionalNeeded ?? "—",
      item.achievementPercentage !== null ? formatPercentage(item.achievementPercentage) : "—",
      item.status,
    ]),
    notes: [...(dataset.reason ? [dataset.reason] : []), ...warnings, PLANNING_DISCLAIMER],
  };
}

function buildRevenueProgressSummary(dataset: RevenueProgressDataset): AccessibleChartSummary {
  const title = `Revenue Target Progress (${dataset.currency})`;
  const gapOrSurplusText =
    dataset.revenueSurplus > 0
      ? `surplus of ${formatCurrency(dataset.revenueSurplus, dataset.currency)}`
      : `gap of ${formatCurrency(dataset.revenueGap, dataset.currency)}`;

  const summaryText =
    dataset.status !== "AVAILABLE"
      ? (dataset.reason ?? "Revenue progress visualization is currently unavailable.")
      : `Target revenue ${formatCurrency(dataset.targetRevenue, dataset.currency)}, current expected revenue ${formatCurrency(dataset.expectedRevenue, dataset.currency)}, ${gapOrSurplusText}, attainment ${formatPercentage(dataset.actualAttainmentPct)}.`;

  return {
    title,
    ariaLabel: `${title} circular progress chart.`,
    summaryText,
    headers: ["Segment", "Amount", "Share %"],
    rows: dataset.segments.map((segment) => [
      segment.label,
      formatCurrency(segment.value, dataset.currency),
      formatPercentage(segment.percentage),
    ]),
    notes: [
      "Visual ring completion is capped at 100% when target revenue is exceeded; actual attainment percentage is reported separately.",
      ...(dataset.reason ? [dataset.reason] : []),
      PLANNING_DISCLAIMER,
    ],
  };
}

function buildPictorialSummary(dataset: PictorialVisualizationDataset): AccessibleChartSummary {
  const modeLabel = formatModeLabel(dataset.mode);
  const title = `Required Activity Scale (${modeLabel})`;

  const summaryText =
    dataset.status !== "AVAILABLE"
      ? (dataset.reason ?? "Pictorial activity scale is currently unavailable.")
      : dataset.series.length > 0
        ? dataset.series.map((s) => `${s.label}: ${formatInteger(s.exactValue)}`).join("; ") + "."
        : "No activity series available.";

  return {
    title,
    ariaLabel: `${title} pictorial unit chart across ${dataset.series.length} activity series.`,
    summaryText,
    headers: [
      "Metric",
      "Exact Value",
      "Unit Value",
      "Filled Units",
      "Total Units",
      "Scale Disclosure",
    ],
    rows: dataset.series.map((series) => [
      series.label,
      series.exactValue,
      series.unitValue,
      series.filledUnits,
      series.totalUnits,
      series.scaleDisclosure,
    ]),
    notes: [
      `Maximum ${dataset.maxIconsPerRow} icons per row.`,
      ...(dataset.reason ? [dataset.reason] : []),
      PLANNING_DISCLAIMER,
    ],
  };
}

function buildScenarioSummary(dataset: ScenarioVisualizationDataset): AccessibleChartSummary {
  const modeLabel = formatModeLabel(dataset.mode);
  const title = `Scenario Comparison (${modeLabel})`;

  const summaryText =
    dataset.status !== "AVAILABLE" || dataset.activitySeries.length === 0
      ? (dataset.reason ?? "Scenario comparison is currently unavailable.")
      : `Comparing ${dataset.activitySeries.length} scenario${dataset.activitySeries.length === 1 ? "" : "s"} (${dataset.activitySeries.map((s) => s.label).join(", ")}).`;

  return {
    title,
    ariaLabel: `${title} chart comparing ${dataset.activitySeries.length} scenarios.`,
    summaryText,
    headers: [
      "Scenario",
      "Type",
      "Prospects",
      "Booked Meetings",
      "Attended Meetings",
      "Qualified Opportunities",
      "Deals",
      "Nominal Pipeline",
      "Booked Meetings Delta",
      "Booked Meetings Reduction %",
    ],
    rows: dataset.activitySeries.map((datum) => [
      datum.label,
      datum.scenarioType,
      datum.prospects,
      datum.bookedMeetings,
      datum.attendedMeetings,
      datum.qualifiedOpportunities,
      datum.deals,
      formatCurrency(datum.nominalPipelineValue, dataset.currency),
      datum.bookedMeetingsDelta ?? "—",
      datum.bookedMeetingsReductionPct !== null
        ? formatPercentage(datum.bookedMeetingsReductionPct)
        : "—",
    ]),
    notes: [
      dataset.estimateDisclaimer,
      ...(dataset.reason ? [dataset.reason] : []),
      PLANNING_DISCLAIMER,
    ],
  };
}

function buildSensitivitySummary(dataset: SensitivityVisualizationDataset): AccessibleChartSummary {
  const modeLabel = formatModeLabel(dataset.mode);
  const variableLabel = formatSensitivityVariable(dataset.independentVariable);
  const title = `Conversion Sensitivity: ${variableLabel} (${modeLabel})`;

  const firstPoint = dataset.points[0];
  const lastPoint = dataset.points[dataset.points.length - 1];
  const summaryText =
    firstPoint && lastPoint
      ? `Models required funnel volume across ${dataset.points.length} ${variableLabel.toLowerCase()} points from ${firstPoint.label} to ${lastPoint.label}.`
      : "No sensitivity data points available.";

  return {
    title,
    ariaLabel: `${title} line chart with ${dataset.points.length} data points.`,
    summaryText,
    headers: [
      "Input Value",
      "Required Prospects",
      "Required Booked Meetings",
      "Required Qualified Opportunities",
      "Required Deals",
      "Nominal Pipeline",
      "Status",
    ],
    rows: dataset.points.map((point) => [
      point.label,
      point.requiredProspects ?? "—",
      point.requiredBookedMeetings ?? "—",
      point.requiredQualifiedOpportunities ?? "—",
      point.requiredDeals ?? "—",
      point.nominalPipelineValue !== null
        ? formatCurrency(point.nominalPipelineValue, dataset.currency)
        : "—",
      point.status,
    ]),
    notes: [dataset.disclaimer, PLANNING_DISCLAIMER],
  };
}

function buildRadarSummary(dataset: RadarVisualizationDataset): AccessibleChartSummary {
  const title = dataset.comparisonLabel
    ? `Conversion Profile: Baseline vs ${dataset.comparisonLabel}`
    : "Conversion Profile (Baseline)";

  const summaryText =
    dataset.axes.length === 0
      ? "No conversion axes available."
      : dataset.axes
          .map((axis) =>
            dataset.comparisonLabel && axis.comparisonPct !== null
              ? `${axis.label}: ${formatPercentage(axis.baselinePct)} baseline vs ${formatPercentage(axis.comparisonPct)} ${dataset.comparisonLabel}`
              : `${axis.label}: ${formatPercentage(axis.baselinePct)}`
          )
          .join("; ") + ".";

  const headers = dataset.comparisonLabel
    ? ["Stage Conversion", "Baseline %", `${dataset.comparisonLabel} %`]
    : ["Stage Conversion", "Baseline %"];

  const rows = dataset.axes.map((axis) =>
    dataset.comparisonLabel
      ? [
          axis.label,
          formatPercentage(axis.baselinePct),
          axis.comparisonPct !== null ? formatPercentage(axis.comparisonPct) : "—",
        ]
      : [axis.label, formatPercentage(axis.baselinePct)]
  );

  return {
    title,
    ariaLabel: `${title} radar chart across ${dataset.axes.length} conversion stages.`,
    summaryText,
    headers,
    rows,
    notes: [dataset.methodologyNote, PLANNING_DISCLAIMER],
  };
}

function buildWaterfallSummary(dataset: WaterfallVisualizationDataset): AccessibleChartSummary {
  const title = `Revenue Bridge & Gap Waterfall (${dataset.currency})`;
  const firstStep = dataset.steps[0];
  const lastStep = dataset.steps[dataset.steps.length - 1];

  const summaryText =
    dataset.status !== "AVAILABLE"
      ? (dataset.reason ?? "Revenue waterfall visualization is currently unavailable.")
      : firstStep && lastStep
        ? `Bridges ${firstStep.label} (${formatCurrency(firstStep.value, dataset.currency)}) to ${lastStep.label} (${formatCurrency(lastStep.runningTotal, dataset.currency)}) across ${dataset.steps.length} steps.`
        : `Revenue waterfall across ${dataset.steps.length} steps.`;

  return {
    title,
    ariaLabel: `${title} waterfall chart with ${dataset.steps.length} steps.`,
    summaryText,
    headers: ["Step", "Type", "Amount", "Running Total", "Modeled Estimate"],
    rows: dataset.steps.map((step) => [
      step.label,
      step.stepType,
      formatCurrency(step.value, dataset.currency),
      formatCurrency(step.runningTotal, dataset.currency),
      step.isModeledEstimate ? "Yes" : "No",
    ]),
    notes: [dataset.disclaimer, ...(dataset.reason ? [dataset.reason] : []), PLANNING_DISCLAIMER],
  };
}

/**
 * Generates an accessible, screen-reader-friendly summary, tabular fallback,
 * and methodology notes for any JAS Funnel visualization dataset.
 */
export function buildAccessibleChartSummary(
  dataset: AnyVisualizationDataset
): AccessibleChartSummary {
  switch (dataset.kind) {
    case "funnel":
      return buildFunnelSummary(dataset);
    case "comparison":
      return buildComparisonSummary(dataset);
    case "revenue_progress":
      return buildRevenueProgressSummary(dataset);
    case "pictorial":
      return buildPictorialSummary(dataset);
    case "scenario_comparison":
      return buildScenarioSummary(dataset);
    case "sensitivity":
      return buildSensitivitySummary(dataset);
    case "radar":
      return buildRadarSummary(dataset);
    case "waterfall":
      return buildWaterfallSummary(dataset);
  }
}
