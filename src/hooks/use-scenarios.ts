"use client";

import { useCallback, useMemo, useState } from "react";
import {
  resetScenario as buildBaselineScenario,
  simulateScenario,
  simulateScenarios,
  type ScenarioDefinition,
} from "@/lib/calculator";
import type {
  CalculatorInput,
  ScenarioComparisonResult,
  ScenarioOverrides,
} from "@/types/calculator";

export interface UseScenariosOptions {
  initialScenarios?: ScenarioDefinition[];
}

/**
 * Manages `BASELINE` and custom/preset scenarios via `simulateScenario` and
 * `resetScenario` without ever mutating the baseline `CalculatorInput`.
 */
export function useScenarios(baselineInput: CalculatorInput, options?: UseScenariosOptions) {
  const [scenarios, setScenarios] = useState<ScenarioDefinition[]>(options?.initialScenarios ?? []);

  const baselineResult: ScenarioComparisonResult = useMemo(
    () => buildBaselineScenario(baselineInput),
    [baselineInput]
  );

  const scenarioResults: ScenarioComparisonResult[] = useMemo(
    () => simulateScenarios(baselineInput, scenarios),
    [baselineInput, scenarios]
  );

  const addScenario = useCallback((scenario: ScenarioDefinition) => {
    setScenarios((prev) => {
      const exists = prev.some((item) => item.id === scenario.id);
      if (exists) {
        return prev.map((item) => (item.id === scenario.id ? scenario : item));
      }
      return [...prev, scenario];
    });
  }, []);

  const updateScenario = useCallback((id: string, overrides: ScenarioOverrides, label?: string) => {
    setScenarios((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...(label !== undefined ? { label } : {}),
              overrides,
            }
          : item
      )
    );
  }, []);

  const removeScenario = useCallback((id: string) => {
    setScenarios((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const resetScenarios = useCallback(() => {
    setScenarios([]);
  }, []);

  const previewScenario = useCallback(
    (scenario: ScenarioDefinition): ScenarioComparisonResult =>
      simulateScenario(baselineInput, scenario),
    [baselineInput]
  );

  return {
    baselineResult,
    scenarios,
    scenarioResults,
    addScenario,
    updateScenario,
    removeScenario,
    resetScenarios,
    previewScenario,
  };
}
