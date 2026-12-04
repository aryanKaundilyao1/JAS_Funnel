import { describe, expect, it } from "vitest";
import {
  analyzeFunnel,
  calculateFunnelForMode,
  resetScenario,
  simulateScenarios,
} from "@/lib/calculator";
import { buildComparisonVisualizationData } from "@/lib/visualization/comparison-data";
import { buildFunnelVisualizationData } from "@/lib/visualization/funnel-data";
import { buildPictorialVisualizationData } from "@/lib/visualization/pictorial-data";
import {
  buildRevenueProgressData,
  buildWaterfallVisualizationData,
} from "@/lib/visualization/revenue-data";
import {
  buildRadarVisualizationData,
  buildScenarioVisualizationData,
} from "@/lib/visualization/scenario-data";
import { buildSensitivityVisualizationData } from "@/lib/visualization/sensitivity-data";
import type { CalculatorInput } from "@/types/calculator";

const REFERENCE_INPUT: CalculatorInput = {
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

describe("Visualization Data Builders (Section 25 Reference & Edge Cases)", () => {
  it("builds funnel datasets for total (2500/250/200/50/10) and gap (1500/150/120/30/6) modes without double-subtracting", () => {
    const analysis = analyzeFunnel(REFERENCE_INPUT);

    const totalFunnel = buildFunnelVisualizationData(analysis, "total");
    expect(totalFunnel.status).toBe("AVAILABLE");
    expect(totalFunnel.stages.map((s) => s.required)).toEqual([2500, 250, 200, 50, 10]);
    expect(totalFunnel.stages[0]?.proportionalWidthPct).toBe(100);
    expect(totalFunnel.stages[4]?.proportionalWidthPct).toBe(0.4);
    expect(totalFunnel.stages[4]?.illustrativeWidthPct).toBe(40);
    expect(totalFunnel.widthScalingNote).toContain("Illustrative funnel widths");
    expect(totalFunnel.stages[0]?.current).toBeNull();
    expect(totalFunnel.stages[0]?.shortfall).toBeNull();

    const gapFunnel = buildFunnelVisualizationData(analysis, "gap");
    expect(gapFunnel.status).toBe("AVAILABLE");
    expect(gapFunnel.stages.map((s) => s.required)).toEqual([1500, 150, 120, 30, 6]);
  });

  it("attaches confirmed current activity and shortfall to funnel and comparison datasets, and preserves null for unconfirmed data", () => {
    const unconfirmedAnalysis = analyzeFunnel({
      ...REFERENCE_INPUT,
      currentActivity: { prospects: 1000 },
      businessContext: { currentComparisonConfirmed: false },
    });

    const unconfirmedComp = buildComparisonVisualizationData(
      unconfirmedAnalysis,
      "total",
      "horizontal"
    );
    expect(unconfirmedComp.hasCompatibleCurrentData).toBe(false);
    expect(unconfirmedComp.status).toBe("INCOMPATIBLE");
    expect(unconfirmedComp.orientation).toBe("horizontal");
    expect(unconfirmedComp.items.every((item) => item.current === null)).toBe(true);

    const confirmedAnalysis = analyzeFunnel({
      ...REFERENCE_INPUT,
      currentActivity: {
        prospects: 1000,
        bookedMeetings: 100,
        attendedMeetings: 80,
        qualifiedOpportunities: 20,
        wonDeals: 4,
      },
      businessContext: { currentComparisonConfirmed: true },
    });

    const confirmedComp = buildComparisonVisualizationData(confirmedAnalysis, "total");
    expect(confirmedComp.hasCompatibleCurrentData).toBe(true);
    expect(confirmedComp.status).toBe("AVAILABLE");
    expect(confirmedComp.items[0]?.current).toBe(1000);
    expect(confirmedComp.items[0]?.additionalNeeded).toBe(1500);
    expect(confirmedComp.items[0]?.achievementPercentage).toBe(40);

    const confirmedFunnel = buildFunnelVisualizationData(confirmedAnalysis, "total");
    expect(confirmedFunnel.stages[0]?.current).toBe(1000);
    expect(confirmedFunnel.stages[0]?.shortfall).toBe(1500);
  });

  it("builds revenue progress donut data for reference case ($40k / $60k / 40%), target exceeded cap, zero expected, and zero target", () => {
    const refProgress = buildRevenueProgressData(analyzeFunnel(REFERENCE_INPUT));
    expect(refProgress.status).toBe("AVAILABLE");
    expect(refProgress.expectedRevenue).toBe(40000);
    expect(refProgress.revenueGap).toBe(60000);
    expect(refProgress.actualAttainmentPct).toBe(40);
    expect(refProgress.ringCompletionPct).toBe(40);
    expect(refProgress.segments).toHaveLength(2);
    expect(refProgress.segments.every((s) => s.value >= 0 && s.percentage >= 0)).toBe(true);

    const exceededProgress = buildRevenueProgressData(
      analyzeFunnel({ ...REFERENCE_INPUT, currentExpectedRevenue: 150000 })
    );
    expect(exceededProgress.status).toBe("AVAILABLE");
    expect(exceededProgress.ringCompletionPct).toBe(100);
    expect(exceededProgress.actualAttainmentPct).toBe(150);
    expect(exceededProgress.revenueSurplus).toBe(50000);
    expect(exceededProgress.revenueGap).toBe(0);
    expect(exceededProgress.segments.every((s) => s.value >= 0 && s.percentage >= 0)).toBe(true);

    const zeroExpectedProgress = buildRevenueProgressData(
      analyzeFunnel({ ...REFERENCE_INPUT, currentExpectedRevenue: 0 })
    );
    expect(zeroExpectedProgress.ringCompletionPct).toBe(0);
    expect(zeroExpectedProgress.actualAttainmentPct).toBe(0);
    expect(zeroExpectedProgress.revenueGap).toBe(100000);

    const zeroTargetProgress = buildRevenueProgressData(
      analyzeFunnel({ ...REFERENCE_INPUT, targetRevenue: 0 })
    );
    expect(zeroTargetProgress.status).toBe("UNAVAILABLE");
    expect(zeroTargetProgress.actualAttainmentPct).toBeNull();
    expect(zeroTargetProgress.ringCompletionPct).toBe(0);
  });

  it("builds bounded pictorial series (max 20 icons per series for 2,500 prospects)", () => {
    const analysis = analyzeFunnel(REFERENCE_INPUT);
    const pictorial = buildPictorialVisualizationData(analysis, "total", 20);

    expect(pictorial.status).toBe("AVAILABLE");
    expect(pictorial.maxIconsPerRow).toBe(20);
    expect(pictorial.series).toHaveLength(5);

    const prospectsSeries = pictorial.series[0];
    expect(prospectsSeries).toBeDefined();
    expect(prospectsSeries?.exactValue).toBe(2500);
    expect(prospectsSeries?.unitValue).toBe(125);
    expect(prospectsSeries?.totalUnits).toBeLessThanOrEqual(20);
    expect(prospectsSeries?.filledUnits).toBe(20);
    expect(prospectsSeries?.partialFraction).toBe(0);
    expect(prospectsSeries?.scaleDisclosure).toContain("125");
  });

  it("builds scenario comparison dataset matching Section 25 (25% -> 40% qualification rate: 50/125/157/1570 and 93 / 37.2% reduction)", () => {
    const scenarios = [
      resetScenario(REFERENCE_INPUT),
      ...simulateScenarios(REFERENCE_INPUT, [
        {
          id: "improved-qual",
          type: "IMPROVED_CONVERSION",
          label: "Qualification Rate 25% -> 40%",
          overrides: {
            assumptions: { qualificationRate: 40 },
          },
        },
      ]),
    ];

    const dataset = buildScenarioVisualizationData(scenarios, "total");
    expect(dataset.status).toBe("AVAILABLE");
    expect(dataset.activitySeries).toHaveLength(2);

    const improved = dataset.activitySeries[1];
    expect(improved).toBeDefined();
    expect(improved?.deals).toBe(10);
    expect(improved?.qualifiedOpportunities).toBe(50);
    expect(improved?.attendedMeetings).toBe(125);
    expect(improved?.bookedMeetings).toBe(157);
    expect(improved?.prospects).toBe(1570);
    expect(improved?.bookedMeetingsDelta).toBe(-93);
    expect(improved?.bookedMeetingsReductionPct).toBe(37.2);
  });

  it("builds sensitivity dataset by invoking calculateFunnelForMode and marks zero-rate/zero-deal points UNAVAILABLE with null values", () => {
    const sensitivity = buildSensitivityVisualizationData(
      REFERENCE_INPUT,
      "qualificationRate",
      "total",
      5
    );

    expect(sensitivity.points).toHaveLength(5);
    expect(sensitivity.points[0]?.variableValue).toBe(0);
    expect(sensitivity.points[0]?.status).toBe("UNAVAILABLE");
    expect(sensitivity.points[0]?.requiredProspects).toBeNull();
    expect(sensitivity.points[0]?.requiredDeals).toBeNull();

    const nonZeroPoint = sensitivity.points[2];
    expect(nonZeroPoint).toBeDefined();
    if (!nonZeroPoint) return;

    const directResult = calculateFunnelForMode(
      {
        ...REFERENCE_INPUT,
        assumptions: {
          ...REFERENCE_INPUT.assumptions,
          qualificationRate: nonZeroPoint.variableValue,
        },
      },
      "total"
    );
    expect(nonZeroPoint.status).toBe("AVAILABLE");
    expect(nonZeroPoint.requiredProspects).toBe(directResult.requiredFunnel.prospects);
    expect(nonZeroPoint.requiredBookedMeetings).toBe(directResult.requiredFunnel.bookedMeetings);

    const dealSensitivity = buildSensitivityVisualizationData(
      REFERENCE_INPUT,
      "averageDealValue",
      "total",
      5
    );
    expect(dealSensitivity.points[0]?.variableValue).toBe(0);
    expect(dealSensitivity.points[0]?.status).toBe("UNAVAILABLE");
    expect(dealSensitivity.points[0]?.requiredDeals).toBeNull();
  });

  it("builds radar and waterfall datasets with methodology disclosures and modeled estimate flags", () => {
    const scenarios = [
      resetScenario(REFERENCE_INPUT),
      ...simulateScenarios(REFERENCE_INPUT, [
        {
          id: "capacity-scenario",
          type: "INCREASED_OUTREACH",
          label: "Higher Outreach Capacity",
          overrides: {
            prospectsCapacity: 1500,
            assumptions: { qualificationRate: 40 },
          },
        },
      ]),
    ];

    const radar = buildRadarVisualizationData(REFERENCE_INPUT, scenarios[1]);
    expect(radar.axes).toHaveLength(4);
    expect(radar.axes[2]?.baselinePct).toBe(25);
    expect(radar.axes[2]?.comparisonPct).toBe(40);
    expect(radar.methodologyNote).toContain("conditional");
    expect(radar.methodologyNote).toContain("benchmarks");

    const analysis = analyzeFunnel(REFERENCE_INPUT);
    const waterfall = buildWaterfallVisualizationData(analysis, scenarios[1]);
    expect(waterfall.status).toBe("AVAILABLE");
    const modeledStep = waterfall.steps.find((s) => s.stepType === "modeled");
    expect(modeledStep).toBeDefined();
    expect(modeledStep?.isModeledEstimate).toBe(true);
    expect(waterfall.disclaimer).toContain("do not represent realized");
  });
});
