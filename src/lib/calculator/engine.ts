import type { CalculatorInput, FullCalculatorAnalysis } from "@/types/calculator";
import { generateActionPlan } from "./action-plan";
import { calculateSalesCapacity } from "./capacity";
import { compareCurrentVsRequired } from "./comparison";
import { generateDiagnostics } from "./diagnostics";
import { calculateSalesEconomics } from "./economics";
import { calculateBothModes } from "./funnel";
import { calculateHistoricalAnalytics } from "./historical";
import { calculateRevenueSummary } from "./revenue";
import { analyzeSalesCycle } from "./sales-cycle";

/**
 * Orchestrates the complete pure-TypeScript funnel analysis for a validated
 * `CalculatorInput`, returning both planning modes, historical analytics,
 * stage comparison, economics, capacity, sales-cycle timing, diagnostics,
 * and a deterministic prioritized action plan.
 */
export function analyzeFunnel(input: CalculatorInput): FullCalculatorAnalysis {
  const revenueSummary = calculateRevenueSummary(input);
  const { totalTarget, incrementalGap } = calculateBothModes(input);
  const primaryResult = input.mode === "gap" ? incrementalGap : totalTarget;

  const historical = calculateHistoricalAnalytics(input);
  const comparison = compareCurrentVsRequired(input, primaryResult.requiredFunnel);
  const economics = calculateSalesEconomics(input, primaryResult);
  const capacity = calculateSalesCapacity(input, primaryResult);
  const salesCycle = analyzeSalesCycle(input);
  const diagnostics = generateDiagnostics({
    input,
    result: primaryResult,
    comparison,
    capacity,
    salesCycle,
  });
  const actionPlan = generateActionPlan(diagnostics, primaryResult);

  return {
    revenueSummary,
    totalTarget,
    incrementalGap,
    historical,
    comparison,
    economics,
    capacity,
    salesCycle,
    diagnostics,
    actionPlan,
  };
}
