"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  analyzeFunnel,
  generateSafeDiagnosticSummary,
  suggestRequirementCategories,
  type RequirementCategorySuggestion,
  type SafeDiagnosticSummary,
} from "@/lib/calculator";
import { calculatorInputSchema } from "@/lib/validation/calculator";
import type { CalculationMode, CalculatorInput, FullCalculatorAnalysis } from "@/types/calculator";

export const CALCULATOR_STORAGE_KEY = "jas_funnel_state_v1";

export const DEFAULT_CALCULATOR_INPUT: CalculatorInput = {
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

export interface DiagnosticHandoff {
  suggestedCategories: RequirementCategorySuggestion[];
  safeSummary: SafeDiagnosticSummary;
}

export interface UseCalculatorOptions {
  initialInput?: CalculatorInput;
}

function readStoredCalculatorInput(): CalculatorInput | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CALCULATOR_STORAGE_KEY);
    if (!raw) return null;
    const parsedJson: unknown = JSON.parse(raw);
    const validated = calculatorInputSchema.safeParse(parsedJson);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

function writeStoredCalculatorInput(input: CalculatorInput): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CALCULATOR_STORAGE_KEY, JSON.stringify(input));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function removeStoredCalculatorInput(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CALCULATOR_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Manages browser-side `CalculatorInput`, live `analyzeFunnel` computation,
 * mode toggling (`total` | `gap`), explicit opt-in `localStorage` persistence
 * (disabled by default), and safe diagnostic handoff generation.
 */
export function useCalculator(options?: UseCalculatorOptions) {
  const baselineDefault = options?.initialInput ?? DEFAULT_CALCULATOR_INPUT;

  const [input, setInput] = useState<CalculatorInput>(baselineDefault);
  // Device-only persistence is strictly disabled by default until user opts in.
  const [saveLocallyEnabled, setSaveLocallyEnabledState] = useState<boolean>(false);
  const [hasHydratedStorage, setHasHydratedStorage] = useState<boolean>(false);

  // Hydrate previously opted-in local state on mount without SSR mismatch.
  useEffect(() => {
    const stored = readStoredCalculatorInput();
    if (stored) {
      setInput(stored);
      setSaveLocallyEnabledState(true);
    }
    setHasHydratedStorage(true);
  }, []);

  // Only persist to localStorage when the user has explicitly opted in.
  useEffect(() => {
    if (!hasHydratedStorage) return;
    if (saveLocallyEnabled) {
      writeStoredCalculatorInput(input);
    }
  }, [hasHydratedStorage, input, saveLocallyEnabled]);

  const analysis: FullCalculatorAnalysis = useMemo(() => analyzeFunnel(input), [input]);

  const setSaveLocallyEnabled = useCallback(
    (enabled: boolean) => {
      setSaveLocallyEnabledState(enabled);
      if (enabled) {
        writeStoredCalculatorInput(input);
      } else {
        removeStoredCalculatorInput();
      }
    },
    [input]
  );

  const clearStoredData = useCallback(() => {
    removeStoredCalculatorInput();
    setSaveLocallyEnabledState(false);
  }, []);

  const setMode = useCallback((mode: CalculationMode) => {
    setInput((prev) => (prev.mode === mode ? prev : { ...prev, mode }));
  }, []);

  const toggleMode = useCallback(() => {
    setInput((prev) => ({
      ...prev,
      mode: prev.mode === "gap" ? "total" : "gap",
    }));
  }, []);

  const updateInput = useCallback(
    (updater: Partial<CalculatorInput> | ((prev: CalculatorInput) => CalculatorInput)) => {
      setInput((prev) => (typeof updater === "function" ? updater(prev) : { ...prev, ...updater }));
    },
    []
  );

  const resetCalculator = useCallback(() => {
    setInput(baselineDefault);
  }, [baselineDefault]);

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
    analysis,
    mode: input.mode,
    setMode,
    toggleMode,
    saveLocallyEnabled,
    setSaveLocallyEnabled,
    clearStoredData,
    resetCalculator,
    getDiagnosticHandoff,
  };
}
