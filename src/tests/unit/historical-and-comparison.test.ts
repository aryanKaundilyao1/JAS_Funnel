import { describe, expect, it } from "vitest";
import { compareCurrentVsRequired } from "@/lib/calculator/comparison";
import { calculateHistoricalAnalytics } from "@/lib/calculator/historical";
import type { CalculatorInput, FunnelCounts } from "@/types/calculator";

const BASE_INPUT: CalculatorInput = {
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
  currentActivity: {
    prospects: 1000,
    bookedMeetings: 100,
    attendedMeetings: 80,
    qualifiedOpportunities: 20,
    wonDeals: 4,
  },
  extendedActivity: {
    repliesReceived: 200,
    positiveReplies: 50,
    proposalsSent: 10,
  },
};

describe("calculateHistoricalAnalytics", () => {
  it("computes all 9 historical metrics when cohort inputs are valid", () => {
    const analytics = calculateHistoricalAnalytics({
      ...BASE_INPUT,
      businessContext: { historicalCohortConfirmed: true },
    });

    expect(analytics.isCohortConfirmed).toBe(true);
    expect(analytics.hasIncompatibleRatios).toBe(false);
    expect(analytics.metrics).toHaveLength(9);

    const byKey = Object.fromEntries(analytics.metrics.map((m) => [m.key, m]));
    expect(byKey.replyRate?.rate).toBe(0.2);
    expect(byKey.positiveReplyRate?.rate).toBe(0.25);
    expect(byKey.contactToBookingRate?.rate).toBe(0.1);
    expect(byKey.attendanceRate?.rate).toBe(0.8);
    expect(byKey.qualificationRate?.rate).toBe(0.25);
    expect(byKey.proposalConversionRate?.rate).toBe(0.5);
    expect(byKey.proposalWinRate?.rate).toBe(0.4);
    expect(byKey.opportunityWinRate?.rate).toBe(0.2);
    expect(byKey.overallProspectToDealRate?.rate).toBe(0.004);
  });

  it("marks zero denominator as UNAVAILABLE with null rate (never 0)", () => {
    const analytics = calculateHistoricalAnalytics({
      ...BASE_INPUT,
      currentActivity: {
        ...BASE_INPUT.currentActivity,
        bookedMeetings: 0,
      },
    });
    const attendance = analytics.metrics.find((m) => m.key === "attendanceRate");
    expect(attendance?.status).toBe("UNAVAILABLE");
    expect(attendance?.rate).toBeNull();
  });

  it("marks ratio > 1.0 as INCOMPATIBLE without clamping", () => {
    const analytics = calculateHistoricalAnalytics({
      ...BASE_INPUT,
      currentActivity: {
        ...BASE_INPUT.currentActivity,
        attendedMeetings: 120,
        bookedMeetings: 100,
      },
    });
    expect(analytics.hasIncompatibleRatios).toBe(true);
    const attendance = analytics.metrics.find((m) => m.key === "attendanceRate");
    expect(attendance?.status).toBe("INCOMPATIBLE");
    expect(attendance?.rate).toBe(1.2);
    expect(attendance?.warnings.length).toBeGreaterThan(0);
  });
});

describe("compareCurrentVsRequired", () => {
  const REQUIRED: FunnelCounts = {
    prospects: 1500,
    bookedMeetings: 150,
    attendedMeetings: 120,
    qualifiedOpportunities: 30,
    wonDeals: 6,
  };

  it("marks comparison as INCOMPATIBLE when currentComparisonConfirmed is not true", () => {
    const comparison = compareCurrentVsRequired(BASE_INPUT, REQUIRED);
    expect(comparison).toHaveLength(5);
    for (const item of comparison) {
      expect(item.status).toBe("INCOMPATIBLE");
      expect(item.additionalNeeded).toBeNull();
      expect(item.warning).toBeDefined();
    }
  });

  it("computes gaps and clamps additionalNeeded at 0 when current exceeds required", () => {
    const comparison = compareCurrentVsRequired(
      {
        ...BASE_INPUT,
        currentActivity: {
          prospects: 2000,
          bookedMeetings: 150,
          attendedMeetings: 100,
          qualifiedOpportunities: 20,
        },
        businessContext: { currentComparisonConfirmed: true },
      },
      REQUIRED
    );

    const byStage = Object.fromEntries(comparison.map((c) => [c.stage, c]));
    expect(byStage.prospects?.status).toBe("AVAILABLE");
    expect(byStage.prospects?.absoluteGap).toBe(-500);
    expect(byStage.prospects?.additionalNeeded).toBe(0);

    expect(byStage.bookedMeetings?.additionalNeeded).toBe(0);
    expect(byStage.bookedMeetings?.achievementPercentage).toBe(100);

    expect(byStage.attendedMeetings?.additionalNeeded).toBe(20);
    expect(byStage.wonDeals?.status).toBe("UNAVAILABLE");
    expect(byStage.wonDeals?.additionalNeeded).toBeNull();
  });
});
