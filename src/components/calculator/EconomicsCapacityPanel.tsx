"use client";

import { PlusCircle } from "lucide-react";
import { formatCurrency, formatInteger } from "@/lib/calculator";
import type { CapacityResult, EconomicsMetricResult, EconomicsResult } from "@/types/calculator";

export interface EconomicsCapacityPanelProps {
  economics: EconomicsResult;
  capacity: CapacityResult;
  onJumpToEconomics: () => void;
}

function renderEconomicMetric(
  metric: EconomicsMetricResult,
  currency: EconomicsResult["currency"]
): { text: string; isAvailable: boolean; subtitle?: string } {
  if (metric.status !== "AVAILABLE" || metric.value === null) {
    return {
      text: "Additional input required",
      isAvailable: false,
      subtitle: metric.reason,
    };
  }
  return {
    text: formatCurrency(metric.value, currency),
    isAvailable: true,
    subtitle: metric.assumptions[0],
  };
}

/**
 * Displays unit acquisition economics and sales team capacity metrics.
 * Missing inputs strictly render "Additional input required" rather than
 * inventing defaults.
 */
export function EconomicsCapacityPanel({
  economics,
  capacity,
  onJumpToEconomics,
}: EconomicsCapacityPanelProps) {
  const cards = [
    {
      id: "econ-out-cac",
      label: "Customer acquisition cost (CAC)",
      ...renderEconomicMetric(economics.cac, economics.currency),
    },
    {
      id: "econ-out-cpm",
      label: "Cost per booked meeting",
      ...renderEconomicMetric(economics.costPerBookedMeeting, economics.currency),
    },
    {
      id: "econ-out-gp",
      label: "Gross profit per deal",
      ...renderEconomicMetric(economics.grossProfitPerDeal, economics.currency),
    },
    {
      id: "econ-out-spend",
      label: "Est. required acquisition spend",
      ...renderEconomicMetric(economics.estimatedRequiredAcquisitionSpend, economics.currency),
    },
    {
      id: "econ-out-mpr",
      label: "Booked meetings per representative",
      text:
        capacity.status === "AVAILABLE" && capacity.bookedMeetingsPerRep !== null
          ? formatInteger(capacity.bookedMeetingsPerRep)
          : "Additional input required",
      isAvailable: capacity.status === "AVAILABLE" && capacity.bookedMeetingsPerRep !== null,
      subtitle:
        capacity.status === "AVAILABLE" && capacity.teamSize !== null
          ? `Across ${formatInteger(capacity.teamSize)} sales reps`
          : capacity.reason,
    },
    {
      id: "econ-out-ppr",
      label: "Prospects per representative",
      text:
        capacity.status === "AVAILABLE" && capacity.prospectsPerRep !== null
          ? formatInteger(capacity.prospectsPerRep)
          : "Additional input required",
      isAvailable: capacity.status === "AVAILABLE" && capacity.prospectsPerRep !== null,
      subtitle:
        capacity.requiredTeamSizeAtSuppliedProductivity !== null
          ? `Est. reps at supplied capacity: ${formatInteger(capacity.requiredTeamSizeAtSuppliedProductivity)}`
          : undefined,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
            Understand your acquisition economics
          </h3>
          <p className="text-[13px] text-[#6E707D]">
            Calculated strictly from user-supplied expenditure, margin, and rep capacity inputs.
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToEconomics}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] font-sans text-[13px] font-bold text-[#2C4A2B] hover:bg-[#D8ECD6] transition-colors"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>Add acquisition inputs</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div
            key={card.id}
            className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-1"
          >
            <p className="font-sans text-[12px] font-bold uppercase tracking-[0.5px] text-[#6E707D]">
              {card.label}
            </p>
            <p
              id={card.id}
              className={
                card.isAvailable
                  ? "font-display text-[20px] leading-[26px] font-bold text-[#1F3B8F] tabular-nums"
                  : "font-display text-[16px] leading-[22px] font-bold text-[#444651]"
              }
            >
              {card.text}
            </p>
            {card.subtitle ? (
              <p className="text-[12px] leading-[17px] text-[#6E707D] mt-0.5">{card.subtitle}</p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
