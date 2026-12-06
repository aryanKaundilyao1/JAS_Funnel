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
import { calculatorInputSchema, MAX_MONETARY_VALUE } from "@/lib/validation/calculator";
import type { CalculatorInput, FunnelCounts } from "@/types/calculator";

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

  it("handles IEEE 754 division precision cleanly in ceilActivity", () => {
    expect(ceilActivity(250 / percentageToDecimal(12))).toBe(2084);
    expect(ceilActivity(100 / percentageToDecimal(10))).toBe(1000);
    expect(ceilActivity(6 / percentageToDecimal(20))).toBe(30);
    expect(ceilActivity(8 / percentageToDecimal(25))).toBe(32);
    expect(ceilActivity(6 / percentageToDecimal(15))).toBe(40);
    expect(ceilActivity(120 / percentageToDecimal(12))).toBe(1000);
    expect(ceilActivity(57 / percentageToDecimal(57))).toBe(100);
  });

  it("covers Section 12 edge cases: equal/surplus revenue, small/decimal rates, large revenue, and schema rejections", () => {
    // expected == target
    const equalRev = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      mode: "gap",
      targetRevenue: 100_000,
      currentExpectedRevenue: 100_000,
    });
    expect(equalRev.status).toBe("VALID");
    expect(equalRev.revenueGap).toBe(0);
    expect(equalRev.attainmentPercentage).toBe(100);
    expect(equalRev.requiredFunnel.wonDeals).toBe(0);

    // expected > target (uncapped attainment)
    const surplusRev = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      mode: "gap",
      targetRevenue: 80_000,
      currentExpectedRevenue: 120_000,
    });
    expect(surplusRev.status).toBe("VALID");
    expect(surplusRev.revenueGap).toBe(0);
    expect(surplusRev.attainmentPercentage).toBe(150);
    expect(surplusRev.requiredFunnel.prospects).toBe(0);

    // 0.1% small rates and decimal rates
    const smallRates = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      mode: "total",
      targetRevenue: 10_000,
      averageDealValue: 10_000,
      assumptions: {
        contactToBookingRate: 0.1,
        meetingAttendanceRate: 50.5,
        qualificationRate: 25.25,
        opportunityWinRate: 100,
      },
    });
    expect(smallRates.status).toBe("VALID");
    expect(smallRates.requiredFunnel.wonDeals).toBe(1);
    expect(smallRates.requiredFunnel.qualifiedOpportunities).toBe(1);
    expect(smallRates.requiredFunnel.attendedMeetings).toBe(4); // ceil(1 / 0.2525)
    expect(smallRates.requiredFunnel.bookedMeetings).toBe(8); // ceil(4 / 0.505)
    expect(smallRates.requiredFunnel.prospects).toBe(8000); // ceil(8 / 0.001)

    // Large revenue
    const largeRev = calculateFunnelForMode({
      ...SECTION_11_INPUT,
      mode: "total",
      targetRevenue: 1_000_000_000,
      averageDealValue: 100_000,
    });
    expect(largeRev.status).toBe("VALID");
    expect(largeRev.requiredFunnel.wonDeals).toBe(10_000);
    expect(Number.isFinite(largeRev.requiredFunnel.prospects)).toBe(true);

    // Schema rejections: negative, NaN, Infinity, >100% rate, >MAX_MONETARY_VALUE
    expect(
      calculatorInputSchema.safeParse({ ...SECTION_11_INPUT, targetRevenue: -1 }).success
    ).toBe(false);
    expect(
      calculatorInputSchema.safeParse({ ...SECTION_11_INPUT, averageDealValue: Number.NaN }).success
    ).toBe(false);
    expect(
      calculatorInputSchema.safeParse({
        ...SECTION_11_INPUT,
        currentExpectedRevenue: Number.POSITIVE_INFINITY,
      }).success
    ).toBe(false);
    expect(
      calculatorInputSchema.safeParse({
        ...SECTION_11_INPUT,
        targetRevenue: MAX_MONETARY_VALUE + 1,
      }).success
    ).toBe(false);
    expect(
      calculatorInputSchema.safeParse({
        ...SECTION_11_INPUT,
        assumptions: { ...SECTION_11_INPUT.assumptions, opportunityWinRate: 100.1 },
      }).success
    ).toBe(false);
  });
});

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function expectFunnelLessOrEqual(a: FunnelCounts, b: FunnelCounts): void {
  expect(a.wonDeals).toBeLessThanOrEqual(b.wonDeals);
  expect(a.qualifiedOpportunities).toBeLessThanOrEqual(b.qualifiedOpportunities);
  expect(a.attendedMeetings).toBeLessThanOrEqual(b.attendedMeetings);
  expect(a.bookedMeetings).toBeLessThanOrEqual(b.bookedMeetings);
  expect(a.prospects).toBeLessThanOrEqual(b.prospects);
}

