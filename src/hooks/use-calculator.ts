"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  analyzeFunnel,
  ceilActivity,
  generateSafeDiagnosticSummary,
  suggestRequirementCategories,
  type RequirementCategorySuggestion,
  type SafeDiagnosticSummary,
} from "@/lib/calculator";
import { calculatorInputSchema } from "@/lib/validation/calculator";
import type { CalculationMode, CalculatorInput, FullCalculatorAnalysis } from "@/types/calculator";

export const CALCULATOR_STORAGE_KEY = "jas_funnel_state_v1";
export const CALCULATOR_STORAGE_PREFIX_V2 = "jas_funnel_state_v2";

export function getCalculatorStorageKey(storageNamespace?: string): string {
  const ns = storageNamespace?.trim();
  return ns ? `${CALCULATOR_STORAGE_PREFIX_V2}_${ns}` : `${CALCULATOR_STORAGE_PREFIX_V2}_guest`;
}

export function clearUserCalculatorStorage(storageNamespace?: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getCalculatorStorageKey(storageNamespace));
    window.localStorage.removeItem(CALCULATOR_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export const EMPTY_CALCULATOR_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "gap",
  targetRevenue: 0,
  currentExpectedRevenue: 0,
  averageDealValue: 0,
  assumptions: {
    contactToBookingRate: 0,
    meetingAttendanceRate: 0,
    qualificationRate: 0,
    opportunityWinRate: 0,
  },
};

export const EXAMPLE_CALCULATOR_INPUT: CalculatorInput = {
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

export const DEFAULT_CALCULATOR_INPUT: CalculatorInput = EMPTY_CALCULATOR_INPUT;

export interface CalculatorTouchedFields {
  targetRevenue: boolean;
  currentExpectedRevenue: boolean;
  averageDealValue: boolean;
  contactToBookingRate: boolean;
  meetingAttendanceRate: boolean;
  qualificationRate: boolean;
  opportunityWinRate: boolean;
}

export const EMPTY_TOUCHED_FIELDS: CalculatorTouchedFields = {
  targetRevenue: false,
  currentExpectedRevenue: false,
  averageDealValue: false,
  contactToBookingRate: false,
  meetingAttendanceRate: false,
  qualificationRate: false,
  opportunityWinRate: false,
};

export const EXAMPLE_TOUCHED_FIELDS: CalculatorTouchedFields = {
  targetRevenue: true,
  currentExpectedRevenue: true,
  averageDealValue: true,
  contactToBookingRate: true,
  meetingAttendanceRate: true,
  qualificationRate: true,
  opportunityWinRate: true,
};

export type ExampleState = "none" | "illustrative" | "edited_example";
export type CalculatorReadinessStage = "initial" | "partial" | "complete";

export interface CalculatorReadiness {
  stage: CalculatorReadinessStage;
  hasAnyCoreInput: boolean;
  hasRevenueInputs: boolean;
  hasValidDealValue: boolean;
  hasAllConversionRates: boolean;
  hasExplicitZeroDealValue: boolean;
  hasExplicitZeroRate: boolean;
  hasConfirmedZeroTarget: boolean;
  partialDeals: number | null;
  missingFields: string[];
}

export interface DiagnosticHandoff {
  suggestedCategories: RequirementCategorySuggestion[];
  safeSummary: SafeDiagnosticSummary;
}

export interface UseCalculatorOptions {
  initialInput?: CalculatorInput;
  initialTouchedFields?: CalculatorTouchedFields;
  storageNamespace?: string;
}

interface StoredCalculatorStateV2 {
  version: 2;
  userSaved: true;
  input: CalculatorInput;
  touchedFields: CalculatorTouchedFields;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function inferTouchedFromInput(input: CalculatorInput): CalculatorTouchedFields {
  return {
    targetRevenue: input.targetRevenue > 0,
    currentExpectedRevenue: input.currentExpectedRevenue > 0,
    averageDealValue: input.averageDealValue > 0,
    contactToBookingRate: input.assumptions.contactToBookingRate > 0,
    meetingAttendanceRate: input.assumptions.meetingAttendanceRate > 0,
    qualificationRate: input.assumptions.qualificationRate > 0,
    opportunityWinRate: input.assumptions.opportunityWinRate > 0,
  };
}

function parseTouchedFields(raw: unknown, fallbackInput: CalculatorInput): CalculatorTouchedFields {
  if (!isPlainObject(raw)) {
    return inferTouchedFromInput(fallbackInput);
  }
  return {
    targetRevenue: Boolean(raw.targetRevenue),
    currentExpectedRevenue: Boolean(raw.currentExpectedRevenue),
    averageDealValue: Boolean(raw.averageDealValue),
    contactToBookingRate: Boolean(raw.contactToBookingRate),
    meetingAttendanceRate: Boolean(raw.meetingAttendanceRate),
    qualificationRate: Boolean(raw.qualificationRate),
    opportunityWinRate: Boolean(raw.opportunityWinRate),
  };
}

function readStoredCalculatorState(storageKey: string): StoredCalculatorStateV2 | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsedJson: unknown = JSON.parse(raw);
    if (!isPlainObject(parsedJson)) return null;
    // Ignore legacy v1 payloads so previously shipped example defaults never reappear.
    if (parsedJson.version !== 2 || parsedJson.userSaved !== true) {
      return null;
    }
    const validated = calculatorInputSchema.safeParse(parsedJson.input);
    if (!validated.success) return null;
    return {
      version: 2,
      userSaved: true,
      input: validated.data,
      touchedFields: parseTouchedFields(parsedJson.touchedFields, validated.data),
    };
  } catch {
    return null;
  }
}

