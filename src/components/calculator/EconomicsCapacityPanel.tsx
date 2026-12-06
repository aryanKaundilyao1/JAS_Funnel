"use client";

import { PlusCircle } from "lucide-react";
import { formatCurrency, formatInteger } from "@/lib/calculator";
import type { CapacityResult, EconomicsMetricResult, EconomicsResult } from "@/types/calculator";

export interface EconomicsCapacityPanelProps {
  economics: EconomicsResult;
  capacity: CapacityResult;
  onJumpToEconomics: () => void;
}

type MetricSourceKind = "User input" | "Derived estimate" | "Missing input";

function classifyMetricSource(metric: EconomicsMetricResult): MetricSourceKind {
  if (metric.status !== "AVAILABLE" || metric.value === null) {
    return "Missing input";
  }
  const firstAssumption = metric.assumptions[0] ?? "";
  if (firstAssumption.startsWith("Using explicitly supplied")) {
    return "User input";
  }
  return "Derived estimate";
}

function renderEconomicMetric(
  metric: EconomicsMetricResult,
  currency: EconomicsResult["currency"]
): { text: string; isAvailable: boolean; subtitle?: string; source: MetricSourceKind } {
  const source = classifyMetricSource(metric);
  if (metric.status !== "AVAILABLE" || metric.value === null) {
    return {
      text: "Additional input required",
      isAvailable: false,
      subtitle: metric.reason,
      source,
    };
  }
  return {
    text: formatCurrency(metric.value, currency),
    isAvailable: true,
    subtitle: metric.assumptions[0],
    source,
  };
}

const SOURCE_BADGE_CLASS: Record<MetricSourceKind, string> = {
  "User input": "bg-[#D8ECD6] text-[#2C4A2B]",
  "Derived estimate": "bg-[#E8ECF8] text-[#1F3B8F]",
  "Missing input": "bg-[#E5E4EC] text-[#444651]",
};

/**
 * Displays unit acquisition economics and sales team capacity metrics.
 * Missing inputs strictly render "Additional input required" rather than
 * inventing defaults, and units are matched consistently.
 */
export function EconomicsCapacityPanel({
  economics,
  capacity,
  onJumpToEconomics,
}: EconomicsCapacityPanelProps) {
  const bookedMeetingsAvailable =
    capacity.status === "AVAILABLE" && capacity.bookedMeetingsPerRep !== null;
  const prospectsAvailable = capacity.status === "AVAILABLE" && capacity.prospectsPerRep !== null;

  const bookedMeetingsSubtitle = (() => {
    if (!bookedMeetingsAvailable || capacity.teamSize === null) {
      return capacity.reason;
    }
    const base = `Across ${formatInteger(capacity.teamSize)} sales reps`;
    if (capacity.requiredTeamSizeAtSuppliedProductivity !== null) {
      const gapNote =
        capacity.additionalCapacityNeeded !== null && capacity.additionalCapacityNeeded > 0
          ? `; shortfall of ${formatInteger(capacity.additionalCapacityNeeded)} booked meetings`
          : "; within supplied booked-meeting capacity";
      return `${base} · Est. ${formatInteger(capacity.requiredTeamSizeAtSuppliedProductivity)} reps needed at supplied booked-meeting capacity/rep${gapNote}.`;
    }
    return `${base} · Supply booked-meeting capacity per rep to check team capacity.`;
  })();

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
      text: bookedMeetingsAvailable
        ? formatInteger(capacity.bookedMeetingsPerRep)
        : "Additional input required",
      isAvailable: bookedMeetingsAvailable,
      source: bookedMeetingsAvailable
        ? ("Derived estimate" as MetricSourceKind)
        : ("Missing input" as MetricSourceKind),
      subtitle: bookedMeetingsSubtitle,
    },
    {
      id: "econ-out-ppr",
      label: "Prospects per representative",
      text: prospectsAvailable
        ? formatInteger(capacity.prospectsPerRep)
        : "Additional input required",
      isAvailable: prospectsAvailable,
      source: prospectsAvailable
        ? ("Derived estimate" as MetricSourceKind)
        : ("Missing input" as MetricSourceKind),
      subtitle:
        prospectsAvailable && capacity.teamSize !== null
          ? `Required prospects divided across ${formatInteger(capacity.teamSize)} sales reps.`
          : capacity.reason,
    },
  ];

  const missingUnlocks: string[] = [];
  if (
    economics.cac.status !== "AVAILABLE" ||
    economics.costPerBookedMeeting.status !== "AVAILABLE"
  ) {
    missingUnlocks.push(
      "Acquisition Spend (or unit cost inputs) unlocks CAC, cost per booked meeting, and cost per qualified opportunity."
    );
  }
  if (economics.grossProfitPerDeal.status !== "AVAILABLE") {
    missingUnlocks.push(
      "Gross Margin Rate (%) unlocks gross profit per deal and single-deal break-even acquisition cost."
    );
  }
  if (capacity.status !== "AVAILABLE") {
    missingUnlocks.push(
      "Sales Team Size unlocks booked meetings and prospects required per representative."
    );
  } else if (capacity.reportedCapacityPerRep === null || capacity.reportedCapacityPerRep <= 0) {
    missingUnlocks.push(
      "Booked-Meeting Capacity per Rep unlocks capacity shortfall and estimated reps needed."
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
            Understand your acquisition economics
          </h3>
          <p className="text-[13px] text-[#6E707D]">
            Calculated strictly from user-supplied expenditure, margin, and booked-meeting capacity
            inputs — never fabricated.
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
            <div className="flex items-start justify-between gap-2">
              <p className="font-sans text-[12px] font-bold uppercase tracking-[0.5px] text-[#6E707D]">
                {card.label}
              </p>
              <span
                className={`shrink-0 px-2 py-0.5 rounded-[4px] font-sans text-[10px] font-bold uppercase tracking-[0.3px] ${SOURCE_BADGE_CLASS[card.source]}`}
              >
                {card.source}
              </span>
            </div>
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

      {missingUnlocks.length > 0 ? (
        <div className="p-4 rounded-[8px] bg-[#FAF9FC] border border-[#D5D6E0] text-[13px] text-[#444651]">
          <p className="font-sans font-bold text-[#1A1B21] mb-1">
            Which inputs unlock missing analysis
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[12px] text-[#6E707D]">
            {missingUnlocks.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
