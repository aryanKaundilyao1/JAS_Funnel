import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { TOOL_ID, analyzeFunnel, resetScenario, simulateScenarios } from "@/lib/calculator";
import { containsForbiddenAnalyticsData } from "@/lib/analytics/event-allowlist";
import { analyticsEventSchema } from "@/lib/validation/analytics";
import {
  buildFunnelVisualizationData,
  buildPictorialVisualizationData,
  buildRevenueProgressData,
  buildScenarioVisualizationData,
} from "@/lib/visualization";
import type { CalculatorInput } from "@/types/calculator";

const SECTION_25_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "total",
  targetRevenue: 100_000,
  currentExpectedRevenue: 40_000,
  averageDealValue: 10_000,
  assumptions: {
    contactToBookingRate: 10,
    meetingAttendanceRate: 80,
    qualificationRate: 25,
    opportunityWinRate: 20,
  },
};

function collectTsFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".ts")) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("Phase 3C Visualization QA & Privacy Verification", () => {
  it("verifies Section 25 end-to-end reference case across funnel, revenue progress, pictorial, and scenario builders", () => {
    const analysis = analyzeFunnel(SECTION_25_INPUT);

    // 1. Funnel visualization (Total: 2500/250/200/50/10, Gap: 1500/150/120/30/6)
    const totalFunnel = buildFunnelVisualizationData(analysis, "total");
    expect(totalFunnel.status).toBe("AVAILABLE");
    expect(totalFunnel.stages.map((s) => s.required)).toEqual([2500, 250, 200, 50, 10]);

    const gapFunnel = buildFunnelVisualizationData(analysis, "gap");
    expect(gapFunnel.status).toBe("AVAILABLE");
    expect(gapFunnel.stages.map((s) => s.required)).toEqual([1500, 150, 120, 30, 6]);

    // 2. Revenue progress ($40k / $60k / 40%)
    const revenueProgress = buildRevenueProgressData(analysis);
    expect(revenueProgress.status).toBe("AVAILABLE");
    expect(revenueProgress.targetRevenue).toBe(100_000);
    expect(revenueProgress.expectedRevenue).toBe(40_000);
    expect(revenueProgress.revenueGap).toBe(60_000);
    expect(revenueProgress.actualAttainmentPct).toBe(40);
    expect(revenueProgress.ringCompletionPct).toBe(40);

    // 3. Pictorial visualization (bounded unit scale)
    const pictorial = buildPictorialVisualizationData(analysis, "total", 20);
    expect(pictorial.status).toBe("AVAILABLE");
    expect(pictorial.maxIconsPerRow).toBe(20);
    expect(pictorial.series).toHaveLength(5);
    expect(pictorial.series[0]?.exactValue).toBe(2500);
    expect(pictorial.series[0]?.totalUnits).toBeLessThanOrEqual(20);

    // 4. Scenario comparison (25% -> 40% qual: 50/125/157/1570, 93 reduction, 37.2%)
    const scenarios = [
      resetScenario(SECTION_25_INPUT),
      ...simulateScenarios(SECTION_25_INPUT, [
        {
          id: "qual-40",
          type: "IMPROVED_CONVERSION",
          label: "Qualification Rate 25% -> 40%",
          overrides: {
            assumptions: { qualificationRate: 40 },
          },
        },
      ]),
    ];

    const scenarioViz = buildScenarioVisualizationData(scenarios, "total");
    expect(scenarioViz.status).toBe("AVAILABLE");
    expect(scenarioViz.activitySeries).toHaveLength(2);

    const improved = scenarioViz.activitySeries[1];
    expect(improved).toBeDefined();
    expect(improved?.deals).toBe(10);
    expect(improved?.qualifiedOpportunities).toBe(50);
    expect(improved?.attendedMeetings).toBe(125);
    expect(improved?.bookedMeetings).toBe(157);
    expect(improved?.prospects).toBe(1570);
    expect(improved?.bookedMeetingsDelta).toBe(-93);
    expect(improved?.bookedMeetingsReductionPct).toBe(37.2);
  });

  it("enforces zero server-only imports across src/lib/visualization/ and src/hooks/use-visualization.ts", () => {
    const root = resolve(process.cwd());
    const vizFiles = collectTsFiles(join(root, "src/lib/visualization"));
    const hookFile = join(root, "src/hooks/use-visualization.ts");
    const filesToInspect = [...vizFiles, hookFile];

    expect(filesToInspect.length).toBeGreaterThan(1);

    const forbiddenImportPatterns = [
      /from\s+["']pg["']/,
      /from\s+["']drizzle-orm(?:\/[^"']+)?["']/,
      /from\s+["']@\/lib\/database(?:\/[^"']+)?["']/,
      /\bgetServerEnv\b/,
    ];

    for (const filePath of filesToInspect) {
      const content = readFileSync(filePath, "utf8");
      for (const pattern of forbiddenImportPatterns) {
        expect(
          pattern.test(content),
          `Server-only reference matched ${pattern} in ${filePath}`
        ).toBe(false);
      }
    }
  });

  it("validates new visualization analytics events while rejecting any PII or financial values", () => {
    const validEvents = [
      {
        toolId: TOOL_ID,
        eventName: "visualization_changed",
        metadata: {
          visualizationId: "required-funnel-stage",
          chartType: "funnel",
          analysisSection: "REQUIRED_FUNNEL",
          mode: "gap",
        },
      },
      {
        toolId: TOOL_ID,
        eventName: "scenario_comparison_viewed",
        metadata: {
          visualizationId: "scenario-comparison-bar",
          analysisSection: "SCENARIO_COMPARISON",
          mode: "total",
        },
      },
      {
        toolId: TOOL_ID,
        eventName: "chart_exported",
        metadata: {
          exportFormat: "csv",
          visualizationId: "revenue-progress-donut",
          chartType: "donut",
          analysisSection: "REVENUE_PROGRESS",
          mode: "gap",
        },
      },
    ];

    for (const event of validEvents) {
      expect(analyticsEventSchema.safeParse(event).success).toBe(true);
      expect(containsForbiddenAnalyticsData(event)).toBe(false);
    }

    const forbiddenPayloads = [
      {
        toolId: TOOL_ID,
        eventName: "visualization_changed",
        metadata: {
          visualizationId: "required-funnel-stage",
          email: "lead@example.com",
        },
      },
      {
        toolId: TOOL_ID,
        eventName: "scenario_comparison_viewed",
        metadata: {
          visualizationId: "scenario-comparison-bar",
          targetRevenue: 100_000,
        },
      },
      {
        toolId: TOOL_ID,
        eventName: "chart_exported",
        metadata: {
          exportFormat: "svg",
          prospects: 2500,
        },
      },
      {
        toolId: TOOL_ID,
        eventName: "visualization_changed",
        metadata: {
          visualizationId: "lead@example.com",
        },
      },
    ];

    for (const payload of forbiddenPayloads) {
      const schemaResult = analyticsEventSchema.safeParse(payload);
      const hasForbidden = containsForbiddenAnalyticsData(payload);
      expect(schemaResult.success === false || hasForbidden === true).toBe(true);
    }
  });
});
