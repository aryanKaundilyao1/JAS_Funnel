"use client";

import {
  AlignLeft,
  BarChart3,
  Filter,
  Grid2x2,
  Sparkles,
  Table2,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { CalculatorReadiness } from "@/hooks/use-calculator";
import {
  buildAccessibleChartSummary,
  buildComparisonVisualizationData,
  buildFunnelVisualizationData,
  buildPictorialVisualizationData,
} from "@/lib/visualization";
import type { CalculationMode, FullCalculatorAnalysis } from "@/types/calculator";
import type { ChartType } from "@/types/visualization";
import { AccessibleDataTable } from "./AccessibleDataTable";
import { ComparisonBarChart } from "./ComparisonBarChart";
import { FunnelChart } from "./FunnelChart";
import { PictorialChart } from "./PictorialChart";

export type PipelineChartView = "funnel" | "hbar" | "vbar" | "pictorial" | "table";

export interface VisualizationWorkspaceProps {
  analysis: FullCalculatorAnalysis;
  mode: CalculationMode;
  showLabels: boolean;
  showConversions: boolean;
  showComparison: boolean;
  onToggleLabels: (value: boolean) => void;
  onToggleConversions: (value: boolean) => void;
  onVisualizationChanged?: (visualizationId: string, chartType: ChartType) => void;
  readiness?: CalculatorReadiness;
  onTryExample?: () => void;
}

interface ChartTabOption {
  id: PipelineChartView;
  label: string;
  icon: LucideIcon;
  visualizationId: string;
  chartType: ChartType;
}

const CHART_VIEWS: readonly ChartTabOption[] = [
  {
    id: "funnel",
    label: "Funnel",
    icon: Filter,
    visualizationId: "required-funnel-stage",
    chartType: "funnel",
  },
  {
    id: "hbar",
    label: "H-Bar",
    icon: AlignLeft,
    visualizationId: "required-vs-current-comparison",
    chartType: "horizontal_bar",
  },
  {
    id: "vbar",
    label: "V-Bar",
    icon: BarChart3,
    visualizationId: "required-vs-current-comparison",
    chartType: "grouped_bar",
  },
  {
    id: "pictorial",
    label: "Pictorial",
    icon: Grid2x2,
    visualizationId: "pictorial-unit-scale",
    chartType: "pictorial",
  },
  {
    id: "table",
    label: "Table",
    icon: Table2,
    visualizationId: "required-funnel-stage",
    chartType: "funnel",
  },
];

/**
 * Pipeline & Funnel visualization switcher for Tab 2 ("Funnel").
 * Supports Funnel, Horizontal Bar, Vertical Bar, Pictorial, and Accessible
 * Data Table views without altering underlying calculator state.
 */
export function VisualizationWorkspace({
  analysis,
  mode,
  showLabels,
  showConversions,
  showComparison,
  onToggleLabels,
  onToggleConversions,
  onVisualizationChanged,
  readiness,
  onTryExample,
}: VisualizationWorkspaceProps) {
  const [activeView, setActiveView] = useState<PipelineChartView>("funnel");

  const funnelDataset = useMemo(
    () => buildFunnelVisualizationData(analysis, mode),
    [analysis, mode]
  );

  const comparisonDataset = useMemo(
    () =>
      buildComparisonVisualizationData(
        analysis,
        mode,
        activeView === "hbar" ? "horizontal" : "vertical"
      ),
    [analysis, mode, activeView]
  );

  const pictorialDataset = useMemo(
    () => buildPictorialVisualizationData(analysis, mode, 20),
    [analysis, mode]
  );

  const tableSummary = useMemo(() => {
    const activeDataset =
      activeView === "pictorial"
        ? pictorialDataset
        : activeView === "hbar" || activeView === "vbar"
          ? comparisonDataset
          : funnelDataset;
    return buildAccessibleChartSummary(activeDataset);
  }, [activeView, comparisonDataset, funnelDataset, pictorialDataset]);

  function handleSelectView(option: ChartTabOption) {
    setActiveView(option.id);
    onVisualizationChanged?.(option.visualizationId, option.chartType);
  }

  if (readiness && readiness.stage !== "complete") {
    return (
      <div className="p-8 rounded-[10px] bg-[#FAF9FC] border border-dashed border-[#D5D6E0] text-center flex flex-col items-center gap-3">
        <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
          Funnel visualization awaits your sales assumptions
        </h3>
        <p className="text-[14px] leading-[20px] text-[#444651] max-w-lg">
          {readiness.missingFields.length > 0
            ? `Enter ${readiness.missingFields.join(", ")} to render live stage counts, conversion rates, and interactive charts.`
            : "Provide valid revenue, deal value, and positive conversion rates to render live funnel visualizations."}
        </p>
        {readiness.stage === "initial" && onTryExample ? (
          <button
            type="button"
            onClick={onTryExample}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] font-sans text-[13px] font-bold text-[#2C4A2B] hover:bg-[#D8ECD6] transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Try an example calculation</span>
          </button>
        ) : null}
      </div>
    );
  }

  if (readiness && readiness.stage !== "complete") {
    return (
      <div className="p-8 rounded-[10px] bg-[#FAF9FC] border border-dashed border-[#D5D6E0] text-center flex flex-col items-center gap-3">
        <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
          Funnel visualization awaits your sales assumptions
        </h3>
        <p className="text-[14px] leading-[20px] text-[#444651] max-w-lg">
          {readiness.missingFields.length > 0
            ? `Enter ${readiness.missingFields.join(", ")} to render live stage counts, conversion rates, and interactive charts.`
            : "Provide valid revenue, deal value, and positive conversion rates to render live funnel visualizations."}
        </p>
        {readiness.stage === "initial" && onTryExample ? (
          <button
            type="button"
            onClick={onTryExample}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] font-sans text-[13px] font-bold text-[#2C4A2B] hover:bg-[#D8ECD6] transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Try an example calculation</span>
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E4EC]">
        <div>
          <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
            Required sales pipeline
          </h3>
          <p className="text-[13px] text-[#6E707D]">
            Switch chart representations without altering underlying calculations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0]"
            role="group"
            aria-label="Chart type selector"
          >
            {CHART_VIEWS.map((option) => {
              const Icon = option.icon;
              const isSelected = activeView === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectView(option)}
                  className={`px-2.5 py-1.5 rounded-[4px] font-sans text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors duration-150 ${
                    isSelected ? "bg-[#1F3B8F] text-white" : "text-[#444651] hover:bg-[#EEEDF4]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeView === "funnel" ? (
        <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#444651]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => onToggleLabels(e.target.checked)}
              className="rounded border-[#D5D6E0] text-[#1F3B8F] focus:ring-[#1F3B8F]"
            />
            <span>Show % of top</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showConversions}
              onChange={(e) => onToggleConversions(e.target.checked)}
              className="rounded border-[#D5D6E0] text-[#1F3B8F] focus:ring-[#1F3B8F]"
            />
            <span>Show stage conversion rates</span>
          </label>
        </div>
      ) : null}

      <div className="min-h-[280px]">
        {activeView === "funnel" ? (
          <FunnelChart
            dataset={funnelDataset}
            showLabels={showLabels}
            showConversions={showConversions}
            showComparison={showComparison}
          />
        ) : null}

        {activeView === "hbar" || activeView === "vbar" ? (
          <ComparisonBarChart
            funnelDataset={funnelDataset}
            comparisonDataset={comparisonDataset}
            orientation={activeView === "hbar" ? "horizontal" : "vertical"}
            showComparison={showComparison}
          />
        ) : null}

        {activeView === "pictorial" ? <PictorialChart dataset={pictorialDataset} /> : null}

        {activeView === "table" ? <AccessibleDataTable summary={tableSummary} /> : null}
      </div>
    </div>
  );
}
