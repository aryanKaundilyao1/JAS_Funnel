import { describe, expect, it } from "vitest";
import {
  EMPTY_CALCULATOR_INPUT,
  EMPTY_TOUCHED_FIELDS,
  EXAMPLE_CALCULATOR_INPUT,
  EXAMPLE_TOUCHED_FIELDS,
  computeCalculatorReadiness,
} from "@/hooks/use-calculator";
import { analyzeFunnel, simulateScenario } from "@/lib/calculator";
import { formatSalesPlanText } from "@/lib/client/report-export";
import {
  buildComparisonVisualizationData,
  buildFunnelVisualizationData,
  buildPictorialVisualizationData,
  buildRadarVisualizationData,
  buildRevenueProgressData,
  buildScenarioVisualizationData,
  buildSensitivityVisualizationData,
  buildWaterfallVisualizationData,
} from "@/lib/visualization";
import type { CalculatorInput, Currency } from "@/types/calculator";

const CASE_A_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "gap",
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

const CASE_B_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "gap",
  targetRevenue: 150_000,
  currentExpectedRevenue: 30_000,
  averageDealValue: 15_000,
  assumptions: {
    contactToBookingRate: 25,
    meetingAttendanceRate: 80,
    qualificationRate: 50,
    opportunityWinRate: 20,
  },
};

const INDEPENDENT_REFERENCE_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "gap",
  targetRevenue: 150_000,
  currentExpectedRevenue: 30_000,
  averageDealValue: 15_000,
  assumptions: {
    contactToBookingRate: 20,
    meetingAttendanceRate: 80,
    qualificationRate: 50,
    opportunityWinRate: 25,
  },
};

const SCREENSHOT_ACCEPTANCE_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "gap",
  targetRevenue: 100_000,
  currentExpectedRevenue: 40_000,
  averageDealValue: 10_000,
  assumptions: {
    contactToBookingRate: 12,
    meetingAttendanceRate: 80,
    qualificationRate: 25,
    opportunityWinRate: 20,
  },
};

const CASE_C_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "gap",
  targetRevenue: 87_500,
  currentExpectedRevenue: 20_000,
  averageDealValue: 12_000,
  assumptions: {
    contactToBookingRate: 15,
    meetingAttendanceRate: 70,
    qualificationRate: 35,
    opportunityWinRate: 25,
  },
};

