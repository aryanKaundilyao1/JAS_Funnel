import { describe, expect, it } from "vitest";
import { analyzeFunnel } from "@/lib/calculator/engine";
import { generateActionPlan } from "@/lib/calculator/action-plan";
import { generateDiagnostics } from "@/lib/calculator/diagnostics";
import { analyzeSalesCycle } from "@/lib/calculator/sales-cycle";
import { formatSalesPlanText } from "@/lib/client/report-export";
import { suggestRequirementCategories } from "@/lib/requirements/category-suggestions";
import { REQUIREMENT_CATEGORIES } from "@/types/requirements";
import type {
  CalculatorInput,
  CalculatorResult,
  CapacityResult,
  StageComparison,
} from "@/types/calculator";

const BASE_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "total",
  targetRevenue: 500_000,
  currentExpectedRevenue: 100_000,
  averageDealValue: 20_000,
  assumptions: {
    contactToBookingRate: 10,
    meetingAttendanceRate: 75,
    qualificationRate: 25,
    opportunityWinRate: 25,
  },
  businessContext: {
    salesCycleDays: 120,
    salesTeamSize: 2,
    repCapacityPerPeriod: 50,
    currentComparisonConfirmed: true,
    targetAssumptions: {
      contactToBookingRate: 15,
      meetingAttendanceRate: 85,
      qualificationRate: 45,
      opportunityWinRate: 35,
    },
  },
};

const BASE_RESULT: CalculatorResult = {
  status: "VALID",
  mode: "total",
  currency: "USD",
  planningPeriod: "quarterly",
  targetRevenue: 500_000,
  currentExpectedRevenue: 100_000,
  revenueGap: 400_000,
  relevantRevenue: 500_000,
  attainmentPercentage: 20,
  nominalQualifiedPipelineValue: 2_000_000,
  overallConversionRate: 0.46875,
  requiredFunnel: {
    wonDeals: 25,
    qualifiedOpportunities: 100,
    attendedMeetings: 400,
    bookedMeetings: 534,
    prospects: 5340,
  },
  stages: [],
  diagnostics: [],
  planningDisclaimer: "Planning estimate only.",
};

const BASE_COMPARISON: StageComparison[] = [
  {
    stage: "prospects",
    label: "Prospects",
    current: 1500,
    required: 5340,
    absoluteGap: 3840,
    additionalNeeded: 3840,
    achievementPercentage: 28.09,
    status: "AVAILABLE",
  },
  {
    stage: "bookedMeetings",
    label: "Booked Meetings",
    current: 150,
    required: 534,
    absoluteGap: 384,
    additionalNeeded: 384,
    achievementPercentage: 28.09,
    status: "AVAILABLE",
  },
];

const BASE_CAPACITY: CapacityResult = {
  teamSize: 2,
  prospectsPerRep: 2670,
  bookedMeetingsPerRep: 267,
  attendedMeetingsPerRep: 200,
  qualifiedOpportunitiesPerRep: 50,
  reportedCapacityPerRep: 50,
  additionalCapacityNeeded: 434,
  requiredTeamSizeAtSuppliedProductivity: 11,
  status: "AVAILABLE",
};

