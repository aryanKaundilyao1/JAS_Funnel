import type { CalculationMode, FullCalculatorAnalysis, FunnelStageKey } from "@/types/calculator";
import type { PictorialSeries, PictorialVisualizationDataset } from "@/types/visualization";

const STAGE_ICONS: Record<FunnelStageKey, PictorialSeries["iconName"]> = {
  prospects: "users",
  bookedMeetings: "calendar",
  attendedMeetings: "briefcase",
  qualifiedOpportunities: "target",
  wonDeals: "building",
};

function createPictorialSeries(
  id: FunnelStageKey,
  label: string,
  exactValue: number,
  maxUnits: number
): PictorialSeries {
  const iconName = STAGE_ICONS[id];
  if (exactValue <= 0) {
    return {
      id,
      label,
      iconName,
      exactValue: 0,
      unitValue: 1,
      totalUnits: 0,
      filledUnits: 0,
      partialFraction: 0,
      scaleDisclosure: `0 ${label.toLowerCase()} (1 icon = 1 unit).`,
    };
  }

  const unitValue = Math.max(1, Math.ceil(exactValue / maxUnits));
  const exactUnits = exactValue / unitValue;
  const filledUnits = Math.floor(exactUnits);
  const rawFraction = Number((exactUnits - filledUnits).toFixed(4));
  const partialFraction = rawFraction > 0.0001 ? rawFraction : 0;
  const totalUnits = Math.min(maxUnits, filledUnits + (partialFraction > 0 ? 1 : 0));

  return {
    id,
    label,
    iconName,
    exactValue,
    unitValue,
    totalUnits,
    filledUnits,
    partialFraction,
    scaleDisclosure: `Each icon represents ${unitValue.toLocaleString("en-US")} ${label.toLowerCase()} (total ${exactValue.toLocaleString("en-US")}).`,
  };
}

export function buildPictorialVisualizationData(
  analysis: FullCalculatorAnalysis,
  mode: CalculationMode,
  maxUnits: number = 20
): PictorialVisualizationDataset {
  const boundedMaxUnits = Math.max(1, Math.min(50, Math.floor(maxUnits)));
  const result = mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
  const isValid = result.status === "VALID";

  const series: PictorialSeries[] = isValid
    ? result.stages.map((stage) =>
        createPictorialSeries(stage.key, stage.label, stage.required, boundedMaxUnits)
      )
    : [];

  return {
    kind: "pictorial",
    mode,
    currency: result.currency,
    status: isValid ? "AVAILABLE" : "UNAVAILABLE",
    reason: result.statusReason,
    maxIconsPerRow: boundedMaxUnits,
    series,
  };
}