describe("Calculator & Visualization 100% Dynamicity", () => {
  it("verifies Case A (default) in both Gap and Total Target modes", () => {
    const analysis = analyzeFunnel(CASE_A_INPUT);

    expect(analysis.revenueSummary.revenueGap).toBe(60_000);
    expect(analysis.revenueSummary.revenueSurplus).toBe(0);
    expect(analysis.revenueSummary.attainmentPercentage).toBe(40);

    expect(analysis.incrementalGap.status).toBe("VALID");
    expect(analysis.incrementalGap.relevantRevenue).toBe(60_000);
    expect(analysis.incrementalGap.overallConversionRate).toBe(0.4);
    expect(analysis.incrementalGap.requiredFunnel).toEqual({
      wonDeals: 6,
      qualifiedOpportunities: 30,
      attendedMeetings: 120,
      bookedMeetings: 150,
      prospects: 1500,
    });

    expect(analysis.totalTarget.status).toBe("VALID");
    expect(analysis.totalTarget.relevantRevenue).toBe(100_000);
    expect(analysis.totalTarget.requiredFunnel).toEqual({
      wonDeals: 10,
      qualifiedOpportunities: 50,
      attendedMeetings: 200,
      bookedMeetings: 250,
      prospects: 2500,
    });
  });

  it("verifies Case B (owner verification) in both Gap and Total Target modes", () => {
    const analysis = analyzeFunnel(CASE_B_INPUT);

    expect(analysis.revenueSummary.revenueGap).toBe(120_000);
    expect(analysis.revenueSummary.revenueSurplus).toBe(0);
    expect(analysis.revenueSummary.attainmentPercentage).toBe(20);

    expect(analysis.incrementalGap.status).toBe("VALID");
    expect(analysis.incrementalGap.relevantRevenue).toBe(120_000);
    expect(analysis.incrementalGap.overallConversionRate).toBe(2);
    expect(analysis.incrementalGap.requiredFunnel).toEqual({
      wonDeals: 8,
      qualifiedOpportunities: 40,
      attendedMeetings: 80,
      bookedMeetings: 100,
      prospects: 400,
    });

    expect(analysis.totalTarget.status).toBe("VALID");
    expect(analysis.totalTarget.relevantRevenue).toBe(150_000);
    expect(analysis.totalTarget.requiredFunnel).toEqual({
      wonDeals: 10,
      qualifiedOpportunities: 50,
      attendedMeetings: 100,
      bookedMeetings: 125,
      prospects: 500,
    });
  });

  it("verifies independent reference case (20% booking, 80% attendance, 50% qualification, 25% win) in Gap and Total Target modes", () => {
    const analysis = analyzeFunnel(INDEPENDENT_REFERENCE_INPUT);

    expect(analysis.revenueSummary.revenueGap).toBe(120_000);

    expect(analysis.incrementalGap.status).toBe("VALID");
    expect(analysis.incrementalGap.relevantRevenue).toBe(120_000);
    expect(analysis.incrementalGap.requiredFunnel).toEqual({
      wonDeals: 8,
      qualifiedOpportunities: 32,
      attendedMeetings: 64,
      bookedMeetings: 80,
      prospects: 400,
    });
    expect(analysis.incrementalGap.nominalQualifiedPipelineValue).toBe(480_000);
    expect(
      analysis.incrementalGap.requiredFunnel.qualifiedOpportunities *
        INDEPENDENT_REFERENCE_INPUT.averageDealValue
    ).toBe(480_000);

    expect(analysis.totalTarget.status).toBe("VALID");
    expect(analysis.totalTarget.relevantRevenue).toBe(150_000);
    expect(analysis.totalTarget.requiredFunnel).toEqual({
      wonDeals: 10,
      qualifiedOpportunities: 40,
      attendedMeetings: 80,
      bookedMeetings: 100,
      prospects: 500,
    });
    expect(analysis.totalTarget.nominalQualifiedPipelineValue).toBe(600_000);
    expect(
      analysis.totalTarget.requiredFunnel.qualifiedOpportunities *
        INDEPENDENT_REFERENCE_INPUT.averageDealValue
    ).toBe(600_000);
  });

  it("verifies Screenshot Acceptance Case (12%/80%/25%/20%) in both Gap and Total Target modes", () => {
    const analysis = analyzeFunnel(SCREENSHOT_ACCEPTANCE_INPUT);

    expect(analysis.revenueSummary.revenueGap).toBe(60_000);
    expect(analysis.revenueSummary.revenueSurplus).toBe(0);
    expect(analysis.revenueSummary.attainmentPercentage).toBe(40);

    expect(analysis.incrementalGap.status).toBe("VALID");
    expect(analysis.incrementalGap.overallConversionRate).toBe(0.48);
    expect(analysis.incrementalGap.nominalQualifiedPipelineValue).toBe(300_000);
    expect(analysis.incrementalGap.requiredFunnel).toEqual({
      wonDeals: 6,
      qualifiedOpportunities: 30,
      attendedMeetings: 120,
      bookedMeetings: 150,
      prospects: 1250,
    });

    expect(analysis.totalTarget.status).toBe("VALID");
    expect(analysis.totalTarget.overallConversionRate).toBe(0.48);
    expect(analysis.totalTarget.nominalQualifiedPipelineValue).toBe(500_000);
    expect(analysis.totalTarget.requiredFunnel).toEqual({
      wonDeals: 10,
      qualifiedOpportunities: 50,
      attendedMeetings: 200,
      bookedMeetings: 250,
      prospects: 2084, // ceil(250 / 0.12)
    });
  });

  it("verifies Case C (87,500 target, 20,000 expected, 12,000 deal, 15%/70%/35%/25%)", () => {
    const analysis = analyzeFunnel(CASE_C_INPUT);

    expect(analysis.revenueSummary.revenueGap).toBe(67_500);
    expect(analysis.incrementalGap.status).toBe("VALID");
    expect(analysis.incrementalGap.requiredFunnel).toEqual({
      wonDeals: 6,
      qualifiedOpportunities: 24,
      attendedMeetings: 69,
      bookedMeetings: 99,
      prospects: 660,
    });
    expect(analysis.incrementalGap.nominalQualifiedPipelineValue).toBe(288_000);
  });

  it("switches modes dynamically without altering underlying numbers", () => {
    const gapAnalysis = analyzeFunnel({ ...CASE_B_INPUT, mode: "gap" });
    const totalAnalysis = analyzeFunnel({ ...CASE_B_INPUT, mode: "total" });

    expect(gapAnalysis.incrementalGap.requiredFunnel.prospects).toBe(400);
    expect(totalAnalysis.totalTarget.requiredFunnel.prospects).toBe(500);

    const gapFunnelViz = buildFunnelVisualizationData(gapAnalysis, "gap");
    const totalFunnelViz = buildFunnelVisualizationData(totalAnalysis, "total");

    expect(gapFunnelViz.stages.find((s) => s.stageId === "prospects")?.required).toBe(400);
    expect(totalFunnelViz.stages.find((s) => s.stageId === "prospects")?.required).toBe(500);
  });

  it("propagates currency switching across analysis, visualizations, and report export", () => {
    const currencies: Currency[] = ["USD", "INR", "GBP", "EUR"];

    for (const currency of currencies) {
      const input: CalculatorInput = { ...CASE_A_INPUT, currency };
      const analysis = analyzeFunnel(input);

      expect(analysis.incrementalGap.currency).toBe(currency);
      expect(analysis.totalTarget.currency).toBe(currency);
      expect(analysis.economics.currency).toBe(currency);

      const funnelViz = buildFunnelVisualizationData(analysis, "gap");
      const donutViz = buildRevenueProgressData(analysis);
      const waterfallViz = buildWaterfallVisualizationData(analysis);
      const pictorialViz = buildPictorialVisualizationData(analysis, "gap");
      const sensitivityViz = buildSensitivityVisualizationData(
        input,
        "qualificationRate",
        "gap",
        5
      );

      expect(funnelViz.currency).toBe(currency);
      expect(donutViz.currency).toBe(currency);
      expect(waterfallViz.currency).toBe(currency);
      expect(pictorialViz.currency).toBe(currency);
      expect(sensitivityViz.currency).toBe(currency);

      // Denomination label changes without altering funnel counts.
      expect(analysis.incrementalGap.requiredFunnel.prospects).toBe(1500);

      const reportText = formatSalesPlanText(analysis, input);
      expect(reportText).toContain(`Currency: ${currency}`);
    }
  });

  it("recalculates conversion-rate mutations and formats exact Overall Prospect-to-Win Rate in report export", () => {
    const analysisA = analyzeFunnel(CASE_A_INPUT);
    const reportA = formatSalesPlanText(analysisA, CASE_A_INPUT);
    expect(reportA).toContain("Overall Prospect-to-Win Rate: 0.40%");
    expect(reportA).toContain("Prospects / Accounts Contacted: 1,500");
    expect(reportA).toContain("Booked Meetings: 150");
    expect(reportA).toContain("Won Deals: 6");

    const mutatedInput: CalculatorInput = {
      ...CASE_A_INPUT,
      assumptions: {
        ...CASE_A_INPUT.assumptions,
        qualificationRate: 50,
      },
    };
    const analysisMutated = analyzeFunnel(mutatedInput);
    expect(analysisMutated.incrementalGap.overallConversionRate).toBe(0.8);
    expect(analysisMutated.incrementalGap.requiredFunnel).toEqual({
      wonDeals: 6,
      qualifiedOpportunities: 30,
      attendedMeetings: 60,
      bookedMeetings: 75,
      prospects: 750,
    });

    const reportMutated = formatSalesPlanText(analysisMutated, mutatedInput);
    expect(reportMutated).toContain("Overall Prospect-to-Win Rate: 0.80%");
    expect(reportMutated).toContain("Prospects / Accounts Contacted: 750");
  });

  it("preserves exact edge cases: 0 deal value -> UNAVAILABLE, 0% rate -> IMPOSSIBLE, surplus -> 0 gap, missing optional inputs -> UNAVAILABLE", () => {
    const zeroDealAnalysis = analyzeFunnel({ ...CASE_A_INPUT, averageDealValue: 0 });
    expect(zeroDealAnalysis.incrementalGap.status).toBe("UNAVAILABLE");
    expect(zeroDealAnalysis.totalTarget.status).toBe("UNAVAILABLE");

    const zeroRateAnalysis = analyzeFunnel({
      ...CASE_A_INPUT,
      assumptions: { ...CASE_A_INPUT.assumptions, opportunityWinRate: 0 },
    });
    expect(zeroRateAnalysis.incrementalGap.status).toBe("IMPOSSIBLE");
    expect(zeroRateAnalysis.totalTarget.status).toBe("IMPOSSIBLE");

    const surplusAnalysis = analyzeFunnel({
      ...CASE_A_INPUT,
      targetRevenue: 100_000,
      currentExpectedRevenue: 125_000,
    });
    expect(surplusAnalysis.revenueSummary.revenueGap).toBe(0);
    expect(surplusAnalysis.revenueSummary.revenueSurplus).toBe(25_000);
    expect(surplusAnalysis.incrementalGap.status).toBe("VALID");
    expect(surplusAnalysis.incrementalGap.requiredFunnel.wonDeals).toBe(0);
    expect(surplusAnalysis.totalTarget.requiredFunnel.wonDeals).toBe(10);

    // Optional economics & capacity inputs must remain UNAVAILABLE when omitted.
    const defaultAnalysis = analyzeFunnel(CASE_A_INPUT);
    expect(defaultAnalysis.economics.cac.status).toBe("UNAVAILABLE");
    expect(defaultAnalysis.economics.costPerBookedMeeting.status).toBe("UNAVAILABLE");
    expect(defaultAnalysis.economics.grossProfitPerDeal.status).toBe("UNAVAILABLE");
    expect(defaultAnalysis.economics.estimatedRequiredAcquisitionSpend.status).toBe("UNAVAILABLE");
    expect(defaultAnalysis.capacity.status).toBe("UNAVAILABLE");
  });

  it("dynamically updates all visualization datasets when inputs change from Case A to Case B", () => {
    const analysisA = analyzeFunnel(CASE_A_INPUT);
    const analysisB = analyzeFunnel(CASE_B_INPUT);

    const donutA = buildRevenueProgressData(analysisA);
    const donutB = buildRevenueProgressData(analysisB);
    expect(donutA.actualAttainmentPct).toBe(40);
    expect(donutB.actualAttainmentPct).toBe(20);

    const pictorialA = buildPictorialVisualizationData(analysisA, "gap", 20);
    const pictorialB = buildPictorialVisualizationData(analysisB, "gap", 20);
    expect(pictorialA.series.find((s) => s.id === "wonDeals")?.exactValue).toBe(6);
    expect(pictorialB.series.find((s) => s.id === "wonDeals")?.exactValue).toBe(8);

    const comparisonA = buildComparisonVisualizationData(analysisA, "gap", "horizontal");
    const comparisonB = buildComparisonVisualizationData(analysisB, "gap", "horizontal");
    expect(comparisonA.items.find((i) => i.stageId === "bookedMeetings")?.required).toBe(150);
    expect(comparisonB.items.find((i) => i.stageId === "bookedMeetings")?.required).toBe(100);

    const scenarioA = simulateScenario(CASE_A_INPUT, {
      id: "scen-1",
      type: "IMPROVED_CONVERSION",
      label: "Improved",
      overrides: { assumptions: { qualificationRate: 50 } },
    });
    const scenarioVizA = buildScenarioVisualizationData([scenarioA], "gap");
    expect(scenarioVizA.activitySeries[0]?.bookedMeetings).toBe(75);

    const radarA = buildRadarVisualizationData(CASE_A_INPUT, scenarioA);
    expect(radarA.axes.find((a) => a.axisKey === "qualificationRate")?.baselinePct).toBe(25);
    expect(radarA.axes.find((a) => a.axisKey === "qualificationRate")?.comparisonPct).toBe(50);

    const sensitivityB = buildSensitivityVisualizationData(
      CASE_B_INPUT,
      "averageDealValue",
      "gap",
      5
    );
    expect(sensitivityB.points).toHaveLength(5);
    expect(sensitivityB.points[0]?.status).toBe("UNAVAILABLE");
    expect(sensitivityB.points[4]?.status).toBe("AVAILABLE");
  });

  it("initializes cleanly with EMPTY_CALCULATOR_INPUT and computes progressive readiness", () => {
    expect(EMPTY_CALCULATOR_INPUT.targetRevenue).toBe(0);
    expect(EMPTY_CALCULATOR_INPUT.currentExpectedRevenue).toBe(0);
    expect(EMPTY_CALCULATOR_INPUT.averageDealValue).toBe(0);
    expect(EMPTY_CALCULATOR_INPUT.assumptions).toEqual({
      contactToBookingRate: 0,
      meetingAttendanceRate: 0,
      qualificationRate: 0,
      opportunityWinRate: 0,
    });

    const emptyAnalysis = analyzeFunnel(EMPTY_CALCULATOR_INPUT);
    const initialReadiness = computeCalculatorReadiness(
      EMPTY_CALCULATOR_INPUT,
      EMPTY_TOUCHED_FIELDS,
      emptyAnalysis
    );
    expect(initialReadiness.stage).toBe("initial");
    expect(initialReadiness.hasAnyCoreInput).toBe(false);
    expect(initialReadiness.hasExplicitZeroDealValue).toBe(false);
    expect(initialReadiness.hasExplicitZeroRate).toBe(false);
    expect(initialReadiness.partialDeals).toBeNull();

    // Partial: revenue + expected entered, deal value & rates untouched
    const partialRevenueOnly = {
      ...EMPTY_CALCULATOR_INPUT,
      targetRevenue: 100_000,
      currentExpectedRevenue: 40_000,
    };
    const partialRevReadiness = computeCalculatorReadiness(
      partialRevenueOnly,
      { ...EMPTY_TOUCHED_FIELDS, targetRevenue: true, currentExpectedRevenue: true },
      analyzeFunnel(partialRevenueOnly)
    );
    expect(partialRevReadiness.stage).toBe("partial");
    expect(partialRevReadiness.partialDeals).toBeNull();

    // Partial: deal value also entered, rates untouched -> computes partialDeals = 6
    const partialWithDeal = { ...partialRevenueOnly, averageDealValue: 10_000 };
    const partialDealReadiness = computeCalculatorReadiness(
      partialWithDeal,
      {
        ...EMPTY_TOUCHED_FIELDS,
        targetRevenue: true,
        currentExpectedRevenue: true,
        averageDealValue: true,
      },
      analyzeFunnel(partialWithDeal)
    );
    expect(partialDealReadiness.stage).toBe("partial");
    expect(partialDealReadiness.partialDeals).toBe(6);
    expect(partialDealReadiness.hasExplicitZeroRate).toBe(false);

    // Explicit zero rate is distinguished from untouched zero
    const explicitZeroRateReadiness = computeCalculatorReadiness(
      partialWithDeal,
      {
        ...EMPTY_TOUCHED_FIELDS,
        targetRevenue: true,
        currentExpectedRevenue: true,
        averageDealValue: true,
        contactToBookingRate: true,
      },
      analyzeFunnel(partialWithDeal)
    );
    expect(explicitZeroRateReadiness.hasExplicitZeroRate).toBe(true);

    // Example configuration is complete and report labels it illustrative when requested
    const exampleAnalysis = analyzeFunnel(EXAMPLE_CALCULATOR_INPUT);
    const exampleReadiness = computeCalculatorReadiness(
      EXAMPLE_CALCULATOR_INPUT,
      EXAMPLE_TOUCHED_FIELDS,
      exampleAnalysis
    );
    expect(exampleReadiness.stage).toBe("complete");
    const illustrativeText = formatSalesPlanText(exampleAnalysis, EXAMPLE_CALCULATOR_INPUT, {
      isIllustrativeExample: true,
    });
    expect(illustrativeText).toContain("ILLUSTRATIVE EXAMPLE — NOT VERIFIED BUSINESS DATA");
  });
});
