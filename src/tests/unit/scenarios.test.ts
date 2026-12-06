import { describe, expect, it } from "vitest";
import { resetScenario, simulateScenario, simulateScenarios } from "@/lib/calculator/scenarios";
import type { CalculatorInput } from "@/types/calculator";

/**
 * Section 15 Reference Case:
 * Target = 500,000, Avg Deal Value = 25,000 -> 20 won deals
 * Win = 40% -> Q = 50
 * Baseline Qual = 25% -> A = 200; Attendance = 80% -> B = 250; Booking = 10% -> P = 2500
 * Improved Qual = 40% -> Q = 50, A = 125, B = 157, P = 1570
 * Booked meetings reduction = 250 - 157 = 93 meetings (37.2%)
 */
const REFERENCE_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "total",
  targetRevenue: 500_000,
  currentExpectedRevenue: 150_000,
  averageDealValue: 25_000,
  assumptions: {
    contactToBookingRate: 10,
    meetingAttendanceRate: 80,
    qualificationRate: 25,
    opportunityWinRate: 40,
  },
};

describe("Scenario Simulation Engine", () => {
  it("matches Section 15 acceptance case (25% -> 40% qualification rate)", () => {
    const baseline = resetScenario(REFERENCE_INPUT);
    expect(baseline.totalTargetResult.requiredFunnel).toEqual({
      wonDeals: 20,
      qualifiedOpportunities: 50,
      attendedMeetings: 200,
      bookedMeetings: 250,
      prospects: 2500,
    });
    expect(baseline.deltaFromBaseline).toBeNull();

    const improved = simulateScenario(REFERENCE_INPUT, {
      id: "qual-40",
      type: "IMPROVED_CONVERSION",
      label: "Improve qualification to 40%",
      overrides: {
        assumptions: {
          qualificationRate: 40,
        },
      },
    });

    expect(improved.totalTargetResult.requiredFunnel).toEqual({
      wonDeals: 20,
      qualifiedOpportunities: 50,
      attendedMeetings: 125,
      bookedMeetings: 157,
      prospects: 1570,
    });

    expect(improved.deltaFromBaseline).not.toBeNull();
    expect(improved.deltaFromBaseline?.dealsDelta).toBe(0);
    expect(improved.deltaFromBaseline?.qualifiedOpportunitiesDelta).toBe(0);
    expect(improved.deltaFromBaseline?.attendedMeetingsDelta).toBe(-75);
    expect(improved.deltaFromBaseline?.bookedMeetingsDelta).toBe(-93);
    expect(improved.deltaFromBaseline?.prospectsDelta).toBe(-930);
    expect(improved.deltaFromBaseline?.bookedMeetingsReductionPct).toBe(37.2);
  });

  it("never mutates the baseline CalculatorInput", () => {
    const snapshot = structuredClone(REFERENCE_INPUT);

    simulateScenarios(REFERENCE_INPUT, [
      {
        id: "s1",
        type: "IMPROVED_CONVERSION",
        label: "Higher win rate",
        overrides: { assumptions: { opportunityWinRate: 60 } },
      },
      {
        id: "s2",
        type: "IMPROVED_DEAL_VALUE",
        label: "Higher ACV",
        overrides: { averageDealValue: 50_000 },
      },
      {
        id: "s3",
        type: "INCREASED_OUTREACH",
        label: "More outreach",
        overrides: { prospectsCapacity: 3000 },
      },
    ]);

    expect(REFERENCE_INPUT).toEqual(snapshot);
  });

  it("produces forward-modeled estimates with disclaimer for INCREASED_OUTREACH", () => {
    const outreach = simulateScenario(REFERENCE_INPUT, {
      id: "outreach-3000",
      type: "INCREASED_OUTREACH",
      label: "3,000 prospects outreach",
      overrides: {
        prospectsCapacity: 3000,
      },
    });

    expect(outreach.forwardModeledOutcomes).toBeDefined();
    expect(outreach.forwardModeledOutcomes?.expectedBookedMeetings).toBe(300);
    expect(outreach.forwardModeledOutcomes?.expectedAttendedMeetings).toBe(240);
    expect(outreach.forwardModeledOutcomes?.expectedQualifiedOpportunities).toBe(60);
    expect(outreach.forwardModeledOutcomes?.expectedDeals).toBe(24);
    expect(outreach.forwardModeledOutcomes?.expectedRevenue).toBe(600_000);
    expect(outreach.forwardModeledOutcomes?.disclaimer).toMatch(/estimate/i);
  });

  it("models IMPROVED_DEAL_VALUE and CUSTOM scenarios cleanly", () => {
    const results = simulateScenarios(REFERENCE_INPUT, [
      {
        id: "acv-50k",
        type: "IMPROVED_DEAL_VALUE",
        label: "Double ACV",
        overrides: { averageDealValue: 50_000 },
      },
      {
        id: "custom",
        type: "CUSTOM",
        label: "Custom mix",
        overrides: {
          averageDealValue: 50_000,
          assumptions: { qualificationRate: 50 },
        },
      },
    ]);

    expect(results).toHaveLength(2);
    expect(results[0]?.totalTargetResult.requiredFunnel.wonDeals).toBe(10);
    expect(results[0]?.deltaFromBaseline?.dealsDelta).toBe(-10);
    expect(results[1]?.totalTargetResult.requiredFunnel.attendedMeetings).toBe(50);
  });

  it("matches Section 23 scenario acceptance tests on screenshot case (12%/80%/25%/20%)", () => {
    const screenshotInput: CalculatorInput = {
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

    // Booking 12% -> 15%: Booked 150, Original Prospects 1,250, Scenario Prospects 1,000, Reduction 250 (20%)
    const bookingScenario = simulateScenario(screenshotInput, {
      id: "booking-15",
      type: "IMPROVED_CONVERSION",
      label: "Booking 12% -> 15%",
      overrides: {
        assumptions: { contactToBookingRate: 15 },
      },
    });
    expect(bookingScenario.incrementalGapResult.requiredFunnel.bookedMeetings).toBe(150);
    expect(bookingScenario.incrementalGapResult.requiredFunnel.prospects).toBe(1000);
    expect(bookingScenario.deltaFromBaseline?.prospectsDelta).toBe(-250);
    expect(Math.abs(bookingScenario.deltaFromBaseline?.prospectsDelta ?? 0) / 1250).toBeCloseTo(
      0.2,
      6
    );

    // Qualification 25% -> 40%: Deals 6, Opps 30, Attended 75, Booked 94, Prospects 784,
    // Reduction in Booked 56, Reduction in Prospects 466
    const qualScenario = simulateScenario(screenshotInput, {
      id: "qual-40-screenshot",
      type: "IMPROVED_CONVERSION",
      label: "Qualification 25% -> 40%",
      overrides: {
        assumptions: { qualificationRate: 40 },
      },
    });
    expect(qualScenario.incrementalGapResult.requiredFunnel).toEqual({
      wonDeals: 6,
      qualifiedOpportunities: 30,
      attendedMeetings: 75,
      bookedMeetings: 94,
      prospects: 784,
    });
    expect(qualScenario.deltaFromBaseline?.bookedMeetingsDelta).toBe(-56);
    expect(qualScenario.deltaFromBaseline?.prospectsDelta).toBe(-466);
  });
});
