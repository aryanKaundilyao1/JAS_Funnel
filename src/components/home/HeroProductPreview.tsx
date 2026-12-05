"use client";

import { useId, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, Filter, SlidersHorizontal, TrendingUp } from "lucide-react";

type PreviewTabId = "funnel" | "gap" | "scenarios";

interface PreviewTab {
  id: PreviewTabId;
  label: string;
  icon: typeof Filter;
}

const PREVIEW_TABS: readonly PreviewTab[] = [
  { id: "funnel", label: "Funnel", icon: Filter },
  { id: "gap", label: "Gap", icon: TrendingUp },
  { id: "scenarios", label: "Scenarios", icon: SlidersHorizontal },
] as const;

const FUNNEL_STAGES = [
  { label: "Prospects", value: "1,500", width: "100%", barClass: "bg-[#1F3B8F]" },
  { label: "Booked meetings", value: "150", width: "68%", barClass: "bg-[#1F3B8F]/85" },
  { label: "Attended meetings", value: "120", width: "54%", barClass: "bg-[#1F3B8F]/70" },
  { label: "Qualified opportunities", value: "30", width: "34%", barClass: "bg-[#2C4A2B]" },
  { label: "Closed deals", value: "6", width: "18%", barClass: "bg-[#1E3A1D]" },
] as const;

const SCENARIO_ROWS = [
  {
    name: "Baseline volume",
    lever: "Current conversion rates",
    prospects: "1,500",
    meetings: "150",
    deals: "6 deals",
    highlight: false,
  },
  {
    name: "+5% Win rate",
    lever: "20% -> 25% close rate",
    prospects: "1,200",
    meetings: "120",
    deals: "6 deals",
    highlight: true,
  },
  {
    name: "+25% Deal size",
    lever: "$10k -> $12.5k ACV",
    prospects: "1,200",
    meetings: "120",
    deals: "5 deals",
    highlight: false,
  },
] as const;

