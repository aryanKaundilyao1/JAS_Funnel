"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { TOOL_ID } from "@/lib/calculator";
import { trackToolEvent } from "@/lib/client/analytics";
import { checkVisualizationCompatibility } from "@/lib/visualization";
import {
  CALCULATION_MODES,
  type CalculationMode,
  type FullCalculatorAnalysis,
  type ScenarioComparisonResult,
} from "@/types/calculator";
import {
  ANALYSIS_SECTIONS,
  type AnalysisSection,
  type ChartExportFormat,
  type ChartOrientation,
  type ChartType,
  type VisualizationCompatibility,
  type VisualizationPreferences,
} from "@/types/visualization";

export const VISUALIZATION_STORAGE_KEY = "jas_funnel_viz_prefs_v1";

const SCENARIO_TYPES = [
  "BASELINE",
  "IMPROVED_CONVERSION",
  "INCREASED_OUTREACH",
  "IMPROVED_DEAL_VALUE",
  "CUSTOM",
] as const;

/**
 * Strict schema for UI-only visualization preferences.
 * Financial inputs and PII are never accepted or persisted.
 */
export const visualizationPreferencesSchema = z
  .object({
    analysisSection: z.enum(ANALYSIS_SECTIONS),
    visualizationId: z.string().trim().min(1).max(64),
    mode: z.enum(CALCULATION_MODES),
    orientation: z.enum(["vertical", "horizontal"]),
    showLabels: z.boolean(),
    showConversions: z.boolean(),
    showComparison: z.boolean(),
    selectedScenarioType: z.enum(SCENARIO_TYPES),
  })
  .strict();

export const DEFAULT_VISUALIZATION_PREFERENCES: VisualizationPreferences = {
  analysisSection: "REQUIRED_FUNNEL",
  visualizationId: "required-funnel-stage",
  mode: "gap",
  orientation: "horizontal",
  showLabels: true,
  showConversions: true,
  showComparison: true,
  selectedScenarioType: "IMPROVED_CONVERSION",
};

export interface UseVisualizationOptions {
  initialPreferences?: Partial<VisualizationPreferences>;
  persistLocally?: boolean;
}

