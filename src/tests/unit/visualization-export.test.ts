import { describe, expect, it } from "vitest";
import { PLANNING_DISCLAIMER } from "@/lib/calculator";
import {
  JAS_FUNNEL_CHART_ATTRIBUTION,
  buildAccessibleChartSummary,
  buildChartCsv,
  buildChartExportMetadata,
  prepareSvgExportMarkup,
  type ComparisonVisualizationDataset,
  type FunnelVisualizationDataset,
  type PictorialVisualizationDataset,
  type RadarVisualizationDataset,
  type RevenueProgressDataset,
  type ScenarioVisualizationDataset,
  type SensitivityVisualizationDataset,
  type WaterfallVisualizationDataset,
} from "@/lib/visualization";

describe("Visualization Accessibility & Export Utilities", () => {
  it("builds accessible summary for funnel dataset", () => {
    const dataset: FunnelVisualizationDataset = {
      kind: "funnel",
      mode: "gap",
      currency: "USD",
      planningPeriod: "quarterly",
      status: "AVAILABLE",
      widthScalingNote: "Proportional widths relative to top stage.",
      stages: [
        {
          stageId: "prospects",
          label: "Prospects",
          required: 1000,
          current: 200,
          shortfall: 800,
          conversionRateToNextPct: 10,
          explanation: "Top of funnel",
          status: "AVAILABLE",
          illustrativeWidthPct: 100,
          proportionalWidthPct: 100,
        },
        {
          stageId: "wonDeals",
          label: "Won Deals",
          required: 12,
          current: 4,
          shortfall: 8,
          conversionRateToNextPct: null,
          explanation: "Closed-won deals",
          status: "AVAILABLE",
          illustrativeWidthPct: 20,
          proportionalWidthPct: 1.2,
        },
      ],
    };

    const summary = buildAccessibleChartSummary(dataset);
    expect(summary.title).toContain("Incremental Gap");
    expect(summary.ariaLabel).toContain("2 stages");
    expect(summary.summaryText).toContain("1,000");
    expect(summary.headers).toEqual([
      "Stage",
      "Required",
      "Current",
      "Shortfall",
      "Conversion to Next",
      "Status",
    ]);
    expect(summary.rows).toHaveLength(2);
    expect(summary.notes).toContain(PLANNING_DISCLAIMER);
  });

  it("builds accessible summaries for comparison, revenue_progress, pictorial, scenario, sensitivity, radar, and waterfall datasets", () => {
    const comparison: ComparisonVisualizationDataset = {
      kind: "comparison",
      mode: "gap",
      planningPeriod: "quarterly",
      orientation: "horizontal",
      hasCompatibleCurrentData: true,
      status: "AVAILABLE",
      items: [
        {
          stageId: "prospects",
          label: "Prospects",
          required: 500,
          current: 300,
          additionalNeeded: 200,
          achievementPercentage: 60,
          status: "AVAILABLE",
        },
      ],
    };
    expect(buildAccessibleChartSummary(comparison).rows[0]?.[4]).toBe("60.0%");

    const revenue: RevenueProgressDataset = {
      kind: "revenue_progress",
      currency: "USD",
      targetRevenue: 100_000,
      expectedRevenue: 40_000,
      revenueGap: 60_000,
      revenueSurplus: 0,
      ringCompletionPct: 40,
      actualAttainmentPct: 40,
      status: "AVAILABLE",
      segments: [
        {
          id: "expected",
          label: "Current Expected",
          value: 40_000,
          percentage: 40,
          tokenRole: "accent",
        },
        { id: "gap", label: "Revenue Gap", value: 60_000, percentage: 60, tokenRole: "neutral" },
      ],
    };
    expect(buildAccessibleChartSummary(revenue).summaryText).toContain("40.0%");

    const pictorial: PictorialVisualizationDataset = {
      kind: "pictorial",
      mode: "total",
      currency: "USD",
      status: "AVAILABLE",
      maxIconsPerRow: 10,
      series: [
        {
          id: "wonDeals",
          label: "Won Deals",
          iconName: "briefcase",
          exactValue: 10,
          unitValue: 1,
          totalUnits: 10,
          filledUnits: 10,
          partialFraction: 0,
          scaleDisclosure: "1 icon = 1 deal",
        },
      ],
    };
    expect(buildAccessibleChartSummary(pictorial).rows[0]?.[5]).toBe("1 icon = 1 deal");

    const scenario: ScenarioVisualizationDataset = {
      kind: "scenario_comparison",
      mode: "gap",
      currency: "USD",
      status: "AVAILABLE",
      estimateDisclaimer: "Modeled scenario estimate.",
      activitySeries: [
        {
          scenarioId: "base",
          label: "Baseline",
          scenarioType: "BASELINE",
          prospects: 1000,
          bookedMeetings: 100,
          attendedMeetings: 80,
          qualifiedOpportunities: 20,
          deals: 4,
          nominalPipelineValue: 200_000,
          bookedMeetingsDelta: 0,
          bookedMeetingsReductionPct: 0,
        },
      ],
    };
    expect(buildAccessibleChartSummary(scenario).summaryText).toContain("Baseline");

    const sensitivity: SensitivityVisualizationDataset = {
      kind: "sensitivity",
      independentVariable: "opportunityWinRate",
      mode: "gap",
      currency: "USD",
      disclaimer: "Single-variable sensitivity model.",
      points: [
        {
          variableValue: 20,
          label: "20%",
          status: "AVAILABLE",
          requiredProspects: 1000,
          requiredBookedMeetings: 100,
          requiredQualifiedOpportunities: 20,
          requiredDeals: 4,
          nominalPipelineValue: 200_000,
        },
      ],
    };
    expect(buildAccessibleChartSummary(sensitivity).title).toContain("Opportunity Win Rate");

    const radar: RadarVisualizationDataset = {
      kind: "radar",
      comparisonLabel: "Target",
      methodologyNote: "Compares stage conversion percentages.",
      axes: [
        {
          axisKey: "opportunityWinRate",
          label: "Win Rate",
          baselinePct: 20,
          comparisonPct: 25,
        },
      ],
    };
    expect(buildAccessibleChartSummary(radar).headers).toContain("Target %");

    const waterfall: WaterfallVisualizationDataset = {
      kind: "waterfall",
      currency: "USD",
      status: "AVAILABLE",
      disclaimer: "Planning bridge.",
      steps: [
        {
          id: "current",
          label: "Current Expected",
          value: 40_000,
          runningTotal: 40_000,
          stepType: "base",
          isModeledEstimate: false,
        },
        {
          id: "target",
          label: "Target Revenue",
          value: 60_000,
          runningTotal: 100_000,
          stepType: "total",
          isModeledEstimate: false,
        },
      ],
    };
    expect(buildAccessibleChartSummary(waterfall).rows).toHaveLength(2);
  });

  it("exports CSV with proper RFC 4180 escaping, notes, and JAS Funnel attribution", () => {
    const csv = buildChartCsv({
      title: 'Funnel, "Q1"\nSummary',
      ariaLabel: "Funnel summary",
      summaryText: "Requires 1,000 prospects",
      headers: ["Stage", "Notes, Details"],
      rows: [["Won Deals", 'Line 1\n"Quoted"']],
      notes: ["Planning estimate only."],
    });

    expect(csv).toContain('"Funnel, ""Q1""\nSummary"');
    expect(csv).toContain('"Stage","Notes, Details"'.replace(/"Stage",/, "Stage,"));
    expect(csv).toContain('"Line 1\n""Quoted"""');
    expect(csv).toContain("Planning estimate only.");
    expect(csv).toContain(JAS_FUNNEL_CHART_ATTRIBUTION);
  });

  it("builds chart export metadata and prepares standalone SVG markup safely", () => {
    const metadata = buildChartExportMetadata({
      title: "Required Sales Funnel",
      unitLabel: "Prospects to Won Deals",
      mode: "gap",
      disclaimer: PLANNING_DISCLAIMER,
    });

    expect(metadata.subtitle).toBe("Incremental Gap • Prospects to Won Deals");
    expect(metadata.attribution).toBe(JAS_FUNNEL_CHART_ATTRIBUTION);

    const prepared = prepareSvgExportMarkup(
      '<svg viewBox="0 0 100 100"><script>alert(1)</script><rect width="10" height="10" /></svg>',
      {
        title: "Funnel & Gap <Chart>",
        subtitle: metadata.subtitle,
        attribution: metadata.attribution,
      }
    );

    expect(prepared).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(prepared).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(prepared).toContain("<title>Funnel &amp; Gap &lt;Chart&gt;</title>");
    expect(prepared).toContain("<desc>");
    expect(prepared).not.toContain("<script>");

    expect(() =>
      prepareSvgExportMarkup("<div>not svg</div>", {
        title: "Invalid",
        attribution: JAS_FUNNEL_CHART_ATTRIBUTION,
      })
    ).toThrow(/Invalid SVG markup/);
  });
});
