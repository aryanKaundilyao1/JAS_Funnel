import type {
  CalculatorInput,
  CalculatorResult,
  EconomicsMetricResult,
  EconomicsResult,
} from "@/types/calculator";
import { percentageToDecimal, safeDivide } from "./conversions";

function unavailableMetric(reason: string, assumptions: string[] = []): EconomicsMetricResult {
  return {
    value: null,
    status: "UNAVAILABLE",
    reason,
    assumptions,
  };
}

function availableMetric(value: number, assumptions: string[]): EconomicsMetricResult {
  return {
    value,
    status: "AVAILABLE",
    assumptions,
  };
}

function computeUnitCostFromSpend(
  spend: number | undefined,
  count: number,
  unitLabel: string,
  resultValid: boolean,
  fallbackSupplied?: number,
  fallbackLabel?: string
): EconomicsMetricResult {
  if (spend !== undefined && resultValid && count > 0) {
    const unitCost = safeDivide(spend, count);
    if (unitCost !== null) {
      return availableMetric(unitCost, [
        `Derived from supplied acquisitionSpend (${spend}) / required ${unitLabel} (${count}).`,
      ]);
    }
  }

  if (fallbackSupplied !== undefined && fallbackLabel) {
    return availableMetric(fallbackSupplied, [
      `Using explicitly supplied ${fallbackLabel} (${fallbackSupplied}).`,
    ]);
  }

  if (!resultValid) {
    return unavailableMetric(
      `Cannot compute cost per ${unitLabel} because funnel calculation status is not VALID.`
    );
  }
  if (spend === undefined) {
    return unavailableMetric(`Acquisition spend is not supplied to compute cost per ${unitLabel}.`);
  }
  return unavailableMetric(`Required ${unitLabel} is 0; division by zero is undefined.`);
}

/**
 * Computes unit economics, required acquisition spend, pipeline coverage, and
 * single-deal break-even acquisition cost without fabricating benchmarks or LTV.
 */
