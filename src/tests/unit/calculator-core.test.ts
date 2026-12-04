import { describe, expect, it } from "vitest";
import {
  CALCULATION_VERSION,
  PLANNING_DISCLAIMER,
  PLANNING_HORIZON_DAYS,
  STAGE_LABELS,
  TOOL_ID,
} from "@/lib/calculator/constants";
import {
  ceilActivity,
  percentageToDecimal,
  safeDivide,
  validateCalculatorInput,
} from "@/lib/calculator/conversions";
import {
  CalculatorValidationError,
  INVALID_INPUT,
  NEGATIVE_VALUE,
  UNSAFE_NUMBER,
} from "@/lib/calculator/errors";
import { formatCurrency, formatInteger, formatPercentage } from "@/lib/calculator/formatters";
import { calculateBothModes, calculateFunnelForMode } from "@/lib/calculator/funnel";
import { calculateRevenueSummary } from "@/lib/calculator/revenue";
import type { CalculatorInput } from "@/types/calculator";

const SECTION_11_INPUT: CalculatorInput = {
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

describe("calculator constants & conversions", () => {
  it("exposes expected metadata constants", () => {
    expect(TOOL_ID).toBe("JAS-TOOL-001");
    expect(CALCULATION_VERSION).toBe("1.0.0");
    expect(PLANNING_HORIZON_DAYS).toEqual({
      monthly: 30,
      quarterly: 90,
      annual: 365,
    });
    expect(PLANNING_DISCLAIMER.toLowerCase()).toContain("planning");
    expect(STAGE_LABELS.wonDeals).toBe("Won Deals");
  });

  it("converts percentages to decimals without float drift", () => {
    expect(percentageToDecimal(10)).toBe(0.1);
    expect(percentageToDecimal(0.4)).toBe(0.004);
    expect(percentageToDecimal(0)).toBe(0);
    expect(percentageToDecimal(100)).toBe(1);
  });

  it("performs safe division and returns null on zero or non-finite denominators", () => {
    expect(safeDivide(100, 0)).toBeNull();
    expect(safeDivide(100, Number.NaN)).toBeNull();
    expect(safeDivide(Number.POSITIVE_INFINITY, 10)).toBeNull();
    expect(safeDivide(0, 10)).toBe(0);
    expect(safeDivide(50, 200)).toBe(0.25);
  });

  it("rounds activity counts upward while absorbing floating-point epsilon", () => {
    expect(ceilActivity(150.00000000000003)).toBe(150);
    expect(ceilActivity(125 / 0.8)).toBe(157);
    expect(ceilActivity(0)).toBe(0);
    expect(ceilActivity(-5)).toBe(0);
    expect(ceilActivity(10.0001)).toBe(11);
  });

  it("validates calculator input and throws typed errors on invalid payloads", () => {
    expect(validateCalculatorInput(SECTION_11_INPUT)).toEqual(SECTION_11_INPUT);

    expect(() => validateCalculatorInput({ ...SECTION_11_INPUT, targetRevenue: -10 })).toThrowError(
      CalculatorValidationError
    );

    try {
      validateCalculatorInput({ ...SECTION_11_INPUT, targetRevenue: -10 });
    } catch (err) {
      expect(err).toBeInstanceOf(CalculatorValidationError);
      expect((err as CalculatorValidationError).code).toBe(NEGATIVE_VALUE);
    }

    try {
      validateCalculatorInput({
        ...SECTION_11_INPUT,
        targetRevenue: Number.POSITIVE_INFINITY,
      });
    } catch (err) {
      expect(err).toBeInstanceOf(CalculatorValidationError);
      expect((err as CalculatorValidationError).code).toBe(UNSAFE_NUMBER);
    }

    try {
      validateCalculatorInput({ ...SECTION_11_INPUT, currency: "JPY" });
    } catch (err) {
      expect(err).toBeInstanceOf(CalculatorValidationError);
      expect((err as CalculatorValidationError).code).toBe(INVALID_INPUT);
    }
  });
});

describe("revenue summary & Section 11 reference case", () => {
  it("computes Section 11 revenue summary accurately", () => {
    const summary = calculateRevenueSummary(SECTION_11_INPUT);
    expect(summary).toEqual({
      targetRevenue: 100_000,
      currentExpectedRevenue: 40_000,
      revenueGap: 60_000,
      revenueSurplus: 0,
      attainmentPercentage: 40,
      attainmentStatus: "AVAILABLE",
      requiredTotalDeals: 10,
      additionalDealsRequired: 6,
    });
  });

  it("handles zero target revenue and surplus scenarios", () => {
    const zeroTarget = calculateRevenueSummary({
      ...SECTION_11_INPUT,
      targetRevenue: 0,
      currentExpectedRevenue: 0,
      averageDealValue: 0,
    });
    expect(zeroTarget.attainmentPercentage).toBeNull();
    expect(zeroTarget.attainmentStatus).toBe("UNAVAILABLE");
    expect(zeroTarget.requiredTotalDeals).toBe(0);
    expect(zeroTarget.additionalDealsRequired).toBe(0);

    const surplus = calculateRevenueSummary({
      ...SECTION_11_INPUT,
      targetRevenue: 50_000,
      currentExpectedRevenue: 75_000,
    });
    expect(surplus.revenueGap).toBe(0);
    expect(surplus.revenueSurplus).toBe(25_000);
    expect(surplus.attainmentPercentage).toBe(150);
    expect(surplus.additionalDealsRequired).toBe(0);
  });

  it("matches Section 11 reference case for both Total Target and Incremental Gap modes", () => {
    const { totalTarget, incrementalGap } = calculateBothModes(SECTION_11_INPUT);

    expect(totalTarget.status).toBe("VALID");
    expect(totalTarget.relevantRevenue).toBe(100_000);
    expect(totalTarget.requiredFunnel).toEqual({
      wonDeals: 10,
      qualifiedOpportunities: 50,
      attendedMeetings: 200,
      bookedMeetings: 250,
      prospects: 2500,
    });
    expect(totalTarget.nominalQualifiedPipelineValue).toBe(500_000);
    expect(totalTarget.overallConversionRate).toBe(0.4);
    expect(totalTarget.attainmentPercentage).toBe(40);

    expect(incrementalGap.status).toBe("VALID");
    expect(incrementalGap.revenueGap).toBe(60_000);
    expect(incrementalGap.relevantRevenue).toBe(60_000);
    expect(incrementalGap.requiredFunnel).toEqual({
      wonDeals: 6,
      qualifiedOpportunities: 30,
      attendedMeetings: 120,
      bookedMeetings: 150,
      prospects: 1500,
    });
    expect(incrementalGap.nominalQualifiedPipelineValue).toBe(300_000);
    expect(incrementalGap.overallConversionRate).toBe(0.4);
    expect(incrementalGap.attainmentPercentage).toBe(40);
  });
});

describe("funnel edge cases & invariants", () => {
  it("returns VALID with zero counts when relevantRevenue is 0 even if rates/deal value are 0", () => {
    const result = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      mode: "total",
      targetRevenue: 0,
      currentExpectedRevenue: 0,
      averageDealValue: 0,
      assumptions: {
        contactToBookingRate: 0,
        meetingAttendanceRate: 0,
        qualificationRate: 0,
        opportunityWinRate: 0,
      },
    });
    expect(result.status).toBe("VALID");
    expect(result.nominalQualifiedPipelineValue).toBe(0);
    expect(result.requiredFunnel).toEqual({
      prospects: 0,
      bookedMeetings: 0,
      attendedMeetings: 0,
      qualifiedOpportunities: 0,
      wonDeals: 0,
    });
  });

  it("returns UNAVAILABLE when averageDealValue is 0 and relevantRevenue > 0", () => {
    const result = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      averageDealValue: 0,
    });
    expect(result.status).toBe("UNAVAILABLE");
    expect(result.statusReason).toBeDefined();
  });

  it("returns IMPOSSIBLE and names zero conversion rates when any rate is 0", () => {
    const result = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      assumptions: {
        contactToBookingRate: 0,
        meetingAttendanceRate: 80,
        qualificationRate: 0,
        opportunityWinRate: 20,
      },
    });
    expect(result.status).toBe("IMPOSSIBLE");
    expect(result.statusReason).toContain("contactToBookingRate");
    expect(result.statusReason).toContain("qualificationRate");
  });

  it("preserves exact equality across stages when all rates are 100%", () => {
    const result = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      mode: "total",
      targetRevenue: 55_000,
      averageDealValue: 10_000,
      assumptions: {
        contactToBookingRate: 100,
        meetingAttendanceRate: 100,
        qualificationRate: 100,
        opportunityWinRate: 100,
      },
    });
    expect(result.status).toBe("VALID");
    expect(result.overallConversionRate).toBe(100);
    expect(result.requiredFunnel).toEqual({
      wonDeals: 6,
      qualifiedOpportunities: 6,
      attendedMeetings: 6,
      bookedMeetings: 6,
      prospects: 6,
    });
  });

  it("maintains monotonic stage invariants for fractional rates", () => {
    const result = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      mode: "total",
      targetRevenue: 123_456,
      averageDealValue: 7_500,
      assumptions: {
        contactToBookingRate: 7.5,
        meetingAttendanceRate: 66.7,
        qualificationRate: 33.3,
        opportunityWinRate: 18.5,
      },
    });
    expect(result.status).toBe("VALID");
    const f = result.requiredFunnel;
    expect(f.prospects).toBeGreaterThanOrEqual(f.bookedMeetings);
    expect(f.bookedMeetings).toBeGreaterThanOrEqual(f.attendedMeetings);
    expect(f.attendedMeetings).toBeGreaterThanOrEqual(f.qualifiedOpportunities);
    expect(f.qualifiedOpportunities).toBeGreaterThanOrEqual(f.wonDeals);
    expect(result.nominalQualifiedPipelineValue).toBe(f.qualifiedOpportunities * 7_500);
  });

  it("formats currency, percentage, and integer values cleanly", () => {
    expect(formatCurrency(100_000, "USD")).toBe("$100,000");
    expect(formatCurrency(null, "USD")).toBe("—");
    expect(formatPercentage(0.4, 1)).toBe("0.4%");
    expect(formatPercentage(null)).toBe("—");
    expect(formatInteger(2500)).toBe("2,500");
    expect(formatInteger(undefined)).toBe("—");
  });
});
