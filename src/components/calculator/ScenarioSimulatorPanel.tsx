"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { SensitivityCurveChart } from "@/components/visualizations";
import type { CalculatorReadiness } from "@/hooks/use-calculator";
import {
  formatCurrency,
  formatInteger,
  formatPercentage,
  type ScenarioDefinition,
} from "@/lib/calculator";
import { buildSensitivityVisualizationData } from "@/lib/visualization";
import type {
  CalculatorInput,
  ScenarioComparisonResult,
  ScenarioOverrides,
  ScenarioType,
} from "@/types/calculator";
import type { SensitivityVariable } from "@/types/visualization";

export interface ScenarioSimulatorPanelProps {
  input: CalculatorInput;
  baselineResult: ScenarioComparisonResult;
  previewScenario: (scenario: ScenarioDefinition) => ScenarioComparisonResult;
  onScenarioChanged?: (scenarioType: ScenarioType) => void;
  readiness?: CalculatorReadiness;
  onTryExample?: () => void;
}

const SENSITIVITY_OPTIONS: Array<{ value: SensitivityVariable; label: string }> = [
  { value: "qualificationRate", label: "Qualification rate" },
  { value: "contactToBookingRate", label: "Contact-to-booking rate" },
  { value: "meetingAttendanceRate", label: "Meeting attendance rate" },
  { value: "opportunityWinRate", label: "Opportunity win rate" },
  { value: "averageDealValue", label: "Average deal value" },
];

function buildPresetDefinition(
  type: ScenarioType,
  input: CalculatorInput,
  customOverrides: ScenarioOverrides
): ScenarioDefinition {
  switch (type) {
    case "BASELINE":
      return {
        id: "preset-baseline",
        type: "BASELINE",
        label: "Baseline",
        overrides: {},
      };
    case "IMPROVED_CONVERSION": {
      const qual = Math.min(100, Number((input.assumptions.qualificationRate + 15).toFixed(1)));
      return {
        id: "preset-improved-conversion",
        type: "IMPROVED_CONVERSION",
        label: `Improved qualification (${input.assumptions.qualificationRate}% → ${qual}%)`,
        overrides: {
          assumptions: { qualificationRate: qual },
        },
      };
    }
    case "INCREASED_OUTREACH": {
      const booking = Math.min(
        100,
        Number((input.assumptions.contactToBookingRate * 1.5).toFixed(1))
      );
      return {
        id: "preset-increased-outreach",
        type: "INCREASED_OUTREACH",
        label: `Improved booking (${input.assumptions.contactToBookingRate}% → ${booking}%)`,
        overrides: {
          assumptions: { contactToBookingRate: booking },
        },
      };
    }
    case "IMPROVED_DEAL_VALUE": {
      const dealVal = Math.round(input.averageDealValue * 1.25);
      return {
        id: "preset-improved-deal",
        type: "IMPROVED_DEAL_VALUE",
        label: "Higher deal value (+25%)",
        overrides: {
          averageDealValue: dealVal,
        },
      };
    }
    case "CUSTOM":
      return {
        id: "preset-custom",
        type: "CUSTOM",
        label: "Custom scenario",
        overrides: customOverrides,
      };
  }
}

function formatDelta(delta: number, baseline: number): { text: string; toneClass: string } {
  if (delta === 0) {
    return { text: "0 (0.0%)", toneClass: "text-[#6E707D]" };
  }
  const pct = baseline > 0 ? ((delta / baseline) * 100).toFixed(1) : "0.0";
  const sign = delta > 0 ? "+" : "";
  const toneClass = delta < 0 ? "text-[#2C4A2B] font-bold" : "text-[#9A5B00]";
  return {
    text: `${sign}${formatInteger(delta)} (${sign}${pct}%)`,
    toneClass,
  };
}

/**
 * Interactive Scenario & Sensitivity tab panel.
 * Models `BASELINE`, `IMPROVED_CONVERSION`, `INCREASED_OUTREACH`,
 * `IMPROVED_DEAL_VALUE`, and `CUSTOM` without mutating baseline inputs.
 */
