"use client";

import { AlertBanner } from "@/components/ui";
import { formatCurrency, formatInteger, formatPercentage } from "@/lib/calculator";
import type { CalculationMode, FullCalculatorAnalysis } from "@/types/calculator";

export interface KpiSummaryCardsProps {
  analysis: FullCalculatorAnalysis;
  mode: CalculationMode;
  onModeChange: (mode: CalculationMode) => void;
}

/**
 * Displays the planning mode toggle (`gap` | `total`), 4 primary KPI cards,
 * and deterministic `#deal-value-error` (`UNAVAILABLE`) / `#impossible-warning`
 * (`IMPOSSIBLE`) banners when inputs cannot produce a valid funnel.
 */
export function KpiSummaryCards({ analysis, mode, onModeChange }: KpiSummaryCardsProps) {
  const activeResult = mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
  const { revenueSummary } = analysis;

  const isUnavailable = activeResult.status === "UNAVAILABLE";
  const isImpossible = activeResult.status === "IMPOSSIBLE";

  const attainmentPct = revenueSummary.attainmentPercentage;
  const attainmentBarWidth = attainmentPct !== null ? Math.min(100, Math.max(0, attainmentPct)) : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-[20px] leading-[28px] font-semibold text-[#1A1B21]">
          Results summary
        </h2>

        <div
          className="inline-flex items-center p-1 rounded-[8px] bg-[#EEEDF4] border border-[#D5D6E0] no-print"
          role="group"
          aria-label="Planning mode"
        >
          <button
            type="button"
            aria-pressed={mode === "gap"}
            onClick={() => onModeChange("gap")}
            className={`px-4 py-1.5 rounded-[4px] font-sans text-[13px] font-bold transition-colors duration-150 ${
              mode === "gap"
                ? "bg-white text-[#1F3B8F] shadow-sm"
                : "text-[#444651] hover:text-[#1A1B21]"
            }`}
          >
            Remaining revenue gap
          </button>
          <button
            type="button"
            aria-pressed={mode === "total"}
            onClick={() => onModeChange("total")}
            className={`px-4 py-1.5 rounded-[4px] font-sans text-[13px] font-bold transition-colors duration-150 ${
              mode === "total"
                ? "bg-white text-[#1F3B8F] shadow-sm"
                : "text-[#444651] hover:text-[#1A1B21]"
            }`}
          >
            Total revenue target
          </button>
        </div>
      </div>

      {isUnavailable ? (
        <div id="deal-value-error">
          <AlertBanner variant="error" title="Average deal value required">
            {activeResult.statusReason ??
              "A positive average deal value is required to calculate required deals and funnel stages."}
          </AlertBanner>
        </div>
      ) : null}

      {isImpossible ? (
        <div id="impossible-warning">
          <AlertBanner variant="error" title="Target unachievable under current conversion rates">
            {activeResult.statusReason ??
              "Target cannot be achieved under current assumptions because one or more conversion rates are 0%."}
          </AlertBanner>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3.5">
        {/* Card 1: Revenue Gap / Surplus */}
        <div className="p-4 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] min-w-0">
          <p className="font-sans text-[11px] leading-[15px] font-bold uppercase tracking-[0.6px] text-[#2C4A2B] mb-1">
            {revenueSummary.revenueSurplus > 0 ? "Revenue surplus" : "Revenue gap"}
          </p>
          <p className="font-display text-[22px] xl:text-[24px] leading-[28px] xl:leading-[30px] font-semibold text-[#2C4A2B] tabular-nums">
            {formatCurrency(
              revenueSummary.revenueSurplus > 0
                ? revenueSummary.revenueSurplus
                : revenueSummary.revenueGap,
              activeResult.currency
            )}
          </p>
          <p className="text-[12px] leading-[17px] text-[#2C4A2B] mt-1">
            {revenueSummary.revenueSurplus > 0
              ? "Expected revenue exceeds target"
              : "Remaining target revenue"}
          </p>
        </div>

        {/* Card 2: Target Attainment % */}
        <div className="p-4 rounded-[12px] bg-white border border-[#D5D6E0] min-w-0">
          <p className="font-sans text-[11px] leading-[15px] font-bold uppercase tracking-[0.6px] text-[#444651] mb-1">
            Target attainment
          </p>
          <p className="font-display text-[22px] xl:text-[24px] leading-[28px] xl:leading-[30px] font-semibold text-[#1F3B8F] tabular-nums">
            {attainmentPct !== null ? formatPercentage(attainmentPct, 0) : "—"}
          </p>
          <div className="w-full h-2 rounded-full bg-[#EEEDF4] mt-2 overflow-hidden">
            <div
              className="h-full bg-[#1F3B8F] rounded-full transition-all duration-200"
              style={{ width: `${attainmentBarWidth}%` }}
            />
          </div>
          <p className="text-[12px] leading-[17px] text-[#6E707D] mt-1.5">
            Expected vs. target revenue
          </p>
        </div>

        {/* Card 3: Nominal Qualified Pipeline */}
        <div className="p-4 rounded-[12px] bg-white border border-[#D5D6E0] min-w-0">
          <p className="font-sans text-[11px] leading-[15px] font-bold uppercase tracking-[0.6px] text-[#444651] mb-1">
            Required nominal pipeline
          </p>
          <p className="font-display text-[22px] xl:text-[24px] leading-[28px] xl:leading-[30px] font-semibold text-[#1A1B21] tabular-nums">
            {activeResult.status === "VALID"
              ? formatCurrency(activeResult.nominalQualifiedPipelineValue, activeResult.currency)
              : "—"}
          </p>
          <p className="text-[12px] leading-[17px] text-[#6E707D] mt-1">
            Planning pipeline ({mode === "gap" ? "Remaining gap" : "Total target"}) — not guaranteed
            revenue
          </p>
        </div>

        {/* Card 4: Required Deals */}
        <div className="p-4 rounded-[12px] bg-white border border-[#D5D6E0] min-w-0">
          <p className="font-sans text-[11px] leading-[15px] font-bold uppercase tracking-[0.6px] text-[#444651] mb-1">
            Required deals
          </p>
          <p className="font-display text-[22px] xl:text-[24px] leading-[28px] xl:leading-[30px] font-semibold text-[#1A1B21] tabular-nums">
            {activeResult.status === "VALID"
              ? formatInteger(activeResult.requiredFunnel.wonDeals)
              : "—"}
          </p>
          <p className="text-[12px] leading-[17px] text-[#6E707D] mt-1">
            {mode === "gap" ? "Additional deals (Gap mode)" : "Total deals (Target mode)"}
          </p>
        </div>
      </div>
    </div>
  );
}
