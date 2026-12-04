import type { CalculatorInput, CalculatorResult, CapacityResult } from "@/types/calculator";
import { ceilActivity, safeDivide } from "./conversions";

/**
 * Computes per-rep funnel workload and compares against user-supplied rep
 * capacity only when repCapacityPerPeriod > 0 is explicitly provided.
 */
export function calculateSalesCapacity(
  input: CalculatorInput,
  result: CalculatorResult
): CapacityResult {
  const teamSize = input.businessContext?.salesTeamSize ?? null;
  const reportedCapacityPerRep = input.businessContext?.repCapacityPerPeriod ?? null;

  if (teamSize === null || teamSize <= 0) {
    return {
      teamSize,
      prospectsPerRep: null,
      bookedMeetingsPerRep: null,
      attendedMeetingsPerRep: null,
      qualifiedOpportunitiesPerRep: null,
      reportedCapacityPerRep,
      additionalCapacityNeeded: null,
      requiredTeamSizeAtSuppliedProductivity: null,
      status: "UNAVAILABLE",
      reason: "Sales team size is missing or zero; per-rep workload cannot be calculated.",
    };
  }

  if (result.status !== "VALID") {
    return {
      teamSize,
      prospectsPerRep: null,
      bookedMeetingsPerRep: null,
      attendedMeetingsPerRep: null,
      qualifiedOpportunitiesPerRep: null,
      reportedCapacityPerRep,
      additionalCapacityNeeded: null,
      requiredTeamSizeAtSuppliedProductivity: null,
      status: "UNAVAILABLE",
      reason: "Required funnel counts are unavailable; capacity workload cannot be calculated.",
    };
  }

  const funnel = result.requiredFunnel;
  const prospectsPerRep = safeDivide(funnel.prospects, teamSize);
  const bookedMeetingsPerRep = safeDivide(funnel.bookedMeetings, teamSize);
  const attendedMeetingsPerRep = safeDivide(funnel.attendedMeetings, teamSize);
  const qualifiedOpportunitiesPerRep = safeDivide(funnel.qualifiedOpportunities, teamSize);

  if (reportedCapacityPerRep === null || reportedCapacityPerRep <= 0) {
    return {
      teamSize,
      prospectsPerRep,
      bookedMeetingsPerRep,
      attendedMeetingsPerRep,
      qualifiedOpportunitiesPerRep,
      reportedCapacityPerRep,
      additionalCapacityNeeded: null,
      requiredTeamSizeAtSuppliedProductivity: null,
      status: "AVAILABLE",
      reason:
        "Per-rep workload calculated. Supply repCapacityPerPeriod (> 0) to evaluate capacity shortfall and required team size.",
    };
  }

  const totalSuppliedCapacity = teamSize * reportedCapacityPerRep;
  const additionalCapacityNeeded = Math.max(0, funnel.bookedMeetings - totalSuppliedCapacity);
  const requiredTeamSizeAtSuppliedProductivity =
    funnel.bookedMeetings === 0 ? 0 : ceilActivity(funnel.bookedMeetings / reportedCapacityPerRep);

  return {
    teamSize,
    prospectsPerRep,
    bookedMeetingsPerRep,
    attendedMeetingsPerRep,
    qualifiedOpportunitiesPerRep,
    reportedCapacityPerRep,
    additionalCapacityNeeded,
    requiredTeamSizeAtSuppliedProductivity,
    status: "AVAILABLE",
  };
}