describe("Sales Cycle, Diagnostics, Action Plan & Category Suggestions", () => {
  it("analyzes sales cycle against 30/90/365 horizon without claiming exact close dates", () => {
    const cycle = analyzeSalesCycle(BASE_INPUT);
    expect(cycle.status).toBe("AVAILABLE");
    expect(cycle.planningHorizonDays).toBe(90);
    expect(cycle.exceedsHorizon).toBe(true);
    expect(cycle.distinctions.length).toBeGreaterThanOrEqual(3);
    expect(cycle.distinctions.join(" ")).toMatch(/cannot predict precise close dates/i);

    const missingCycle = analyzeSalesCycle({
      ...BASE_INPUT,
      businessContext: undefined,
    });
    expect(missingCycle.status).toBe("UNAVAILABLE");
    expect(missingCycle.salesCycleDays).toBeNull();
  });

  it("never invents industry benchmarks when targetAssumptions are omitted", () => {
    const inputWithoutTargets: CalculatorInput = {
      ...BASE_INPUT,
      businessContext: {
        ...BASE_INPUT.businessContext,
        targetAssumptions: undefined,
      },
    };
    const salesCycle = analyzeSalesCycle(inputWithoutTargets);
    const diagnostics = generateDiagnostics({
      input: inputWithoutTargets,
      result: BASE_RESULT,
      comparison: BASE_COMPARISON,
      capacity: BASE_CAPACITY,
      salesCycle,
    });

    const categories = diagnostics.map((d) => d.category);
    expect(categories).not.toContain("BOOKING_CONVERSION_GAP");
    expect(categories).not.toContain("ATTENDANCE_CONVERSION_GAP");
    expect(categories).not.toContain("QUALIFICATION_CONVERSION_GAP");
    expect(categories).not.toContain("OPPORTUNITY_WIN_RATE_GAP");
    expect(categories).toContain("INSUFFICIENT_DATA");
  });

  it("detects conversion gaps, volume shortfalls, deal value pressure, capacity, and timing risk", () => {
    const salesCycle = analyzeSalesCycle(BASE_INPUT);
    const diagnostics = generateDiagnostics({
      input: BASE_INPUT,
      result: BASE_RESULT,
      comparison: BASE_COMPARISON,
      capacity: BASE_CAPACITY,
      salesCycle,
    });

    const categories = diagnostics.map((d) => d.category);
    expect(categories).toContain("INSUFFICIENT_PROSPECT_VOLUME");
    expect(categories).toContain("INSUFFICIENT_MEETING_VOLUME");
    expect(categories).toContain("BOOKING_CONVERSION_GAP");
    expect(categories).toContain("ATTENDANCE_CONVERSION_GAP");
    expect(categories).toContain("QUALIFICATION_CONVERSION_GAP");
    expect(categories).toContain("OPPORTUNITY_WIN_RATE_GAP");
    expect(categories).toContain("LOW_DEAL_VALUE_RELATIVE_TO_TARGET");
    expect(categories).toContain("CAPACITY_CONSTRAINT");
    expect(categories).toContain("SALES_CYCLE_TIMING_RISK");

    const actionPlan = generateActionPlan(diagnostics, BASE_RESULT);
    expect(actionPlan.length).toBe(diagnostics.length);
    expect(actionPlan[0]?.priority).toBe(1);
    expect(actionPlan.every((item) => item.relatedDiagnosticId.length > 0)).toBe(true);

    const suggestions = suggestRequirementCategories(diagnostics);
    expect(suggestions.length).toBeGreaterThan(0);
    for (const s of suggestions) {
      expect(REQUIREMENT_CATEGORIES).toContain(s.category);
    }
  });

  it("emits TARGET_ALREADY_ACHIEVED when gap mode has zero revenue gap", () => {
    const gapInput: CalculatorInput = {
      ...BASE_INPUT,
      mode: "gap",
      targetRevenue: 200_000,
      currentExpectedRevenue: 250_000,
    };
    const gapResult: CalculatorResult = {
      ...BASE_RESULT,
      mode: "gap",
      targetRevenue: 200_000,
      currentExpectedRevenue: 250_000,
      revenueGap: 0,
      relevantRevenue: 0,
      attainmentPercentage: 125,
      requiredFunnel: {
        wonDeals: 0,
        qualifiedOpportunities: 0,
        attendedMeetings: 0,
        bookedMeetings: 0,
        prospects: 0,
      },
    };
    const diagnostics = generateDiagnostics({
      input: gapInput,
      result: gapResult,
      comparison: [],
      capacity: { ...BASE_CAPACITY, status: "UNAVAILABLE" },
      salesCycle: analyzeSalesCycle(gapInput),
    });

    expect(diagnostics.some((d) => d.category === "TARGET_ALREADY_ACHIEVED")).toBe(true);

    const actionPlan = generateActionPlan(diagnostics, gapResult);
    const achievedAction = actionPlan.find(
      (item) => item.relatedDiagnosticId === "diag-target-already-achieved"
    );
    expect(achievedAction).toBeDefined();
    expect(achievedAction?.suggestedNextStep).toMatch(/0 incremental booked meetings/i);
  });

  it("distinguishes Observed Performance Bottleneck vs Modeled Improvement Opportunity", () => {
    const modeledDiagnostics = generateDiagnostics({
      input: {
        ...BASE_INPUT,
        businessContext: {
          ...BASE_INPUT.businessContext,
          historicalCohortConfirmed: false,
        },
      },
      result: BASE_RESULT,
      comparison: BASE_COMPARISON,
      capacity: BASE_CAPACITY,
      salesCycle: analyzeSalesCycle(BASE_INPUT),
    });

    const prospectShortfall = modeledDiagnostics.find(
      (d) => d.category === "INSUFFICIENT_PROSPECT_VOLUME"
    );
    const qualGap = modeledDiagnostics.find((d) => d.category === "QUALIFICATION_CONVERSION_GAP");
    expect(prospectShortfall?.baselineOrComparison).toContain("Observed Performance Bottleneck");
    expect(qualGap?.baselineOrComparison).toContain("Modeled Improvement Opportunity");

    const observedDiagnostics = generateDiagnostics({
      input: {
        ...BASE_INPUT,
        businessContext: {
          ...BASE_INPUT.businessContext,
          historicalCohortConfirmed: true,
        },
      },
      result: BASE_RESULT,
      comparison: BASE_COMPARISON,
      capacity: BASE_CAPACITY,
      salesCycle: analyzeSalesCycle(BASE_INPUT),
    });
    const observedQualGap = observedDiagnostics.find(
      (d) => d.category === "QUALIFICATION_CONVERSION_GAP"
    );
    expect(observedQualGap?.baselineOrComparison).toContain("Observed Performance Bottleneck");

    const unconfirmedDiagnostics = generateDiagnostics({
      input: {
        ...BASE_INPUT,
        businessContext: {
          salesCycleDays: 120,
          currentComparisonConfirmed: false,
          targetAssumptions: undefined,
        },
      },
      result: BASE_RESULT,
      comparison: [],
      capacity: { ...BASE_CAPACITY, status: "UNAVAILABLE" },
      salesCycle: analyzeSalesCycle(BASE_INPUT),
    });
    const insufficient = unconfirmedDiagnostics.find((d) => d.category === "INSUFFICIENT_DATA");
    expect(insufficient?.explanation).toMatch(/observed performance bottlenecks cannot/i);
  });

  it("updates action-plan quantities dynamically when calculator inputs change", () => {
    const lowTargetAnalysis = analyzeFunnel({
      ...BASE_INPUT,
      mode: "gap",
      targetRevenue: 300_000,
      currentExpectedRevenue: 100_000,
      averageDealValue: 20_000,
    });
    const highTargetAnalysis = analyzeFunnel({
      ...BASE_INPUT,
      mode: "gap",
      targetRevenue: 600_000,
      currentExpectedRevenue: 100_000,
      averageDealValue: 20_000,
    });

    const lowStep = lowTargetAnalysis.actionPlan.map((a) => a.suggestedNextStep).join(" ");
    const highStep = highTargetAnalysis.actionPlan.map((a) => a.suggestedNextStep).join(" ");

    expect(lowStep).toContain(
      `${lowTargetAnalysis.incrementalGap.requiredFunnel.bookedMeetings.toLocaleString("en-US")} booked meetings`
    );
    expect(highStep).toContain(
      `${highTargetAnalysis.incrementalGap.requiredFunnel.bookedMeetings.toLocaleString("en-US")} booked meetings`
    );
    expect(lowTargetAnalysis.incrementalGap.requiredFunnel.bookedMeetings).not.toBe(
      highTargetAnalysis.incrementalGap.requiredFunnel.bookedMeetings
    );
  });

  it("formats Case B and Case C reports with live numbers, economics/capacity, and generated-on date", () => {
    const todayIso = new Date().toISOString().slice(0, 10);

    const caseBInput: CalculatorInput = {
      currency: "GBP",
      planningPeriod: "monthly",
      revenueMeasurement: "booked_arr",
      mode: "gap",
      targetRevenue: 120_000,
      currentExpectedRevenue: 40_000,
      averageDealValue: 10_000,
      assumptions: {
        contactToBookingRate: 10,
        meetingAttendanceRate: 80,
        qualificationRate: 50,
        opportunityWinRate: 25,
      },
      economics: {
        acquisitionSpend: 16_000,
        grossMarginRate: 70,
      },
      businessContext: {
        salesTeamSize: 4,
        repCapacityPerPeriod: 25,
        salesCycleDays: 45,
      },
    };
    const caseBAnalysis = analyzeFunnel(caseBInput);
    const caseBReport = formatSalesPlanText(caseBAnalysis, caseBInput);

    expect(caseBReport).toContain(`Generated On: ${todayIso}`);
    expect(caseBReport).toContain("Currency: GBP");
    expect(caseBReport).toContain("Reporting Period: Monthly");
    expect(caseBReport).toContain("Revenue Measurement: Booked ARR");
    expect(caseBReport).toContain("Revenue Gap: £80,000");
    expect(caseBReport).toContain("Booked Meetings: 80");
    expect(caseBReport).toContain("Prospects / Accounts Contacted: 800");
    expect(caseBReport).toContain("Customer Acquisition Cost (CAC): £2,000");
    expect(caseBReport).toContain("Booked Meetings per Rep: 20");

    const caseCInput: CalculatorInput = {
      currency: "EUR",
      planningPeriod: "annual",
      revenueMeasurement: "recognized_revenue",
      mode: "total",
      targetRevenue: 1_000_000,
      currentExpectedRevenue: 200_000,
      averageDealValue: 50_000,
      assumptions: {
        contactToBookingRate: 5,
        meetingAttendanceRate: 80,
        qualificationRate: 50,
        opportunityWinRate: 25,
      },
    };
    const caseCAnalysis = analyzeFunnel(caseCInput);
    const caseCReport = formatSalesPlanText(caseCAnalysis, caseCInput);

    expect(caseCReport).toContain(`Generated On: ${todayIso}`);
    expect(caseCReport).toContain("Currency: EUR");
    expect(caseCReport).toContain("Reporting Period: Annual");
    expect(caseCReport).toContain("Revenue Measurement: Recognized Revenue");
    expect(caseCReport).toContain("Won Deals: 20");
    expect(caseCReport).toContain("Booked Meetings: 200");
    expect(caseCReport).toContain("Customer Acquisition Cost (CAC): Additional input required");
  });
});
