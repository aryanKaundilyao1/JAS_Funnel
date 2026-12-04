import { describe, expect, it } from "vitest";
import { calculateSalesCapacity } from "@/lib/calculator/capacity";
import { calculateSalesEconomics } from "@/lib/calculator/economics";
import { calculateFunnelForMode } from "@/lib/calculator/funnel";
import type { CalculatorInput } from "@/types/calculator";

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
};

describe("calculateSalesEconomics", () => {
  it("computes all economics metrics when spend, margin, and expectedCac are provided", () => {
    const input: CalculatorInput = {
      ...BASE_INPUT,
      economics: {
        acquisitionSpend: 12_000,
        grossMarginRate: 70,
        expectedCac: 2_500,
      },
    };
    const result = calculateFunnelForMode(input, "gap");
    const econ = calculateSalesEconomics(input, result);

    expect(econ.cac.status).toBe("AVAILABLE");
    expect(econ.cac.value).toBe(2_000); // 12,000 / 6 won deals
    expect(econ.costPerBookedMeeting.value).toBe(80); // 12,000 / 150
    expect(econ.costPerAttendedMeeting.value).toBe(100); // 12,000 / 120
    expect(econ.costPerQualifiedOpportunity.value).toBe(400); // 12,000 / 30
    expect(econ.grossProfitPerDeal.value).toBe(7_000); // 10,000 * 70%
    expect(econ.breakEvenAcquisitionCost.value).toBe(7_000);
    expect(econ.estimatedRequiredAcquisitionSpend.value).toBe(15_000); // 6 * 2,500
    expect(econ.additionalAcquisitionBudget.value).toBe(3_000); // 15,000 - 12,000
    expect(econ.nominalPipelineCoverage.value).toBe(5); // 300,000 / 60,000
  });

  it("marks missing inputs as UNAVAILABLE with explicit reasons and never fabricates LTV", () => {
    const result = calculateFunnelForMode(BASE_INPUT, "gap");
    const econ = calculateSalesEconomics(BASE_INPUT, result);

    expect(econ.cac.status).toBe("UNAVAILABLE");
    expect(econ.cac.reason).toBeDefined();
    expect(econ.grossProfitPerDeal.status).toBe("UNAVAILABLE");
    expect(econ.breakEvenAcquisitionCost.status).toBe("UNAVAILABLE");
    expect(econ.estimatedRequiredAcquisitionSpend.status).toBe("UNAVAILABLE");
    expect(econ.additionalAcquisitionBudget.status).toBe("UNAVAILABLE");
    expect(econ.nominalPipelineCoverage.status).toBe("AVAILABLE");
    expect(econ.nominalPipelineCoverage.value).toBe(5);
  });
});

describe("calculateSalesCapacity", () => {
  it("returns UNAVAILABLE when salesTeamSize is missing or zero", () => {
    const result = calculateFunnelForMode(BASE_INPUT, "gap");
    const missingTeam = calculateSalesCapacity(BASE_INPUT, result);
    expect(missingTeam.status).toBe("UNAVAILABLE");
    expect(missingTeam.prospectsPerRep).toBeNull();

    const zeroTeam = calculateSalesCapacity(
      { ...BASE_INPUT, businessContext: { salesTeamSize: 0 } },
      result
    );
    expect(zeroTeam.status).toBe("UNAVAILABLE");
  });

  it("computes per-rep workload without inventing capacity when repCapacityPerPeriod is omitted", () => {
    const input: CalculatorInput = {
      ...BASE_INPUT,
      businessContext: { salesTeamSize: 3 },
    };
    const result = calculateFunnelForMode(input, "gap");
    const capacity = calculateSalesCapacity(input, result);

    expect(capacity.status).toBe("AVAILABLE");
    expect(capacity.teamSize).toBe(3);
    expect(capacity.prospectsPerRep).toBe(500); // 1500 / 3
    expect(capacity.bookedMeetingsPerRep).toBe(50); // 150 / 3
    expect(capacity.attendedMeetingsPerRep).toBe(40); // 120 / 3
    expect(capacity.qualifiedOpportunitiesPerRep).toBe(10); // 30 / 3
    expect(capacity.additionalCapacityNeeded).toBeNull();
    expect(capacity.requiredTeamSizeAtSuppliedProductivity).toBeNull();
  });

  it("computes additionalCapacityNeeded and requiredTeamSizeAtSuppliedProductivity when repCapacityPerPeriod > 0", () => {
    const input: CalculatorInput = {
      ...BASE_INPUT,
      businessContext: {
        salesTeamSize: 3,
        repCapacityPerPeriod: 35,
      },
    };
    const result = calculateFunnelForMode(input, "gap");
    const capacity = calculateSalesCapacity(input, result);

    expect(capacity.status).toBe("AVAILABLE");
    expect(capacity.additionalCapacityNeeded).toBe(45); // 150 - (3 * 35)
    expect(capacity.requiredTeamSizeAtSuppliedProductivity).toBe(5); // ceil(150 / 35)
  });
});
