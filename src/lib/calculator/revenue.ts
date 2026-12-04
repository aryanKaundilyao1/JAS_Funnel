import type { CalculatorInput, RevenueSummary } from "@/types/calculator";
import { ceilActivity, safeDivide } from "./conversions";

function computeRequiredDeals(revenue: number, averageDealValue: number): number | null {
  if (revenue <= 0) {
    return 0;
  }
  if (averageDealValue <= 0) {
    return null;
  }
  const ratio = safeDivide(revenue, averageDealValue);
  if (ratio === null) {
    return null;
  }
  return ceilActivity(ratio);
}

/**
 * Computes top-line revenue gap, surplus, attainment percentage, and deal counts.
 */
export function calculateRevenueSummary(input: CalculatorInput): RevenueSummary {
  const { targetRevenue, currentExpectedRevenue, averageDealValue } = input;
  const revenueGap = Math.max(0, targetRevenue - currentExpectedRevenue);
  const revenueSurplus = Math.max(0, currentExpectedRevenue - targetRevenue);

  const attainmentRatio = safeDivide(currentExpectedRevenue, targetRevenue);
  const attainmentPercentage =
    attainmentRatio === null ? null : Number((attainmentRatio * 100).toFixed(10));
  const attainmentStatus = attainmentPercentage === null ? "UNAVAILABLE" : "AVAILABLE";

  const requiredTotalDeals = computeRequiredDeals(targetRevenue, averageDealValue);
  const additionalDealsRequired = computeRequiredDeals(revenueGap, averageDealValue);

  return {
    targetRevenue,
    currentExpectedRevenue,
    revenueGap,
    revenueSurplus,
    attainmentPercentage,
    attainmentStatus,
    requiredTotalDeals,
    additionalDealsRequired,
  };
}
