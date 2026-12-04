import { PLANNING_HORIZON_DAYS } from "./constants";
import type { CalculatorInput, SalesCycleAnalysis } from "@/types/calculator";

/**
 * Analyzes whether the user's average sales cycle length fits within the
 * selected planning horizon, while distinguishing in-period revenue targets
 * from pipeline-generation targets.
 */
export function analyzeSalesCycle(input: CalculatorInput): SalesCycleAnalysis {
  const planningHorizonDays = PLANNING_HORIZON_DAYS[input.planningPeriod];
  const rawCycleDays = input.businessContext?.salesCycleDays;

  const baseDistinctions = [
    "Existing qualified opportunities already in pipeline may close within the current planning period, whereas newly sourced prospects typically close in future periods when the sales cycle approaches or exceeds the planning horizon.",
    "Revenue targets measure closed-won or recognized value within the period; pipeline-generation targets measure new meetings and qualified opportunities created during the period.",
    "Average sales cycle length is a planning indicator only and cannot predict precise close dates for individual deals.",
  ];

  if (
    rawCycleDays === undefined ||
    rawCycleDays === null ||
    !Number.isFinite(rawCycleDays) ||
    rawCycleDays <= 0
  ) {
    return {
      salesCycleDays: null,
      planningHorizonDays,
      exceedsHorizon: false,
      status: "UNAVAILABLE",
      warning:
        "Average sales cycle length was not provided; timing feasibility within the planning horizon cannot be evaluated.",
      distinctions: baseDistinctions,
    };
  }

  const exceedsHorizon = rawCycleDays > planningHorizonDays;

  return {
    salesCycleDays: rawCycleDays,
    planningHorizonDays,
    exceedsHorizon,
    status: "AVAILABLE",
    warning: exceedsHorizon
      ? `Average sales cycle (${rawCycleDays} days) exceeds the ${planningHorizonDays}-day ${input.planningPeriod} planning horizon. Newly generated pipeline in this period is unlikely to close before the period ends; in-period revenue depends primarily on existing pipeline.`
      : undefined,
    distinctions: baseDistinctions,
  };
}