export function ScenarioSimulatorPanel({
  input,
  baselineResult,
  previewScenario,
  onScenarioChanged,
  readiness,
  onTryExample,
}: ScenarioSimulatorPanelProps) {
  const [selectedType, setSelectedType] = useState<ScenarioType>("IMPROVED_CONVERSION");
  const [customOverrides, setCustomOverrides] = useState<ScenarioOverrides>({});
  const [sensitivityVar, setSensitivityVar] = useState<SensitivityVariable>("qualificationRate");

  // Clear custom scenario overrides whenever calculator is reset to neutral initial state.
  useEffect(() => {
    if (readiness && !readiness.hasAnyCoreInput) {
      setCustomOverrides({});
      setSelectedType("IMPROVED_CONVERSION");
    }
  }, [readiness]);

  const activeScenarioDef = useMemo(
    () => buildPresetDefinition(selectedType, input, customOverrides),
    [selectedType, input, customOverrides]
  );

  const scenarioComparison = useMemo(
    () => previewScenario(activeScenarioDef),
    [activeScenarioDef, previewScenario]
  );

  const sensitivityDataset = useMemo(
    () => buildSensitivityVisualizationData(input, sensitivityVar, input.mode, 9),
    [input, sensitivityVar]
  );

  const activeBaselineResult =
    input.mode === "gap" ? baselineResult.incrementalGapResult : baselineResult.totalTargetResult;

  const activeScenarioResult =
    input.mode === "gap"
      ? scenarioComparison.incrementalGapResult
      : scenarioComparison.totalTargetResult;

  const isBaselineValid = activeBaselineResult.status === "VALID";
  const isScenarioValid = activeScenarioResult.status === "VALID";

  const baseFunnel = activeBaselineResult.requiredFunnel;
  const scenFunnel = activeScenarioResult.requiredFunnel;

  const rows = [
    {
      label: "Required prospects",
      baseline: baseFunnel.prospects,
      scenario: scenFunnel.prospects,
    },
    {
      label: "Required booked meetings",
      baseline: baseFunnel.bookedMeetings,
      scenario: scenFunnel.bookedMeetings,
    },
    {
      label: "Required attended meetings",
      baseline: baseFunnel.attendedMeetings,
      scenario: scenFunnel.attendedMeetings,
    },
    {
      label: "Required qualified opportunities",
      baseline: baseFunnel.qualifiedOpportunities,
      scenario: scenFunnel.qualifiedOpportunities,
    },
    {
      label: "Required deals",
      baseline: baseFunnel.wonDeals,
      scenario: scenFunnel.wonDeals,
    },
  ];

  const baselineSensitivityLabel =
    sensitivityVar === "averageDealValue"
      ? formatCurrency(input.averageDealValue, input.currency)
      : formatPercentage(input.assumptions[sensitivityVar], 1);

  function handlePresetChange(nextType: ScenarioType) {
    setSelectedType(nextType);
    onScenarioChanged?.(nextType);
  }

  function handleResetScenario() {
    setSelectedType("BASELINE");
    setCustomOverrides({});
    onScenarioChanged?.("BASELINE");
  }

  if (readiness && readiness.stage !== "complete") {
    return (
      <div className="p-8 rounded-[10px] bg-[#FAF9FC] border border-dashed border-[#D5D6E0] text-center flex flex-col items-center gap-3">
        <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
          Complete your baseline sales assumptions to explore improvement scenarios.
        </h3>
        <p className="text-[14px] leading-[20px] text-[#444651] max-w-lg">
          {readiness.missingFields.length > 0
            ? `Still needed: ${readiness.missingFields.join(", ")}.`
            : "Supply valid baseline assumptions to compare hypothetical improvements."}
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
          Complete your baseline sales assumptions to explore improvement scenarios.
        </h3>
        <p className="text-[14px] leading-[20px] text-[#444651] max-w-lg">
          {readiness.missingFields.length > 0
            ? `Still needed: ${readiness.missingFields.join(", ")}.`
            : "Supply valid baseline assumptions to compare hypothetical improvements."}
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
              What if your sales performance improves?
            </h3>
            <span className="px-2 py-0.5 rounded-[4px] bg-[#E8ECF8] text-[#1F3B8F] font-sans text-[11px] font-bold uppercase tracking-[0.4px]">
              Hypothetical comparison
            </span>
          </div>
          <p className="text-[13px] text-[#6E707D] mt-0.5">
            Illustrative scenario modeling — never alters or overwrites your baseline calculator
            inputs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="scenario-preset" className="sr-only">
            Scenario preset
          </label>
          <select
            id="scenario-preset"
            value={selectedType}
            onChange={(e) => handlePresetChange(e.target.value as ScenarioType)}
            className="min-h-[40px] px-3 rounded-[8px] border border-[#D5D6E0] bg-white font-sans text-[13px] font-bold text-[#1A1B21]"
          >
            <option value="BASELINE">Baseline (Current assumptions)</option>
            <option value="IMPROVED_CONVERSION">
              Improved qualification ({input.assumptions.qualificationRate}% →{" "}
              {Math.min(100, Number((input.assumptions.qualificationRate + 15).toFixed(1)))}%)
            </option>
            <option value="INCREASED_OUTREACH">
              Improved booking ({input.assumptions.contactToBookingRate}% →{" "}
              {Math.min(100, Number((input.assumptions.contactToBookingRate * 1.5).toFixed(1)))}%)
            </option>
            <option value="IMPROVED_DEAL_VALUE">Higher deal value (+25%)</option>
            <option value="CUSTOM">Custom scenario</option>
          </select>

          <Button type="button" variant="ghost" size="sm" onClick={handleResetScenario}>
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {selectedType === "CUSTOM" ? (
        <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label
              htmlFor="custom-booking-rate"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Contact-to-booking (%)
            </label>
            <input
              id="custom-booking-rate"
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={
                customOverrides.assumptions?.contactToBookingRate ??
                input.assumptions.contactToBookingRate
              }
              onChange={(e) => {
                const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                setCustomOverrides((prev) => ({
                  ...prev,
                  assumptions: { ...(prev.assumptions ?? {}), contactToBookingRate: val },
                }));
              }}
              className="w-full min-h-[38px] px-2.5 rounded-[6px] border border-[#D5D6E0] bg-white font-mono text-[14px] tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="custom-attendance-rate"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Meeting attendance (%)
            </label>
            <input
              id="custom-attendance-rate"
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={
                customOverrides.assumptions?.meetingAttendanceRate ??
                input.assumptions.meetingAttendanceRate
              }
              onChange={(e) => {
                const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                setCustomOverrides((prev) => ({
                  ...prev,
                  assumptions: { ...(prev.assumptions ?? {}), meetingAttendanceRate: val },
                }));
              }}
              className="w-full min-h-[38px] px-2.5 rounded-[6px] border border-[#D5D6E0] bg-white font-mono text-[14px] tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="custom-qual-rate"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Qualification rate (%)
            </label>
            <input
              id="custom-qual-rate"
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={
                customOverrides.assumptions?.qualificationRate ??
                input.assumptions.qualificationRate
              }
              onChange={(e) => {
                const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                setCustomOverrides((prev) => ({
                  ...prev,
                  assumptions: { ...(prev.assumptions ?? {}), qualificationRate: val },
                }));
              }}
              className="w-full min-h-[38px] px-2.5 rounded-[6px] border border-[#D5D6E0] bg-white font-mono text-[14px] tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="custom-win-rate"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Opportunity win rate (%)
            </label>
            <input
              id="custom-win-rate"
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={
                customOverrides.assumptions?.opportunityWinRate ??
                input.assumptions.opportunityWinRate
              }
              onChange={(e) => {
                const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                setCustomOverrides((prev) => ({
                  ...prev,
                  assumptions: { ...(prev.assumptions ?? {}), opportunityWinRate: val },
                }));
              }}
              className="w-full min-h-[38px] px-2.5 rounded-[6px] border border-[#D5D6E0] bg-white font-mono text-[14px] tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="custom-deal-val"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Average deal value ({input.currency})
            </label>
            <input
              id="custom-deal-val"
              type="number"
              min={0}
              value={customOverrides.averageDealValue ?? input.averageDealValue}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value) || 0);
                setCustomOverrides((prev) => ({
                  ...prev,
                  averageDealValue: val,
                }));
              }}
              className="w-full min-h-[38px] px-2.5 rounded-[6px] border border-[#D5D6E0] bg-white font-mono text-[14px] tabular-nums"
            />
          </div>
        </div>
      ) : null}

      {/* Current vs. Proposed Assumptions Summary */}
      <div className="p-3.5 rounded-[8px] bg-[#FAF9FC] border border-[#D5D6E0]">
        <p className="font-sans text-[12px] font-bold uppercase tracking-[0.5px] text-[#444651] mb-2">
          Current vs. Proposed Assumptions (Hypothetical)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[12px]">
          {[
            {
              label: "Contact-to-booking",
              base: formatPercentage(scenarioComparison.originalAssumptions.contactToBookingRate),
              next: formatPercentage(scenarioComparison.modifiedAssumptions.contactToBookingRate),
              changed:
                scenarioComparison.originalAssumptions.contactToBookingRate !==
                scenarioComparison.modifiedAssumptions.contactToBookingRate,
            },
            {
              label: "Attendance",
              base: formatPercentage(scenarioComparison.originalAssumptions.meetingAttendanceRate),
              next: formatPercentage(scenarioComparison.modifiedAssumptions.meetingAttendanceRate),
              changed:
                scenarioComparison.originalAssumptions.meetingAttendanceRate !==
                scenarioComparison.modifiedAssumptions.meetingAttendanceRate,
            },
            {
              label: "Qualification",
              base: formatPercentage(scenarioComparison.originalAssumptions.qualificationRate),
              next: formatPercentage(scenarioComparison.modifiedAssumptions.qualificationRate),
              changed:
                scenarioComparison.originalAssumptions.qualificationRate !==
                scenarioComparison.modifiedAssumptions.qualificationRate,
            },
            {
              label: "Win rate",
              base: formatPercentage(scenarioComparison.originalAssumptions.opportunityWinRate),
              next: formatPercentage(scenarioComparison.modifiedAssumptions.opportunityWinRate),
              changed:
                scenarioComparison.originalAssumptions.opportunityWinRate !==
                scenarioComparison.modifiedAssumptions.opportunityWinRate,
            },
            {
              label: "Avg deal value",
              base: formatCurrency(input.averageDealValue, input.currency),
              next: formatCurrency(
                activeScenarioDef.overrides.averageDealValue ?? input.averageDealValue,
                input.currency
              ),
              changed:
                (activeScenarioDef.overrides.averageDealValue ?? input.averageDealValue) !==
                input.averageDealValue,
            },
          ].map((item) => (
            <div
              key={item.label}
              className={`p-2 rounded-[6px] border ${
                item.changed ? "bg-[#F2F8F1] border-[#D8ECD6]" : "bg-white border-[#E5E4EC]"
              }`}
            >
              <p className="text-[#6E707D] font-bold">{item.label}</p>
              <p className="font-mono text-[#1A1B21] mt-0.5">
                {item.base} →{" "}
                <span className={item.changed ? "text-[#2C4A2B] font-bold" : ""}>{item.next}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto border border-[#D5D6E0] rounded-[8px]">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[#F4F3F8] border-b border-[#D5D6E0] font-sans text-[12px] font-bold text-[#444651]">
            <tr>
              <th className="p-3.5">Pipeline metric</th>
              <th className="p-3.5 text-right">Baseline</th>
              <th className="p-3.5 text-right">Scenario</th>
              <th className="p-3.5 text-right">Difference</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E4EC] text-[14px]">
            {rows.map((row) => {
              const canCompare = isBaselineValid && isScenarioValid;
              const delta = row.scenario - row.baseline;
              const formatted = canCompare
                ? formatDelta(delta, row.baseline)
                : { text: "—", toneClass: "text-[#6E707D]" };

              return (
                <tr key={row.label}>
                  <td className="p-3.5 font-sans font-bold text-[#1A1B21]">{row.label}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums">
                    {isBaselineValid ? formatInteger(row.baseline) : "—"}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-[#1F3B8F] font-bold">
                    {isScenarioValid ? formatInteger(row.scenario) : "—"}
                  </td>
                  <td className={`p-3.5 text-right font-mono tabular-nums ${formatted.toneClass}`}>
                    {formatted.text}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Trade-off & Feasibility Notes */}
      <div className="p-4 rounded-[8px] bg-[#FAF9FC] border border-[#D5D6E0] flex flex-col gap-1.5 text-[13px] text-[#444651]">
        <p className="font-sans font-bold text-[#1A1B21]">
          Trade-off &amp; Feasibility Notes (Hypothetical)
        </p>
        <p>
          Higher conversion rates reduce required top-of-funnel outreach and meeting volume, while a
          higher average deal value reduces required closed deals—though upmarket deal sizes can
          lengthen sales cycles.
        </p>
        <p className="text-[#6E707D]">
          {input.economics?.acquisitionSpend !== undefined
            ? "Note: Implementation difficulty, ramp time, and enablement effort are not modeled in this scenario comparison."
            : "Note: Implementation difficulty, ramp time, and incremental cost are not modeled because acquisition cost inputs are absent."}
        </p>
        {scenarioComparison.warnings.length > 0 ? (
          <ul className="list-disc pl-5 text-[#9A5B00] mt-1">
            {scenarioComparison.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-end gap-2">
          <label
            htmlFor="sensitivity-variable"
            className="font-sans text-[13px] font-bold text-[#444651]"
          >
            Sensitivity variable:
          </label>
          <select
            id="sensitivity-variable"
            value={sensitivityVar}
            onChange={(e) => setSensitivityVar(e.target.value as SensitivityVariable)}
            className="min-h-[36px] px-2.5 rounded-[6px] border border-[#D5D6E0] bg-white font-sans text-[13px] text-[#1A1B21]"
          >
            {SENSITIVITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <SensitivityCurveChart
          dataset={sensitivityDataset}
          baselineLabel={baselineSensitivityLabel}
        />
      </div>
    </div>
  );
}
