"use client";

import { formatCurrency, formatPercentage } from "@/lib/calculator";
import type { RevenueProgressDataset } from "@/types/visualization";

export interface RevenueDonutChartProps {
  dataset: RevenueProgressDataset;
}

const RING_RADIUS = 48;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Renders the Overview revenue attainment donut chart using
 * `buildRevenueProgressData` output. Caps visual ring at 100% while displaying
 * actual attainment % in the center.
 */
export function RevenueDonutChart({ dataset }: RevenueDonutChartProps) {
  const completionRatio = Math.min(100, Math.max(0, dataset.ringCompletionPct)) / 100;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - completionRatio);

  const displayPct =
    dataset.actualAttainmentPct !== null ? formatPercentage(dataset.actualAttainmentPct, 0) : "—";

  return (
    <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#E5E4EC] flex flex-col items-center">
      <div className="relative w-44 h-44 flex items-center justify-center mb-4">
        <svg
          viewBox="0 0 120 120"
          className="w-44 h-44 -rotate-90"
          role="img"
          aria-label={`Revenue attainment chart: ${displayPct} of target`}
        >
          <circle cx="60" cy="60" r={RING_RADIUS} fill="none" stroke="#D8ECD6" strokeWidth="14" />
          <circle
            cx="60"
            cy="60"
            r={RING_RADIUS}
            fill="none"
            stroke="#1F3B8F"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE.toFixed(2)}
            strokeDashoffset={strokeDashoffset.toFixed(2)}
            className="transition-[stroke-dashoffset] duration-200 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="font-display text-[32px] leading-[38px] font-semibold text-[#1F3B8F] tabular-nums">
            {displayPct}
          </span>
          <span className="font-sans text-[12px] font-bold tracking-[0.8px] uppercase text-[#444651]">
            Attainment
          </span>
        </div>
      </div>

      {dataset.status === "UNAVAILABLE" && dataset.reason ? (
        <p className="text-[13px] text-[#444651] text-center mb-3">{dataset.reason}</p>
      ) : null}

      <div className="w-full flex flex-col gap-1.5 text-[14px] leading-[20px]">
        <div className="flex justify-between gap-2">
          <span className="text-[#444651]">Target revenue</span>
          <span className="font-mono font-medium text-[#1A1B21] tabular-nums">
            {formatCurrency(dataset.targetRevenue, dataset.currency)}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[#444651]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#1F3B8F]" aria-hidden="true" />
            Expected revenue
          </span>
          <span className="font-mono font-medium text-[#1A1B21] tabular-nums">
            {formatCurrency(dataset.expectedRevenue, dataset.currency)}
          </span>
        </div>
        {dataset.revenueSurplus > 0 ? (
          <div className="flex justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[#2C4A2B]">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#2E6B34]" aria-hidden="true" />
              Revenue surplus
            </span>
            <span className="font-mono font-medium text-[#2C4A2B] tabular-nums">
              {formatCurrency(dataset.revenueSurplus, dataset.currency)}
            </span>
          </div>
        ) : (
          <div className="flex justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[#444651]">
              <span
                className="w-2.5 h-2.5 rounded-[2px] bg-[#D8ECD6] border border-[#D5D6E0]"
                aria-hidden="true"
              />
              Remaining gap
            </span>
            <span className="font-mono font-medium text-[#1A1B21] tabular-nums">
              {formatCurrency(dataset.revenueGap, dataset.currency)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