describe("Section 11 randomized property & invariant tests (60 deterministic seeds)", () => {
  it("satisfies stage ordering, gap <= total, and monotonicity invariants across 60 seeded inputs", () => {
    const rng = createSeededRng(20261206);

    for (let i = 0; i < 60; i++) {
      const targetRevenue = Math.round((10_000 + rng() * 2_000_000) * 100) / 100;
      const currentExpectedRevenue = Math.round(rng() * targetRevenue * 1.2 * 100) / 100;
      const averageDealValue = Math.round((1_000 + rng() * 100_000) * 100) / 100;
      const contactToBookingRate = Math.round((1 + rng() * 99) * 100) / 100;
      const meetingAttendanceRate = Math.round((5 + rng() * 95) * 100) / 100;
      const qualificationRate = Math.round((5 + rng() * 95) * 100) / 100;
      const opportunityWinRate = Math.round((5 + rng() * 95) * 100) / 100;

      const input: CalculatorInput = {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "gap",
        targetRevenue,
        currentExpectedRevenue,
        averageDealValue,
        assumptions: {
          contactToBookingRate,
          meetingAttendanceRate,
          qualificationRate,
          opportunityWinRate,
        },
      };

      const { totalTarget, incrementalGap } = calculateBothModes(input);
      expect(totalTarget.status).toBe("VALID");
      expect(incrementalGap.status).toBe("VALID");

      // Invariant 1: gap <= total at every stage
      expectFunnelLessOrEqual(incrementalGap.requiredFunnel, totalTarget.requiredFunnel);

      // Invariant 2: P >= B >= A >= Q >= D in both modes
      for (const funnel of [totalTarget.requiredFunnel, incrementalGap.requiredFunnel]) {
        expect(funnel.prospects).toBeGreaterThanOrEqual(funnel.bookedMeetings);
        expect(funnel.bookedMeetings).toBeGreaterThanOrEqual(funnel.attendedMeetings);
        expect(funnel.attendedMeetings).toBeGreaterThanOrEqual(funnel.qualifiedOpportunities);
        expect(funnel.qualifiedOpportunities).toBeGreaterThanOrEqual(funnel.wonDeals);
      }

      // Invariant 3: Monotonicity in revenue (higher targetRevenue never reduces required funnel)
      const higherRev = calculateFunnelForMode(
        { ...input, targetRevenue: targetRevenue + 25_000 },
        "total"
      );
      expectFunnelLessOrEqual(totalTarget.requiredFunnel, higherRev.requiredFunnel);

      // Invariant 4: Inverse monotonicity in deal value
      const higherDeal = calculateFunnelForMode(
        { ...input, averageDealValue: averageDealValue * 1.5 },
        "total"
      );
      expectFunnelLessOrEqual(higherDeal.requiredFunnel, totalTarget.requiredFunnel);

      // Invariant 5: Inverse monotonicity in conversion rates
      const higherRate = calculateFunnelForMode(
        {
          ...input,
          assumptions: {
            ...input.assumptions,
            qualificationRate: Math.min(100, qualificationRate + 10),
          },
        },
        "total"
      );
      expectFunnelLessOrEqual(higherRate.requiredFunnel, totalTarget.requiredFunnel);
    }
  });
});