export function calculateSalesEconomics(
  input: CalculatorInput,
  result: CalculatorResult
): EconomicsResult {
  const econ = input.economics;
  const spend = econ?.acquisitionSpend;
  const resultValid = result.status === "VALID";
  const funnel = result.requiredFunnel;

  const cac = computeUnitCostFromSpend(
    spend,
    funnel.wonDeals,
    "won deal",
    resultValid,
    econ?.expectedCac,
    "expectedCac"
  );

  const costPerBookedMeeting = computeUnitCostFromSpend(
    spend,
    funnel.bookedMeetings,
    "booked meeting",
    resultValid,
    econ?.costPerBookedMeeting,
    "costPerBookedMeeting"
  );

  const costPerAttendedMeeting = computeUnitCostFromSpend(
    spend,
    funnel.attendedMeetings,
    "attended meeting",
    resultValid
  );

  const costPerQualifiedOpportunity = computeUnitCostFromSpend(
    spend,
    funnel.qualifiedOpportunities,
    "qualified opportunity",
    resultValid,
    econ?.costPerQualifiedOpportunity,
    "costPerQualifiedOpportunity"
  );

  let grossProfitPerDeal: EconomicsMetricResult;
  if (input.averageDealValue <= 0) {
    grossProfitPerDeal = unavailableMetric(
      "Average deal value must be greater than 0 to compute gross profit per deal."
    );
  } else if (econ?.grossMarginRate === undefined) {
    grossProfitPerDeal = unavailableMetric("Gross margin rate is not supplied.");
  } else {
    const marginDecimal = percentageToDecimal(econ.grossMarginRate);
    grossProfitPerDeal = availableMetric(input.averageDealValue * marginDecimal, [
      `Average deal value (${input.averageDealValue}) * grossMarginRate (${econ.grossMarginRate}%).`,
    ]);
  }

  let estimatedRequiredAcquisitionSpend: EconomicsMetricResult;
  if (!resultValid) {
    estimatedRequiredAcquisitionSpend = unavailableMetric(
      "Cannot estimate required acquisition spend because funnel calculation status is not VALID."
    );
  } else if (result.relevantRevenue === 0) {
    estimatedRequiredAcquisitionSpend = availableMetric(0, [
      "Relevant revenue is 0; no incremental acquisition spend required.",
    ]);
  } else if (econ?.expectedCac !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(funnel.wonDeals * econ.expectedCac, [
      `Required won deals (${funnel.wonDeals}) * supplied expectedCac (${econ.expectedCac}).`,
    ]);
  } else if (econ?.costPerQualifiedOpportunity !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(
      funnel.qualifiedOpportunities * econ.costPerQualifiedOpportunity,
      [
        `Required qualified opportunities (${funnel.qualifiedOpportunities}) * supplied costPerQualifiedOpportunity (${econ.costPerQualifiedOpportunity}).`,
      ]
    );
  } else if (econ?.costPerBookedMeeting !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(
      funnel.bookedMeetings * econ.costPerBookedMeeting,
      [
        `Required booked meetings (${funnel.bookedMeetings}) * supplied costPerBookedMeeting (${econ.costPerBookedMeeting}).`,
      ]
    );
  } else {
    estimatedRequiredAcquisitionSpend = unavailableMetric(
      "No unit acquisition cost assumption supplied (expectedCac, costPerQualifiedOpportunity, or costPerBookedMeeting)."
    );
  }

  let additionalAcquisitionBudget: EconomicsMetricResult;
  if (
    estimatedRequiredAcquisitionSpend.status === "AVAILABLE" &&
    estimatedRequiredAcquisitionSpend.value !== null &&
    spend !== undefined
  ) {
    additionalAcquisitionBudget = availableMetric(
      Math.max(0, estimatedRequiredAcquisitionSpend.value - spend),
      [
        `max(0, estimatedRequiredAcquisitionSpend (${estimatedRequiredAcquisitionSpend.value}) - current acquisitionSpend (${spend})).`,
      ]
    );
  } else if (spend === undefined) {
    additionalAcquisitionBudget = unavailableMetric("Current acquisitionSpend is not supplied.");
  } else {
    additionalAcquisitionBudget = unavailableMetric(
      "Estimated required acquisition spend is unavailable."
    );
  }

  let nominalPipelineCoverage: EconomicsMetricResult;
  if (!resultValid) {
    nominalPipelineCoverage = unavailableMetric(
      "Cannot compute nominal pipeline coverage because funnel calculation status is not VALID."
    );
  } else {
    const coverage = safeDivide(result.nominalQualifiedPipelineValue, result.relevantRevenue);
    if (coverage === null) {
      nominalPipelineCoverage = unavailableMetric(
        "Relevant revenue is 0; pipeline coverage ratio is undefined."
      );
    } else {
      nominalPipelineCoverage = availableMetric(coverage, [
        `Nominal qualified pipeline value (${result.nominalQualifiedPipelineValue}) / relevant revenue (${result.relevantRevenue}).`,
      ]);
    }
  }

  const breakEvenAcquisitionCost: EconomicsMetricResult =
    grossProfitPerDeal.status === "AVAILABLE" && grossProfitPerDeal.value !== null
      ? availableMetric(grossProfitPerDeal.value, [
          "Single-deal break-even CAC equals gross profit per deal (no LTV fabricated).",
        ])
      : unavailableMetric(
          "Gross profit per deal is unavailable to determine break-even acquisition cost."
        );

  return {
    currency: input.currency,
    cac,
    costPerBookedMeeting,
    costPerAttendedMeeting,
    costPerQualifiedOpportunity,
    grossProfitPerDeal,
    estimatedRequiredAcquisitionSpend,
    additionalAcquisitionBudget,
    nominalPipelineCoverage,
    breakEvenAcquisitionCost,
  };
}
