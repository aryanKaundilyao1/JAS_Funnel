import { calculateFunnelForMode } from "@/lib/calculator";
import type { CalculationMode, CalculatorInput } from "@/types/calculator";
import type {
  SensitivityPoint,
  SensitivityVariable,
  SensitivityVisualizationDataset,
} from "@/types/visualization";

const SENSITIVITY_DISCLAIMER =
  "Each point evaluates the reverse-funnel engine by varying only the selected variable while holding all other conversion rates, deal value, and revenue inputs constant. Zero-rate or zero-deal points with positive revenue requirements are marked unavailable.";

function buildSampleValues(
  input: CalculatorInput,
  variable: SensitivityVariable,
  steps: number
): number[] {
  const count = Math.max(3, Math.min(21, Math.floor(steps)));

  if (variable === "averageDealValue") {
    const baseline = input.averageDealValue;
    const maxVal = baseline > 0 ? baseline * 2 : 10000;
    const values: number[] = [];
    for (let i = 0; i < count; i++) {
      const ratio = i / (count - 1);
      values.push(Math.round(maxVal * ratio));
    }
    return values;
  }

  const baseline = input.assumptions[variable];
  const upperBound = Math.min(100, Math.max(40, baseline * 2, baseline + 20));
  const values: number[] = [];
  for (let i = 0; i < count; i++) {
    const ratio = i / (count - 1);
    values.push(Number((upperBound * ratio).toFixed(2)));
  }
  return values;
}

function applyVariableValue(
  input: CalculatorInput,
  variable: SensitivityVariable,
  value: number
): CalculatorInput {
  if (variable === "averageDealValue") {
    return {
      ...input,
      averageDealValue: value,
    };
  }
  return {
    ...input,
    assumptions: {
      ...input.assumptions,
      [variable]: value,
    },
  };
}

function formatPointLabel(variable: SensitivityVariable, value: number): string {
  if (variable === "averageDealValue") {
    return value.toLocaleString("en-US");
  }
  return `${value}%`;
}

export function buildSensitivityVisualizationData(
  input: CalculatorInput,
  variable: SensitivityVariable,
  mode: CalculationMode,
  steps: number = 9
): SensitivityVisualizationDataset {
  const sampleValues = buildSampleValues(input, variable, steps);

  const points: SensitivityPoint[] = sampleValues.map((variableValue) => {
    const modifiedInput = applyVariableValue(input, variable, variableValue);
    const result = calculateFunnelForMode(modifiedInput, mode);

    if (result.status !== "VALID") {
      return {
        variableValue,
        label: formatPointLabel(variable, variableValue),
        status: "UNAVAILABLE",
        requiredProspects: null,
        requiredBookedMeetings: null,
        requiredQualifiedOpportunities: null,
        requiredDeals: null,
        nominalPipelineValue: null,
      };
    }

    return {
      variableValue,
      label: formatPointLabel(variable, variableValue),
      status: "AVAILABLE",
      requiredProspects: result.requiredFunnel.prospects,
      requiredBookedMeetings: result.requiredFunnel.bookedMeetings,
      requiredQualifiedOpportunities: result.requiredFunnel.qualifiedOpportunities,
      requiredDeals: result.requiredFunnel.wonDeals,
      nominalPipelineValue: result.nominalQualifiedPipelineValue,
    };
  });

  return {
    kind: "sensitivity",
    independentVariable: variable,
    mode,
    currency: input.currency,
    points,
    disclaimer: SENSITIVITY_DISCLAIMER,
  };
}