function readStoredPreferences(): VisualizationPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(VISUALIZATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const validated = visualizationPreferencesSchema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

function writeStoredPreferences(preferences: VisualizationPreferences): void {
  if (typeof window === "undefined") return;
  try {
    const validated = visualizationPreferencesSchema.safeParse(preferences);
    if (!validated.success) return;
    window.localStorage.setItem(VISUALIZATION_STORAGE_KEY, JSON.stringify(validated.data));
  } catch {
    // Ignore storage quota or private browsing restrictions.
  }
}

function removeStoredPreferences(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(VISUALIZATION_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions.
  }
}

/**
 * Resolves whether the requested visualization/section is compatible with the
 * current calculator analysis and scenario list, providing a deterministic fallback.
 */
export function resolveVisualizationCompatibility(
  preferences: VisualizationPreferences,
  analysis: FullCalculatorAnalysis,
  scenarios?: ScenarioComparisonResult[]
): VisualizationCompatibility {
  return checkVisualizationCompatibility(preferences.visualizationId, analysis, scenarios);
}

/**
 * Manages browser-side visualization preferences, local-only UI preference
 * persistence (`jas_funnel_viz_prefs_v1`), compatibility resolution, fullscreen
 * toggle state, and privacy-safe analytics emitters.
 */
export function useVisualization(
  analysis: FullCalculatorAnalysis,
  scenarios?: ScenarioComparisonResult[],
  options?: UseVisualizationOptions
) {
  const persistLocally = options?.persistLocally ?? true;
  const baselinePreferences: VisualizationPreferences = useMemo(
    () => ({
      ...DEFAULT_VISUALIZATION_PREFERENCES,
      ...options?.initialPreferences,
    }),
    [options?.initialPreferences]
  );

  const [preferences, setPreferences] = useState<VisualizationPreferences>(baselinePreferences);
  const [hasHydratedStorage, setHasHydratedStorage] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    if (!persistLocally) {
      setHasHydratedStorage(true);
      return;
    }
    const stored = readStoredPreferences();
    if (stored) {
      setPreferences(stored);
    }
    setHasHydratedStorage(true);
  }, [persistLocally]);

  useEffect(() => {
    if (!hasHydratedStorage || !persistLocally) return;
    writeStoredPreferences(preferences);
  }, [hasHydratedStorage, persistLocally, preferences]);

  const compatibility = useMemo(
    () => resolveVisualizationCompatibility(preferences, analysis, scenarios),
    [preferences, analysis, scenarios]
  );

  const effectiveVisualizationId =
    compatibility.compatible || !compatibility.fallbackVisualizationId
      ? preferences.visualizationId
      : compatibility.fallbackVisualizationId;

  const updatePreferences = useCallback(
    (
      updater:
        | Partial<VisualizationPreferences>
        | ((prev: VisualizationPreferences) => VisualizationPreferences)
    ) => {
      setPreferences((prev) =>
        typeof updater === "function" ? updater(prev) : { ...prev, ...updater }
      );
    },
    []
  );

  const setAnalysisSection = useCallback((analysisSection: AnalysisSection) => {
    setPreferences((prev) => ({ ...prev, analysisSection }));
  }, []);

  const setVisualizationId = useCallback((visualizationId: string) => {
    setPreferences((prev) => ({ ...prev, visualizationId }));
  }, []);

  const setMode = useCallback((mode: CalculationMode) => {
    setPreferences((prev) => ({ ...prev, mode }));
  }, []);

  const setOrientation = useCallback((orientation: ChartOrientation) => {
    setPreferences((prev) => ({ ...prev, orientation }));
  }, []);

  const setShowLabels = useCallback((showLabels: boolean) => {
    setPreferences((prev) => ({ ...prev, showLabels }));
  }, []);

  const setShowConversions = useCallback((showConversions: boolean) => {
    setPreferences((prev) => ({ ...prev, showConversions }));
  }, []);

  const setShowComparison = useCallback((showComparison: boolean) => {
    setPreferences((prev) => ({ ...prev, showComparison }));
  }, []);

  const setSelectedScenarioType = useCallback(
    (selectedScenarioType: VisualizationPreferences["selectedScenarioType"]) => {
      setPreferences((prev) => ({ ...prev, selectedScenarioType }));
    },
    []
  );

  const resetPreferences = useCallback(() => {
    setPreferences(baselinePreferences);
    if (persistLocally) {
      removeStoredPreferences();
    }
  }, [baselinePreferences, persistLocally]);

  const toggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
  }, []);

  const emitVisualizationChanged = useCallback(
    (visualizationId: string, chartType: ChartType, analysisSection: AnalysisSection) => {
      try {
        void trackToolEvent({
          toolId: TOOL_ID,
          eventName: "visualization_changed",
          metadata: {
            visualizationId,
            chartType,
            analysisSection,
            mode: preferences.mode,
          },
        });
      } catch {
        // Analytics must never interrupt visualization interactions.
      }
    },
    [preferences.mode]
  );

  const emitScenarioComparisonViewed = useCallback(
    (visualizationId?: string) => {
      try {
        void trackToolEvent({
          toolId: TOOL_ID,
          eventName: "scenario_comparison_viewed",
          metadata: {
            analysisSection: "SCENARIO_COMPARISON",
            visualizationId: visualizationId ?? preferences.visualizationId,
            mode: preferences.mode,
          },
        });
      } catch {
        // Analytics must never interrupt visualization interactions.
      }
    },
    [preferences.mode, preferences.visualizationId]
  );

  const emitChartExported = useCallback(
    (exportFormat: ChartExportFormat, chartType?: ChartType) => {
      try {
        void trackToolEvent({
          toolId: TOOL_ID,
          eventName: "chart_exported",
          metadata: {
            exportFormat,
            visualizationId: preferences.visualizationId,
            ...(chartType ? { chartType } : {}),
            analysisSection: preferences.analysisSection,
            mode: preferences.mode,
          },
        });
      } catch {
        // Analytics must never interrupt chart export.
      }
    },
    [preferences.analysisSection, preferences.mode, preferences.visualizationId]
  );

  return {
    preferences,
    updatePreferences,
    setAnalysisSection,
    setVisualizationId,
    setMode,
    setOrientation,
    setShowLabels,
    setShowConversions,
    setShowComparison,
    setSelectedScenarioType,
    resetPreferences,
    compatibility,
    effectiveVisualizationId,
    isFullscreen,
    setIsFullscreen,
    toggleFullscreen,
    emitVisualizationChanged,
    emitScenarioComparisonViewed,
    emitChartExported,
  };
}
