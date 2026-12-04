import type { FullCalculatorAnalysis, ScenarioComparisonResult } from "@/types/calculator";
import type { VisualizationCompatibility, VisualizationDefinition } from "@/types/visualization";
import { getVisualizationById, VISUALIZATION_REGISTRY } from "./registry";

const FALLBACK_FUNNEL_ID = "required-funnel-stage";
const FALLBACK_REVENUE_ID = "revenue-progress-donut";

function getPrimaryResult(analysis: FullCalculatorAnalysis) {
  return analysis.totalTarget.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
}

export function checkVisualizationCompatibility(
  visualizationId: string,
  analysis: FullCalculatorAnalysis,
  scenarios?: ScenarioComparisonResult[]
): VisualizationCompatibility {
  const definition = getVisualizationById(visualizationId);
  if (!definition) {
    return {
      visualizationId,
      compatible: false,
      status: "UNAVAILABLE",
      reason: `Unknown visualization id "${visualizationId}".`,
      fallbackVisualizationId: FALLBACK_REVENUE_ID,
    };
  }

  const primaryResult = getPrimaryResult(analysis);

  switch (definition.chartType) {
    case "funnel":
    case "pictorial": {
      if (primaryResult.status === "VALID" || analysis.revenueSummary.targetRevenue === 0) {
        return {
          visualizationId,
          compatible: true,
          status: "AVAILABLE",
        };
      }
      return {
        visualizationId,
        compatible: false,
        status: "UNAVAILABLE",
        reason:
          primaryResult.statusReason ??
          "Required funnel cannot be calculated with current deal value or conversion rates.",
        fallbackVisualizationId: FALLBACK_REVENUE_ID,
      };
    }

    case "grouped_bar":
    case "horizontal_bar": {
      const hasCompatible = analysis.comparison.some(
        (stage) => stage.status === "AVAILABLE" && stage.current !== null
      );
      if (hasCompatible) {
        return {
          visualizationId,
          compatible: true,
          status: "AVAILABLE",
        };
      }
      const hasIncompatible = analysis.comparison.some((stage) => stage.status === "INCOMPATIBLE");
      return {
        visualizationId,
        compatible: false,
        status: hasIncompatible ? "INCOMPATIBLE" : "UNAVAILABLE",
        reason: hasIncompatible
          ? "Current activity counts are unconfirmed for period comparison."
          : "Current activity counts are unavailable for comparison.",
        fallbackVisualizationId:
          primaryResult.status === "VALID" ? FALLBACK_FUNNEL_ID : FALLBACK_REVENUE_ID,
      };
    }

    case "scenario_bar": {
      if (scenarios && scenarios.length > 0) {
        return {
          visualizationId,
          compatible: true,
          status: "AVAILABLE",
        };
      }
      return {
        visualizationId,
        compatible: false,
        status: "UNAVAILABLE",
        reason: "No scenario comparison data is available.",
        fallbackVisualizationId:
          primaryResult.status === "VALID" ? FALLBACK_FUNNEL_ID : FALLBACK_REVENUE_ID,
      };
    }

    case "sensitivity_line": {
      if (primaryResult.status === "VALID" || analysis.revenueSummary.targetRevenue === 0) {
        return {
          visualizationId,
          compatible: true,
          status: "AVAILABLE",
        };
      }
      return {
        visualizationId,
        compatible: false,
        status: "UNAVAILABLE",
        reason:
          primaryResult.statusReason ??
          "Sensitivity analysis requires a valid baseline calculation or zero target revenue.",
        fallbackVisualizationId: FALLBACK_REVENUE_ID,
      };
    }

    case "donut":
    case "revenue_waterfall":
    case "conversion_radar": {
      return {
        visualizationId,
        compatible: true,
        status: "AVAILABLE",
      };
    }
  }
}

export function getCompatibleVisualizations(
  analysis: FullCalculatorAnalysis,
  scenarios?: ScenarioComparisonResult[]
): VisualizationDefinition[] {
  return VISUALIZATION_REGISTRY.filter(
    (definition) => checkVisualizationCompatibility(definition.id, analysis, scenarios).compatible
  );
}

export function resolveCompatibleVisualizationId(
  preferredId: string,
  analysis: FullCalculatorAnalysis,
  scenarios?: ScenarioComparisonResult[]
): string {
  const check = checkVisualizationCompatibility(preferredId, analysis, scenarios);
  if (check.compatible) {
    return preferredId;
  }
  if (check.fallbackVisualizationId) {
    const fallbackCheck = checkVisualizationCompatibility(
      check.fallbackVisualizationId,
      analysis,
      scenarios
    );
    if (fallbackCheck.compatible) {
      return check.fallbackVisualizationId;
    }
  }
  const compatible = getCompatibleVisualizations(analysis, scenarios);
  return compatible[0]?.id ?? FALLBACK_REVENUE_ID;
}
