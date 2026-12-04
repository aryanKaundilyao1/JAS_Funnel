import { describe, expect, it } from "vitest";
import { analyzeFunnel, resetScenario } from "@/lib/calculator";
import {
  checkVisualizationCompatibility,
  getCompatibleVisualizations,
  resolveCompatibleVisualizationId,
} from "@/lib/visualization/compatibility";
import {
  getAllVisualizations,
  getVisualizationById,
  getVisualizationsBySection,
  VISUALIZATION_REGISTRY,
} from "@/lib/visualization/registry";
import type { CalculatorInput } from "@/types/calculator";
import { ANALYSIS_SECTIONS, CHART_TYPES } from "@/types/visualization";

const BASE_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "total",
  targetRevenue: 100000,
  currentExpectedRevenue: 40000,
  averageDealValue: 10000,
  assumptions: {
    contactToBookingRate: 10,
    meetingAttendanceRate: 80,
    qualificationRate: 25,
    opportunityWinRate: 20,
  },
};

describe("Visualization Registry & Compatibility", () => {
  it("registers all 9 chart types and covers all 6 analysis sections", () => {
    const all = getAllVisualizations();
    expect(all).toHaveLength(VISUALIZATION_REGISTRY.length);

    const registeredChartTypes = new Set(all.map((v) => v.chartType));
    for (const chartType of CHART_TYPES) {
      expect(registeredChartTypes.has(chartType)).toBe(true);
    }

    for (const section of ANALYSIS_SECTIONS) {
      expect(getVisualizationsBySection(section).length).toBeGreaterThan(0);
    }

    expect(getVisualizationById("required-funnel-stage")?.chartType).toBe("funnel");
    expect(getVisualizationById("non-existent-id")).toBeUndefined();
  });

  it("marks CURRENT_VS_REQUIRED incompatible when unconfirmed and falls back to funnel", () => {
    const analysis = analyzeFunnel({
      ...BASE_INPUT,
      currentActivity: { prospects: 500 },
      businessContext: { currentComparisonConfirmed: false },
    });

    const compat = checkVisualizationCompatibility("current-vs-required-grouped", analysis);
    expect(compat.compatible).toBe(false);
    expect(compat.status).toBe("INCOMPATIBLE");
    expect(compat.fallbackVisualizationId).toBe("required-funnel-stage");

    expect(resolveCompatibleVisualizationId("current-vs-required-grouped", analysis)).toBe(
      "required-funnel-stage"
    );

    const confirmedAnalysis = analyzeFunnel({
      ...BASE_INPUT,
      currentActivity: { prospects: 500 },
      businessContext: { currentComparisonConfirmed: true },
    });
    expect(
      checkVisualizationCompatibility("current-vs-required-grouped", confirmedAnalysis).compatible
    ).toBe(true);
  });

  it("requires scenarios for SCENARIO_COMPARISON and falls back when absent", () => {
    const analysis = analyzeFunnel(BASE_INPUT);

    const withoutScenarios = checkVisualizationCompatibility("scenario-comparison-bar", analysis);
    expect(withoutScenarios.compatible).toBe(false);
    expect(withoutScenarios.status).toBe("UNAVAILABLE");
    expect(withoutScenarios.fallbackVisualizationId).toBe("required-funnel-stage");

    const scenarios = [resetScenario(BASE_INPUT)];
    const withScenarios = checkVisualizationCompatibility(
      "scenario-comparison-bar",
      analysis,
      scenarios
    );
    expect(withScenarios.compatible).toBe(true);
  });

  it("marks REQUIRED_FUNNEL and CONVERSION_SENSITIVITY unavailable on zero-rate / impossible states and keeps targetRevenue === 0 valid", () => {
    const impossibleAnalysis = analyzeFunnel({
      ...BASE_INPUT,
      assumptions: {
        ...BASE_INPUT.assumptions,
        qualificationRate: 0,
      },
    });

    const funnelCompat = checkVisualizationCompatibility(
      "required-funnel-stage",
      impossibleAnalysis
    );
    expect(funnelCompat.compatible).toBe(false);
    expect(funnelCompat.status).toBe("UNAVAILABLE");
    expect(funnelCompat.fallbackVisualizationId).toBe("revenue-progress-donut");

    const sensitivityCompat = checkVisualizationCompatibility(
      "conversion-sensitivity-line",
      impossibleAnalysis
    );
    expect(sensitivityCompat.compatible).toBe(false);
    expect(resolveCompatibleVisualizationId("required-funnel-stage", impossibleAnalysis)).toBe(
      "revenue-progress-donut"
    );

    const zeroTargetAnalysis = analyzeFunnel({
      ...BASE_INPUT,
      targetRevenue: 0,
      currentExpectedRevenue: 0,
    });
    expect(
      checkVisualizationCompatibility("required-funnel-stage", zeroTargetAnalysis).compatible
    ).toBe(true);
    expect(
      checkVisualizationCompatibility("conversion-sensitivity-line", zeroTargetAnalysis).compatible
    ).toBe(true);

    const compatibleList = getCompatibleVisualizations(impossibleAnalysis);
    expect(compatibleList.some((v) => v.id === "revenue-progress-donut")).toBe(true);
    expect(compatibleList.some((v) => v.id === "required-funnel-stage")).toBe(false);
  });
});
