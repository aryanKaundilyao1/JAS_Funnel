import type {
  AvailabilityStatus,
  CalculationMode,
  FullCalculatorAnalysis,
  StageComparison,
} from "@/types/calculator";
import type { FunnelChartStageDatum, FunnelVisualizationDataset } from "@/types/visualization";

const ILLUSTRATIVE_STAGE_WIDTHS = [100, 82, 66, 52, 40] as const;

const WIDTH_SCALING_NOTE =
  "Illustrative funnel widths use a fixed visual taper (100% to 40%) for readability; proportional widths reflect each stage's exact share of top-of-funnel prospects.";

function resolveStageComparison(
  comparisons: StageComparison[],
  stageId: FunnelChartStageDatum["stageId"],
  required: number
): { current: number | null; shortfall: number | null; status: AvailabilityStatus } {
  const comp = comparisons.find((item) => item.stage === stageId);
  if (!comp || comp.status !== "AVAILABLE" || comp.current === null) {
    return {
      current: null,
      shortfall: null,
      status: comp?.status ?? "UNAVAILABLE",
    };
  }
  return {
    current: comp.current,
    shortfall: Math.max(0, required - comp.current),
    status: "AVAILABLE",
  };
}

export function buildFunnelVisualizationData(
  analysis: FullCalculatorAnalysis,
  mode: CalculationMode
): FunnelVisualizationDataset {
  const result = mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
  const isValid = result.status === "VALID";
  const topRequired = result.requiredFunnel.prospects;

  const stages: FunnelChartStageDatum[] = result.stages.map((stage, index) => {
    const comp = resolveStageComparison(analysis.comparison, stage.key, stage.required);
    const proportionalWidthPct =
      topRequired > 0 ? Number(((stage.required / topRequired) * 100).toFixed(2)) : 0;
    const illustrativeWidthPct: number = ILLUSTRATIVE_STAGE_WIDTHS[index] ?? 40;

    const modeLabel = mode === "total" ? "total target" : "incremental revenue gap";
    const explanation = isValid
      ? `${stage.required.toLocaleString("en-US")} ${stage.label.toLowerCase()} required for ${modeLabel}.`
      : (result.statusReason ?? "Stage requirement unavailable.");

    return {
      stageId: stage.key,
      label: stage.label,
      required: stage.required,
      current: comp.current,
      shortfall: comp.shortfall,
      conversionRateToNextPct: stage.conversionRateToNext ?? null,
      explanation,
      status: isValid ? comp.status : "UNAVAILABLE",
      illustrativeWidthPct,
      proportionalWidthPct,
    };
  });

  return {
    kind: "funnel",
    mode,
    currency: result.currency,
    planningPeriod: result.planningPeriod,
    status: isValid ? "AVAILABLE" : "UNAVAILABLE",
    reason: result.statusReason,
    widthScalingNote: WIDTH_SCALING_NOTE,
    stages,
  };
}