function writeStoredCalculatorState(
  storageKey: string,
  input: CalculatorInput,
  touchedFields: CalculatorTouchedFields
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredCalculatorStateV2 = {
      version: 2,
      userSaved: true,
      input,
      touchedFields,
    };
    window.localStorage.setItem(storageKey, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function removeStoredCalculatorInput(storageKey: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors.
  }
}

export function computeCalculatorReadiness(
  input: CalculatorInput,
  touched: CalculatorTouchedFields,
  analysis: FullCalculatorAnalysis
): CalculatorReadiness {
  const activeResult = input.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;

  const hasAnyCoreInput =
    input.targetRevenue > 0 ||
    input.currentExpectedRevenue > 0 ||
    input.averageDealValue > 0 ||
    input.assumptions.contactToBookingRate > 0 ||
    input.assumptions.meetingAttendanceRate > 0 ||
    input.assumptions.qualificationRate > 0 ||
    input.assumptions.opportunityWinRate > 0 ||
    Object.values(touched).some(Boolean);

  const hasRevenueInputs =
    input.targetRevenue > 0 ||
    input.currentExpectedRevenue > 0 ||
    touched.targetRevenue ||
    touched.currentExpectedRevenue;

  const hasConfirmedZeroTarget = touched.targetRevenue && input.targetRevenue === 0;
  const hasValidDealValue = input.averageDealValue > 0;
  const hasExplicitZeroDealValue = touched.averageDealValue && input.averageDealValue === 0;

  const { assumptions } = input;
  const hasAllConversionRates =
    assumptions.contactToBookingRate > 0 &&
    assumptions.meetingAttendanceRate > 0 &&
    assumptions.qualificationRate > 0 &&
    assumptions.opportunityWinRate > 0;

  const hasExplicitZeroRate =
    (touched.contactToBookingRate && assumptions.contactToBookingRate === 0) ||
    (touched.meetingAttendanceRate && assumptions.meetingAttendanceRate === 0) ||
    (touched.qualificationRate && assumptions.qualificationRate === 0) ||
    (touched.opportunityWinRate && assumptions.opportunityWinRate === 0);

  const missingFields: string[] = [];
  if (input.targetRevenue <= 0 && !touched.targetRevenue) {
    missingFields.push("Target revenue");
  }
  if (!hasValidDealValue && !hasExplicitZeroDealValue) {
    missingFields.push("Average deal value");
  }
  if (assumptions.contactToBookingRate <= 0 && !touched.contactToBookingRate) {
    missingFields.push("Contact-to-booking rate");
  }
  if (assumptions.meetingAttendanceRate <= 0 && !touched.meetingAttendanceRate) {
    missingFields.push("Meeting attendance rate");
  }
  if (assumptions.qualificationRate <= 0 && !touched.qualificationRate) {
    missingFields.push("Qualification rate");
  }
  if (assumptions.opportunityWinRate <= 0 && !touched.opportunityWinRate) {
    missingFields.push("Opportunity win rate");
  }

  const partialDeals = hasValidDealValue
    ? activeResult.relevantRevenue === 0
      ? 0
      : ceilActivity(activeResult.relevantRevenue / input.averageDealValue)
    : null;

  let stage: CalculatorReadinessStage = "initial";
  if (hasAnyCoreInput) {
    if (
      activeResult.status === "VALID" &&
      (hasValidDealValue || hasConfirmedZeroTarget || activeResult.relevantRevenue === 0)
    ) {
      stage = "complete";
    } else {
      stage = "partial";
    }
  }

  return {
    stage,
    hasAnyCoreInput,
    hasRevenueInputs,
    hasValidDealValue,
    hasAllConversionRates,
    hasExplicitZeroDealValue,
    hasExplicitZeroRate,
    hasConfirmedZeroTarget,
    partialDeals,
    missingFields,
  };
}

/**
 * Manages browser-side `CalculatorInput`, live `analyzeFunnel` computation,
 * mode toggling (`total` | `gap`), explicit opt-in `localStorage` persistence
 * (disabled by default), progressive input readiness, and safe diagnostic handoff.
 */
export function useCalculator(options?: UseCalculatorOptions) {
  const storageKey = getCalculatorStorageKey(options?.storageNamespace);
  const baselineDefault = options?.initialInput ?? EMPTY_CALCULATOR_INPUT;
  const initialTouched =
    options?.initialTouchedFields ??
    (options?.initialInput ? inferTouchedFromInput(options.initialInput) : EMPTY_TOUCHED_FIELDS);

  const [input, setInput] = useState<CalculatorInput>(baselineDefault);
  const [touchedFields, setTouchedFields] = useState<CalculatorTouchedFields>(initialTouched);
  const [exampleState, setExampleState] = useState<ExampleState>("none");
  const [isRestoredFromStorage, setIsRestoredFromStorage] = useState<boolean>(false);
  // Device-only persistence is strictly disabled by default until user opts in.
  const [saveLocallyEnabled, setSaveLocallyEnabledState] = useState<boolean>(false);
  const [hasHydratedStorage, setHasHydratedStorage] = useState<boolean>(false);

  // Hydrate previously opted-in user-saved state on mount without SSR mismatch.
  useEffect(() => {
    const stored = readStoredCalculatorState(storageKey);
    if (stored) {
      setInput(stored.input);
      setTouchedFields(stored.touchedFields);
      setSaveLocallyEnabledState(true);
      setIsRestoredFromStorage(true);
    }
    setHasHydratedStorage(true);
  }, [storageKey]);

  // Only persist to localStorage when the user has explicitly opted in and is not only viewing an untouched example.
  useEffect(() => {
    if (!hasHydratedStorage) return;
    if (saveLocallyEnabled && exampleState !== "illustrative") {
      writeStoredCalculatorState(storageKey, input, touchedFields);
    }
  }, [exampleState, hasHydratedStorage, input, saveLocallyEnabled, storageKey, touchedFields]);

  const analysis: FullCalculatorAnalysis = useMemo(() => analyzeFunnel(input), [input]);

  const readiness: CalculatorReadiness = useMemo(
    () => computeCalculatorReadiness(input, touchedFields, analysis),
    [analysis, input, touchedFields]
  );

  const setSaveLocallyEnabled = useCallback(
    (enabled: boolean) => {
      setSaveLocallyEnabledState(enabled);
      if (enabled) {
        if (exampleState !== "illustrative") {
          writeStoredCalculatorState(storageKey, input, touchedFields);
        }
      } else {
        removeStoredCalculatorInput(storageKey);
        setIsRestoredFromStorage(false);
      }
    },
    [exampleState, input, storageKey, touchedFields]
  );

  const clearStoredData = useCallback(() => {
    removeStoredCalculatorInput(storageKey);
    setSaveLocallyEnabledState(false);
    setIsRestoredFromStorage(false);
    setInput(EMPTY_CALCULATOR_INPUT);
    setTouchedFields(EMPTY_TOUCHED_FIELDS);
    setExampleState("none");
  }, [storageKey]);

  const setMode = useCallback((mode: CalculationMode) => {
    setInput((prev) => (prev.mode === mode ? prev : { ...prev, mode }));
  }, []);

  const toggleMode = useCallback(() => {
    setInput((prev) => ({
      ...prev,
      mode: prev.mode === "gap" ? "total" : "gap",
    }));
  }, []);

  const markFieldTouched = useCallback((fieldName: string) => {
    setIsRestoredFromStorage(false);
    setExampleState((prev) => (prev === "illustrative" ? "edited_example" : prev));
    if (
      fieldName === "targetRevenue" ||
      fieldName === "currentExpectedRevenue" ||
      fieldName === "averageDealValue" ||
      fieldName === "contactToBookingRate" ||
      fieldName === "meetingAttendanceRate" ||
      fieldName === "qualificationRate" ||
      fieldName === "opportunityWinRate"
    ) {
      setTouchedFields((prev) => (prev[fieldName] ? prev : { ...prev, [fieldName]: true }));
    }
  }, []);

  const updateInput = useCallback(
    (updater: Partial<CalculatorInput> | ((prev: CalculatorInput) => CalculatorInput)) => {
      setInput((prev) => (typeof updater === "function" ? updater(prev) : { ...prev, ...updater }));
    },
    []
  );

  const loadExample = useCallback(() => {
    setInput(EXAMPLE_CALCULATOR_INPUT);
    setTouchedFields(EXAMPLE_TOUCHED_FIELDS);
    setExampleState("illustrative");
    setIsRestoredFromStorage(false);
  }, []);

  const resetCalculator = useCallback(() => {
    setInput(EMPTY_CALCULATOR_INPUT);
    setTouchedFields(EMPTY_TOUCHED_FIELDS);
    setExampleState("none");
    setIsRestoredFromStorage(false);
    if (saveLocallyEnabled) {
      removeStoredCalculatorInput(storageKey);
    }
  }, [saveLocallyEnabled, storageKey]);

  const getDiagnosticHandoff = useCallback((): DiagnosticHandoff => {
    const activeResult = input.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
    return {
      suggestedCategories: suggestRequirementCategories(analysis.diagnostics),
      safeSummary: generateSafeDiagnosticSummary({
        input,
        result: activeResult,
        diagnostics: analysis.diagnostics,
        actionPlan: analysis.actionPlan,
      }),
    };
  }, [analysis, input]);

  return {
    input,
    setInput,
    updateInput,
    touchedFields,
    markFieldTouched,
    exampleState,
    isRestoredFromStorage,
    readiness,
    analysis,
    mode: input.mode,
    setMode,
    toggleMode,
    saveLocallyEnabled,
    setSaveLocallyEnabled,
    clearStoredData,
    loadExample,
    resetCalculator,
    getDiagnosticHandoff,
  };
}