export function HeroProductPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTabId>("funnel");
  const baseId = useId();

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % PREVIEW_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + PREVIEW_TABS.length) % PREVIEW_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = PREVIEW_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = PREVIEW_TABS[nextIndex];
      if (!nextTab) {
        return;
      }
      setActiveTab(nextTab.id);
      const target = document.getElementById(`${baseId}-tab-${nextTab.id}`);
      target?.focus();
    }
  };

  const activePanelId = `${baseId}-panel-${activeTab}`;
  const activeTabButtonId = `${baseId}-tab-${activeTab}`;

  return (
    <div className="rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] shadow-[0_12px_32px_rgba(26,27,33,0.06)] overflow-hidden transition-shadow duration-200 hover:shadow-[0_16px_40px_rgba(31,59,143,0.09)]">
      {/* Window Chrome */}
      <div className="px-4 sm:px-6 py-4 bg-[#F4F3F8] border-b border-[#D5D6E0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-[family-name:var(--font-display)] text-[18px] leading-[24px] font-bold text-[#1F3B8F]">
              JAS Funnel
            </span>
            <span className="px-2 py-0.5 rounded-[4px] bg-[#EEEDF4] text-[#444651] font-sans text-[12px] font-bold leading-[16px] tracking-[0.4px]">
              Illustrative example
            </span>
          </div>
          <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
            Sales Funnel &amp; Revenue Gap Calculator
          </p>
        </div>

        {/* Visualization Switcher */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] self-start sm:self-auto"
          role="tablist"
          aria-label="Preview diagnostic views"
        >
          {PREVIEW_TABS.map((tab, index) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`${baseId}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`${baseId}-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-[6px] font-sans text-[13px] font-bold leading-[18px] transition-all duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] ${
                  isSelected
                    ? "bg-[#1F3B8F] text-white shadow-xs"
                    : "text-[#444651] hover:bg-[#F4F3F8] hover:text-[#1F3B8F]"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview Body */}
      <div
        id={activePanelId}
        role="tabpanel"
        aria-labelledby={activeTabButtonId}
        className="p-4 sm:p-6 flex flex-col gap-5 sm:gap-6"
      >
        {/* 3 Headline Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="p-3 sm:p-4 rounded-[8px] bg-[#F4F3F8] border border-[#E5E4EC]">
            <p className="font-sans text-[13px] leading-[18px] text-[#444651] mb-1">
              Revenue target
            </p>
            <p className="font-[family-name:var(--font-display)] text-[20px] sm:text-[24px] leading-[28px] sm:leading-[30px] font-semibold text-[#1F3B8F] tabular-nums">
              $100,000
            </p>
          </div>
          <div className="p-3 sm:p-4 rounded-[8px] bg-[#F4F3F8] border border-[#E5E4EC]">
            <p className="font-sans text-[13px] leading-[18px] text-[#444651] mb-1">Revenue gap</p>
            <p className="font-[family-name:var(--font-display)] text-[20px] sm:text-[24px] leading-[28px] sm:leading-[30px] font-semibold text-[#1F3B8F] tabular-nums">
              $60,000
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 p-3 sm:p-4 rounded-[8px] bg-[#F4F3F8] border border-[#E5E4EC] flex sm:block items-center justify-between">
            <p className="font-sans text-[13px] leading-[18px] text-[#444651] sm:mb-1">
              Additional booked meetings
            </p>
            <p className="font-[family-name:var(--font-display)] text-[20px] sm:text-[24px] leading-[28px] sm:leading-[30px] font-semibold text-[#1F3B8F] tabular-nums">
              150
            </p>
          </div>
        </div>

        {/* Dynamic Tab Content */}
        {activeTab === "funnel" && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-6 items-center">
            {/* Miniature Sales Funnel */}
            <div className="sm:col-span-7 flex flex-col gap-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="font-sans text-[13px] font-bold leading-[18px] text-[#1A1B21]">
                  Incremental pipeline required
                </span>
                <span className="font-mono text-[13px] font-medium text-[#6E707D]">
                  Example data
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {FUNNEL_STAGES.map((stage) => (
                  <div key={stage.label} className="flex items-center justify-between gap-2.5">
                    <span className="font-sans text-[13px] sm:text-[14px] leading-[20px] text-[#444651] w-32 sm:w-36 shrink-0 truncate">
                      {stage.label}
                    </span>
                    <div className="flex-1 h-3 rounded-[4px] bg-[#EEEDF4] overflow-hidden">
                      <div
                        className={`h-full rounded-[4px] transition-all duration-300 ${stage.barClass}`}
                        style={{ width: stage.width }}
                      />
                    </div>
                    <span className="font-mono text-[13px] sm:text-[14px] font-medium text-[#1A1B21] tabular-nums w-12 text-right">
                      {stage.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Compact Circular Revenue Progress Chart */}
            <div className="sm:col-span-5 flex flex-col items-center p-4 rounded-[8px] bg-[#F4F3F8] border border-[#E5E4EC]">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center mb-2.5">
                <svg
                  viewBox="0 0 120 120"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label="Expected target attainment 40 percent"
                >
                  <circle cx="60" cy="60" r="48" fill="none" stroke="#D8ECD6" strokeWidth="14" />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="#1F3B8F"
                    strokeWidth="14"
                    strokeDasharray="301.59"
                    strokeDashoffset="180.95"
                    strokeLinecap="butt"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-[family-name:var(--font-display)] text-[22px] sm:text-[24px] leading-[28px] font-semibold text-[#1F3B8F] tabular-nums">
                    40%
                  </span>
                  <span className="font-sans text-[11px] font-bold uppercase tracking-[0.6px] text-[#444651]">
                    Attainment
                  </span>
                </div>
              </div>
              <div className="w-full flex flex-col gap-1.5 text-[13px] leading-[18px]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#444651]">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#1F3B8F]" aria-hidden="true" />
                    Expected revenue
                  </span>
                  <span className="font-mono font-medium text-[#1A1B21] tabular-nums">$40,000</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[#444651]">
                    <span
                      className="w-2.5 h-2.5 rounded-[2px] bg-[#D8ECD6] border border-[#D5D6E0]"
                      aria-hidden="true"
                    />
                    Remaining gap
                  </span>
                  <span className="font-mono font-medium text-[#1A1B21] tabular-nums">$60,000</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "gap" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[13px] font-bold leading-[18px] text-[#1A1B21]">
                Revenue gap decomposition (illustrative)
              </span>
              <span className="font-mono text-[13px] font-medium text-[#6E707D]">
                $10,000 avg. deal
              </span>
            </div>

            <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#E5E4EC] flex flex-col gap-3">
              <div className="flex items-center justify-between text-[13px] font-bold text-[#444651]">
                <span>Expected run-rate: $40,000 (40%)</span>
                <span>Gap to close: $60,000 (60%)</span>
              </div>
              <div className="w-full h-4 rounded-[4px] bg-[#D8ECD6] overflow-hidden flex">
                <div className="h-full w-[40%] bg-[#1F3B8F]" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <div className="p-2.5 rounded-[6px] bg-[#FFFFFF] border border-[#D5D6E0]">
                  <p className="text-[12px] text-[#444651]">Prospect -&gt; Booked</p>
                  <p className="font-mono text-[14px] font-bold text-[#1F3B8F] tabular-nums">10%</p>
                </div>
                <div className="p-2.5 rounded-[6px] bg-[#FFFFFF] border border-[#D5D6E0]">
                  <p className="text-[12px] text-[#444651]">Attendance</p>
                  <p className="font-mono text-[14px] font-bold text-[#1F3B8F] tabular-nums">80%</p>
                </div>
                <div className="p-2.5 rounded-[6px] bg-[#FFFFFF] border border-[#D5D6E0]">
                  <p className="text-[12px] text-[#444651]">Qualification</p>
                  <p className="font-mono text-[14px] font-bold text-[#2C4A2B] tabular-nums">25%</p>
                </div>
                <div className="p-2.5 rounded-[6px] bg-[#FFFFFF] border border-[#D5D6E0]">
                  <p className="text-[12px] text-[#444651]">Close rate</p>
                  <p className="font-mono text-[14px] font-bold text-[#1E3A1D] tabular-nums">20%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "scenarios" && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-sans text-[13px] font-bold leading-[18px] text-[#1A1B21]">
                What-if sensitivity levers (illustrative)
              </span>
              <span className="font-mono text-[13px] font-medium text-[#6E707D]">
                Target: $60k gap
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {SCENARIO_ROWS.map((row) => (
                <div
                  key={row.name}
                  className={`p-3 rounded-[8px] border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
                    row.highlight
                      ? "bg-[#F2F8F1] border-[#D8ECD6]"
                      : "bg-[#F4F3F8] border-[#E5E4EC]"
                  }`}
                >
                  <div>
                    <p className="font-sans text-[14px] font-bold text-[#1A1B21]">{row.name}</p>
                    <p className="font-sans text-[12px] text-[#444651]">{row.lever}</p>
                  </div>
                  <div className="flex items-center gap-4 font-mono text-[13px] tabular-nums">
                    <span className="text-[#444651]">
                      <strong className="text-[#1F3B8F]">{row.prospects}</strong> prospects
                    </span>
                    <span className="text-[#444651]">
                      <strong className="text-[#1F3B8F]">{row.meetings}</strong> mtgs
                    </span>
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#1E3A1D] font-bold">
                      {row.deals}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Preview Footer */}
        <div className="pt-4 border-t border-[#E5E4EC] flex flex-wrap items-center justify-between gap-3">
          <span className="font-sans text-[13px] leading-[18px] text-[#6E707D]">
            Example data — interactive calculations run in JAS Funnel
          </span>
          <Link
            href="/funnel"
            className="group inline-flex items-center gap-1.5 font-sans text-[14px] font-bold text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px] active:scale-[0.98] transition-transform duration-150"
          >
            <span>Open full calculator</span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
