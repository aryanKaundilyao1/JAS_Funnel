import type { FullCalculatorAnalysis, ScenarioComparisonResult } from "@/types/calculator";
import type {
  CircularSegmentDatum,
  RevenueProgressDataset,
  WaterfallStepDatum,
  WaterfallVisualizationDataset,
} from "@/types/visualization";

function roundPct(value: number): number {
  return Number(value.toFixed(2));
}

export function buildRevenueProgressData(analysis: FullCalculatorAnalysis): RevenueProgressDataset {
  const {
    targetRevenue,
    currentExpectedRevenue,
    revenueGap,
    revenueSurplus,
    attainmentPercentage,
  } = analysis.revenueSummary;
  const currency = analysis.totalTarget.currency;

  if (targetRevenue <= 0) {
    const segments: CircularSegmentDatum[] =
      currentExpectedRevenue > 0
        ? [
            {
              id: "expected_revenue",
              label: "Current Expected Revenue",
              value: currentExpectedRevenue,
              percentage: 100,
              tokenRole: "primary",
            },
          ]
        : [];

    return {
      kind: "revenue_progress",
      currency,
      targetRevenue,
      expectedRevenue: currentExpectedRevenue,
      revenueGap,
      revenueSurplus,
      ringCompletionPct: 0,
      actualAttainmentPct: null,
      status: "UNAVAILABLE",
      reason: "Target revenue is 0; attainment percentage cannot be calculated.",
      segments,
    };
  }

  const rawAttainment =
    attainmentPercentage !== null
      ? attainmentPercentage
      : (currentExpectedRevenue / targetRevenue) * 100;
  const actualAttainmentPct = roundPct(rawAttainment);
  const ringCompletionPct = Math.min(100, Math.max(0, actualAttainmentPct));

  const segments: CircularSegmentDatum[] = [];

  if (currentExpectedRevenue === 0) {
    segments.push(
      {
        id: "expected_revenue",
        label: "Current Expected Revenue",
        value: 0,
        percentage: 0,
        tokenRole: "primary",
      },
      {
        id: "revenue_gap",
        label: "Remaining Revenue Gap",
        value: revenueGap,
        percentage: 100,
        tokenRole: "neutral",
      }
    );
  } else if (revenueGap > 0) {
    const coveredPct = roundPct((currentExpectedRevenue / targetRevenue) * 100);
    const gapPct = Math.max(0, roundPct(100 - coveredPct));
    segments.push(
      {
        id: "expected_revenue",
        label: "Current Expected Revenue",
        value: currentExpectedRevenue,
        percentage: coveredPct,
        tokenRole: "primary",
      },
      {
        id: "revenue_gap",
        label: "Remaining Revenue Gap",
        value: revenueGap,
        percentage: gapPct,
        tokenRole: "neutral",
      }
    );
  } else {
    segments.push({
      id: "target_covered",
      label: "Target Revenue Covered",
      value: targetRevenue,
      percentage: 100,
      tokenRole: "primary",
    });
    if (revenueSurplus > 0) {
      segments.push({
        id: "revenue_surplus",
        label: "Revenue Surplus Above Target",
        value: revenueSurplus,
        percentage: roundPct((revenueSurplus / targetRevenue) * 100),
        tokenRole: "accent",
      });
    }
  }

  return {
    kind: "revenue_progress",
    currency,
    targetRevenue,
    expectedRevenue: currentExpectedRevenue,
    revenueGap,
    revenueSurplus,
    ringCompletionPct,
    actualAttainmentPct,
    status: "AVAILABLE",
    segments,
  };
}

export function buildWaterfallVisualizationData(
  analysis: FullCalculatorAnalysis,
  scenario?: ScenarioComparisonResult
): WaterfallVisualizationDataset {
  const { targetRevenue, currentExpectedRevenue, revenueGap, revenueSurplus } =
    analysis.revenueSummary;
  const currency = analysis.totalTarget.currency;

  const steps: WaterfallStepDatum[] = [
    {
      id: "expected_revenue",
      label: "Current Expected Revenue",
      value: currentExpectedRevenue,
      runningTotal: currentExpectedRevenue,
      stepType: "base",
      isModeledEstimate: false,
    },
  ];

  let running = currentExpectedRevenue;

  if (scenario?.forwardModeledOutcomes) {
    const modeledRevenue = Math.max(0, scenario.forwardModeledOutcomes.expectedRevenue);
    running += modeledRevenue;
    steps.push({
      id: "modeled_scenario_estimate",
      label: `${scenario.label} (Modeled Estimate — Not Realized)`,
      value: modeledRevenue,
      runningTotal: running,
      stepType: "modeled",
      isModeledEstimate: true,
    });

    const residualGap = Math.max(0, targetRevenue - running);
    if (residualGap > 0) {
      running += residualGap;
      steps.push({
        id: "remaining_gap",
        label: "Remaining Uncovered Gap",
        value: residualGap,
        runningTotal: running,
        stepType: "gap",
        isModeledEstimate: false,
      });
    } else if (running > targetRevenue) {
      steps.push({
        id: "modeled_surplus",
        label: "Modeled Surplus Above Target",
        value: running - targetRevenue,
        runningTotal: running,
        stepType: "surplus",
        isModeledEstimate: true,
      });
    }
  } else if (revenueGap > 0) {
    running += revenueGap;
    steps.push({
      id: "remaining_gap",
      label: "Remaining Revenue Gap",
      value: revenueGap,
      runningTotal: running,
      stepType: "gap",
      isModeledEstimate: false,
    });
  } else if (revenueSurplus > 0) {
    steps.push({
      id: "revenue_surplus",
      label: "Revenue Surplus Above Target",
      value: revenueSurplus,
      runningTotal: currentExpectedRevenue,
      stepType: "surplus",
      isModeledEstimate: false,
    });
  }

  steps.push({
    id: "target_revenue",
    label: "Target Revenue",
    value: targetRevenue,
    runningTotal: targetRevenue,
    stepType: "total",
    isModeledEstimate: false,
  });

  const disclaimer = scenario
    ? "Modeled scenario contributions and pipeline projections are planning estimates based on assumed conversion rates and capacity; they do not represent realized or guaranteed revenue."
    : "Revenue bridge reflects user-supplied expected revenue and target revenue. Modeled pipeline is never treated as realized revenue.";

  return {
    kind: "waterfall",
    currency,
    status: "AVAILABLE",
    steps,
    disclaimer,
  };
}
