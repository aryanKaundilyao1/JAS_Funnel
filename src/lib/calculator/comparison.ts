import type { CalculatorInput, FunnelCounts, StageComparison } from "@/types/calculator";
import { STAGE_LABELS, STAGE_ORDER } from "./constants";
import { safeDivide } from "./conversions";

/**
 * Compares user-supplied current activity counts against required funnel counts
 * only when currentComparisonConfirmed is explicitly true.
 */
export function compareCurrentVsRequired(
  input: CalculatorInput,
  requiredFunnel: FunnelCounts
): StageComparison[] {
  const isConfirmed = input.businessContext?.currentComparisonConfirmed === true;

  return STAGE_ORDER.map((stage) => {
    const required = requiredFunnel[stage];
    const rawCurrent = input.currentActivity?.[stage];
    const hasCurrent = typeof rawCurrent === "number";

    if (!isConfirmed) {
      return {
        stage,
        label: STAGE_LABELS[stage],
        current: hasCurrent ? rawCurrent : null,
        required,
        absoluteGap: null,
        additionalNeeded: null,
        achievementPercentage: null,
        status: hasCurrent ? "INCOMPATIBLE" : "UNAVAILABLE",
        warning: hasCurrent
          ? "Current activity comparison is unconfirmed; confirm that current counts represent comparable period pipeline before gap comparison."
          : "Current activity count not provided and comparison is unconfirmed.",
      };
    }

    if (!hasCurrent) {
      return {
        stage,
        label: STAGE_LABELS[stage],
        current: null,
        required,
        absoluteGap: null,
        additionalNeeded: null,
        achievementPercentage: null,
        status: "UNAVAILABLE",
        warning: "Current activity count not provided for this stage.",
      };
    }

    const absoluteGap = required - rawCurrent;
    const additionalNeeded = Math.max(0, absoluteGap);
    const ratio = safeDivide(rawCurrent, required);
    const achievementPercentage = ratio === null ? null : Number((ratio * 100).toFixed(10));

    return {
      stage,
      label: STAGE_LABELS[stage],
      current: rawCurrent,
      required,
      absoluteGap,
      additionalNeeded,
      achievementPercentage,
      status: "AVAILABLE",
    };
  });
}
