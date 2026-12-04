import { describe, expect, it } from "vitest";
import {
  DEFAULT_VISUALIZATION_PREFERENCES,
  VISUALIZATION_STORAGE_KEY,
  resolveVisualizationCompatibility,
  visualizationPreferencesSchema,
} from "@/hooks/use-visualization";
import { analyzeFunnel, simulateScenario, TOOL_ID } from "@/lib/calculator";
import { analyticsEventSchema } from "@/lib/validation/analytics";
import type { CalculatorInput } from "@/types/calculator";

const BASE_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "gap",
  targetRevenue: 200_000,
  currentExpectedRevenue: 80_000,
  averageDealValue: 10_000,
  assumptions: {
    contactToBookingRate: 10,
    meetingAttendanceRate: 80,
    qualificationRate: 25,
    opportunityWinRate: 20,
  },
};

describe("Visualization Preferences, Compatibility & Analytics Allowlist", () => {
  it("uses expected local-only storage key and valid default UI preferences", () => {
    expect(VISUALIZATION_STORAGE_KEY).toBe("jas_funnel_viz_prefs_v1");
    const parsed = visualizationPreferencesSchema.safeParse(DEFAULT_VISUALIZATION_PREFERENCES);
    expect(parsed.success).toBe(true);
  });

  it("rejects financial inputs or PII inside visualization preferences storage", () => {
    const pollutedPrefs = {
      ...DEFAULT_VISUALIZATION_PREFERENCES,
      targetRevenue: 500_000,
      averageDealValue: 25_000,
      email: "user@example.com",
    };

    const parsed = visualizationPreferencesSchema.safeParse(pollutedPrefs);
    expect(parsed.success).toBe(false);
  });

  it("resolves compatibility and provides deterministic fallback when current activity is missing", () => {
    const analysis = analyzeFunnel(BASE_INPUT);
    const compatibility = resolveVisualizationCompatibility(
      {
        ...DEFAULT_VISUALIZATION_PREFERENCES,
        analysisSection: "CURRENT_VS_REQUIRED",
        visualizationId: "current-vs-required-grouped",
      },
      analysis
    );

    expect(compatibility.compatible).toBe(false);
    expect(compatibility.status).toBe("UNAVAILABLE");
    expect(compatibility.fallbackVisualizationId).toBe("required-funnel-stage");
  });

  it("marks scenario comparison unavailable when no scenarios exist and available when provided", () => {
    const analysis = analyzeFunnel(BASE_INPUT);
    const unavailable = resolveVisualizationCompatibility(
      {
        ...DEFAULT_VISUALIZATION_PREFERENCES,
        analysisSection: "SCENARIO_COMPARISON",
        visualizationId: "scenario-comparison-bar",
      },
      analysis,
      []
    );
    expect(unavailable.compatible).toBe(false);

    const scenario = simulateScenario(BASE_INPUT, {
      id: "improved-1",
      type: "IMPROVED_CONVERSION",
      label: "+5% Win Rate",
      overrides: { assumptions: { opportunityWinRate: 25 } },
    });

    const available = resolveVisualizationCompatibility(
      {
        ...DEFAULT_VISUALIZATION_PREFERENCES,
        analysisSection: "SCENARIO_COMPARISON",
        visualizationId: "scenario-comparison-bar",
      },
      analysis,
      [scenario]
    );
    expect(available.compatible).toBe(true);
    expect(available.status).toBe("AVAILABLE");
  });

  it("validates privacy-safe visualization analytics events against the strict allowlist", () => {
    const vizChanged = analyticsEventSchema.safeParse({
      toolId: TOOL_ID,
      eventName: "visualization_changed",
      metadata: {
        visualizationId: "required-funnel-stage",
        chartType: "funnel",
        analysisSection: "REQUIRED_FUNNEL",
        mode: "gap",
      },
    });
    expect(vizChanged.success).toBe(true);

    const scenarioViewed = analyticsEventSchema.safeParse({
      toolId: TOOL_ID,
      eventName: "scenario_comparison_viewed",
      metadata: {
        analysisSection: "SCENARIO_COMPARISON",
        visualizationId: "scenario-comparison-bar",
        mode: "gap",
      },
    });
    expect(scenarioViewed.success).toBe(true);

    const chartExported = analyticsEventSchema.safeParse({
      toolId: TOOL_ID,
      eventName: "chart_exported",
      metadata: {
        exportFormat: "csv",
        visualizationId: "required-funnel-stage",
        chartType: "funnel",
        analysisSection: "REQUIRED_FUNNEL",
        mode: "gap",
      },
    });
    expect(chartExported.success).toBe(true);

    const forbidden = analyticsEventSchema.safeParse({
      toolId: TOOL_ID,
      eventName: "chart_exported",
      metadata: {
        exportFormat: "csv",
        targetRevenue: 200_000,
      },
    });
    expect(forbidden.success).toBe(false);
  });
});
