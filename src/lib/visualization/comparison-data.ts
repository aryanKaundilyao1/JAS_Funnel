import type {
  AvailabilityStatus,
  CalculationMode,
  FullCalculatorAnalysis,
} from "@/types/calculator";
import type {
  ChartOrientation,
  ComparisonBarDatum,
  ComparisonVisualizationDataset,
} from "@/types/visualization";

export function buildComparisonVisualizationData(
  analysis: FullCalculatorAnalysis,
  mode: CalculationMode,
  orientation: ChartOrientation = "vertical"
): ComparisonVisualizationDataset {
  const result = mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
  const hasCompatibleCurrentData = analysis.comparison.some(
    (item) => item.status === "AVAILABLE" && item.current !== null
  );
  const hasIncompatible = analysis.comparison.some((item) => item.status === "INCOMPATIBLE");

  const items: ComparisonBarDatum[] = result.stages.map((stage) => {
    const comp = analysis.comparison.find((c) => c.stage === stage.key);
    if (comp && comp.status === "AVAILABLE" && comp.current !== null) {
      const additionalNeeded = Math.max(0, stage.required - comp.current);
      const achievementPercentage =
        stage.required > 0 ? Number(((comp.current / stage.required) * 100).toFixed(2)) : null;
      return {
        stageId: stage.key,
        label: stage.label,
        required: stage.required,
        current: comp.current,
        additionalNeeded,
        achievementPercentage,
        status: "AVAILABLE",
        warning: comp.warning,
      };
    }

    return {
      stageId: stage.key,
      label: stage.label,
      required: stage.required,
      current: null,
      additionalNeeded: null,
      achievementPercentage: null,
      status: comp?.status ?? "UNAVAILABLE",
      warning:
        comp?.warning ?? "Current activity data is unavailable and is not substituted with zero.",
    };
  });

  const status: AvailabilityStatus = hasCompatibleCurrentData
    ? "AVAILABLE"
    : hasIncompatible
      ? "INCOMPATIBLE"
      : "UNAVAILABLE";

  const reason = hasCompatibleCurrentData
    ? undefined
    : hasIncompatible
      ? "Current activity comparison is unconfirmed; confirm comparable period counts before comparing against required targets."
      : "Current activity counts are not provided; missing values are preserved as unavailable rather than zero.";

  return {
    kind: "comparison",
    mode,
    planningPeriod: result.planningPeriod,
    orientation,
    hasCompatibleCurrentData,
    status,
    reason,
    items,
  };
}
