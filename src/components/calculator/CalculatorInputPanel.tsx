"use client";

import { ChevronDown, Info } from "lucide-react";
import { type RefObject } from "react";
import { Checkbox } from "@/components/ui";
import {
  CURRENCIES,
  PLANNING_PERIODS,
  REVENUE_MEASUREMENTS,
  type CalculatorInput,
  type ConversionAssumptions,
  type Currency,
  type FunnelCounts,
  type PlanningPeriod,
  type RevenueMeasurement,
} from "@/types/calculator";

export interface CalculatorInputPanelProps {
  input: CalculatorInput;
  isExampleActive?: boolean;
  onUpdateInput: (
    updater: Partial<CalculatorInput> | ((prev: CalculatorInput) => CalculatorInput)
  ) => void;
  onFieldChanged?: (fieldName: string) => void;
  economicsAccordionRef?: RefObject<HTMLDetailsElement | null>;
}

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  USD: "$",
  INR: "₹",
  GBP: "£",
  EUR: "€",
};

const CURRENCY_LABELS: Record<Currency, string> = {
  USD: "USD ($)",
  INR: "INR (₹)",
  GBP: "GBP (£)",
  EUR: "EUR (€)",
};

const PERIOD_LABELS: Record<PlanningPeriod, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  annual: "Annual",
};

const MEASUREMENT_LABELS: Record<RevenueMeasurement, string> = {
  closed_won: "Closed-won contract value",
  booked_arr: "New booked ARR",
  recognized_revenue: "Recognized revenue",
  gross_pipeline: "Gross pipeline created — planning only",
};

const CONVERSION_FIELDS: Array<{
  key: keyof ConversionAssumptions;
  label: string;
  inputId: string;
  sliderId: string;
}> = [
  {
    key: "contactToBookingRate",
    label: "Contact-to-booking rate",
    inputId: "rate-booking-num",
    sliderId: "rate-booking",
  },
  {
    key: "meetingAttendanceRate",
    label: "Meeting attendance rate",
    inputId: "rate-attendance-num",
    sliderId: "rate-attendance",
  },
  {
    key: "qualificationRate",
    label: "Qualification rate",
    inputId: "rate-qualification-num",
    sliderId: "rate-qualification",
  },
  {
    key: "opportunityWinRate",
    label: "Opportunity win rate",
    inputId: "rate-win-num",
    sliderId: "rate-win",
  },
];

const CURRENT_ACTIVITY_FIELDS: Array<{
  key: keyof FunnelCounts;
  id: string;
  label: string;
}> = [
  { key: "prospects", id: "hist-prospects", label: "Prospects contacted" },
  { key: "bookedMeetings", id: "hist-booked", label: "Meetings booked" },
  { key: "attendedMeetings", id: "hist-attended", label: "Meetings attended" },
  { key: "qualifiedOpportunities", id: "hist-qualified", label: "Qualified opps" },
  { key: "wonDeals", id: "hist-deals", label: "Deals won" },
];

function parseNonNegativeNumber(raw: string): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

function parseOptionalNonNegative(raw: string): number | undefined {
  if (raw.trim() === "") return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}

/**
 * Left-hand 400px calculator input panel matching Stitch `02-calculator`.
 * Keeps all financial & activity inputs strictly in browser state.
 */
export function CalculatorInputPanel({
  input,
  isExampleActive = false,
  onUpdateInput,
  onFieldChanged,
  economicsAccordionRef,
}: CalculatorInputPanelProps) {
  const currencySymbol = CURRENCY_SYMBOLS[input.currency];

  function updateAssumption(key: keyof ConversionAssumptions, rawValue: string) {
    const parsed = Number(rawValue);
    const bounded = Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0;
    onUpdateInput((prev) => ({
      ...prev,
      assumptions: {
        ...prev.assumptions,
        [key]: bounded,
      },
    }));
    onFieldChanged?.(key);
  }

  function updateCurrentActivity(key: keyof FunnelCounts, rawValue: string) {
    const parsed = parseOptionalNonNegative(rawValue);
    onUpdateInput((prev) => ({
      ...prev,
      currentActivity: {
        ...(prev.currentActivity ?? {}),
        [key]: parsed,
      },
    }));
    onFieldChanged?.(`currentActivity.${key}`);
  }

  return (
    <aside
      aria-label="Calculator inputs"
      className="w-full lg:w-[400px] shrink-0 flex flex-col gap-4 no-print"
    >
      {/* Configuration */}
      <section className="p-6 rounded-[12px] bg-white border border-[#D5D6E0] flex flex-col gap-4">
        <h2 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
          Configuration
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="input-currency"
              className="block font-sans text-[13px] font-bold text-[#444651] mb-1"
            >
              Currency
            </label>
            <select
              id="input-currency"
              value={input.currency}
              onChange={(e) => {
                onUpdateInput({ currency: e.target.value as Currency });
                onFieldChanged?.("currency");
              }}
              className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#D5D6E0] bg-white font-sans text-[14px] text-[#1A1B21] focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {CURRENCY_LABELS[cur]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="input-period"
              className="block font-sans text-[13px] font-bold text-[#444651] mb-1"
            >
              Reporting period
            </label>
            <select
              id="input-period"
              value={input.planningPeriod}
              onChange={(e) => {
                onUpdateInput({ planningPeriod: e.target.value as PlanningPeriod });
                onFieldChanged?.("planningPeriod");
              }}
              className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#D5D6E0] bg-white font-sans text-[14px] text-[#1A1B21] focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
            >
              {PLANNING_PERIODS.map((period) => (
                <option key={period} value={period}>
                  {PERIOD_LABELS[period]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="input-measurement"
            className="block font-sans text-[13px] font-bold text-[#444651] mb-1"
          >
            Revenue measurement
          </label>
          <select
            id="input-measurement"
            value={input.revenueMeasurement}
            onChange={(e) => {
              onUpdateInput({ revenueMeasurement: e.target.value as RevenueMeasurement });
              onFieldChanged?.("revenueMeasurement");
            }}
            className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#D5D6E0] bg-white font-sans text-[14px] text-[#1A1B21] focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
          >
            {REVENUE_MEASUREMENTS.map((m) => (
              <option key={m} value={m}>
                {MEASUREMENT_LABELS[m]}
              </option>
            ))}
          </select>
        </div>

        <p className="text-[13px] leading-[18px] text-[#6E707D]">
          Currency changes update the denomination label only, not exchange rates.
        </p>
      </section>

      {/* Revenue Targets */}
      <section className="p-6 rounded-[12px] bg-white border border-[#D5D6E0] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
            Revenue targets
          </h2>
          {isExampleActive ? (
            <span className="px-2 py-0.5 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[12px] font-bold">
              Example data
            </span>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="input-target-rev"
            className="flex items-center justify-between font-sans text-[13px] font-bold text-[#444651] mb-1"
          >
            <span>Target revenue</span>
            <span
              title="Total new revenue goal for the selected reporting period"
              aria-hidden="true"
            >
              <Info className="w-4 h-4 text-[#6E707D]" />
            </span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 font-mono text-[14px] text-[#6E707D]">
              {currencySymbol}
            </span>
            <input
              id="input-target-rev"
              type="number"
              min={0}
              step={1000}
              value={input.targetRevenue}
              onChange={(e) => {
                onUpdateInput({ targetRevenue: parseNonNegativeNumber(e.target.value) });
                onFieldChanged?.("targetRevenue");
              }}
              className="w-full min-h-[40px] pl-8 pr-3 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="input-expected-rev"
            className="flex items-center justify-between font-sans text-[13px] font-bold text-[#444651] mb-1"
          >
            <span>Current expected revenue</span>
            <span
              title="Revenue already expected from closed or committed pipeline"
              aria-hidden="true"
            >
              <Info className="w-4 h-4 text-[#6E707D]" />
            </span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 font-mono text-[14px] text-[#6E707D]">
              {currencySymbol}
            </span>
            <input
              id="input-expected-rev"
              type="number"
              min={0}
              step={1000}
              value={input.currentExpectedRevenue}
              onChange={(e) => {
                onUpdateInput({ currentExpectedRevenue: parseNonNegativeNumber(e.target.value) });
                onFieldChanged?.("currentExpectedRevenue");
              }}
              className="w-full min-h-[40px] pl-8 pr-3 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="input-deal-value"
            className="flex items-center justify-between font-sans text-[13px] font-bold text-[#444651] mb-1"
          >
            <span>Average deal value</span>
            <span
              title="Typical contract or deal value per closed-won opportunity"
              aria-hidden="true"
            >
              <Info className="w-4 h-4 text-[#6E707D]" />
            </span>
          </label>
          <div className="relative flex items-center">
            <span className="absolute left-3 font-mono text-[14px] text-[#6E707D]">
              {currencySymbol}
            </span>
            <input
              id="input-deal-value"
              type="number"
              min={0}
              step={500}
              value={input.averageDealValue}
              onChange={(e) => {
                onUpdateInput({ averageDealValue: parseNonNegativeNumber(e.target.value) });
                onFieldChanged?.("averageDealValue");
              }}
              className="w-full min-h-[40px] pl-8 pr-3 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="input-sales-cycle"
            className="flex items-center justify-between font-sans text-[13px] font-bold text-[#444651] mb-1"
          >
            <span>Average sales cycle in days (optional)</span>
            <span
              title="Average days from initial prospect outreach to closed-won deal"
              aria-hidden="true"
            >
              <Info className="w-4 h-4 text-[#6E707D]" />
            </span>
          </label>
          <input
            id="input-sales-cycle"
            type="number"
            min={0}
            placeholder="e.g. 45"
            value={input.businessContext?.salesCycleDays ?? ""}
            onChange={(e) => {
              const days = parseOptionalNonNegative(e.target.value);
              onUpdateInput((prev) => ({
                ...prev,
                businessContext: {
                  ...(prev.businessContext ?? {}),
                  salesCycleDays: days,
                },
              }));
              onFieldChanged?.("salesCycleDays");
            }}
            className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
          />
        </div>
      </section>

      {/* Conversion Assumptions */}
      <section className="p-6 rounded-[12px] bg-white border border-[#D5D6E0] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
            Conversion assumptions
          </h2>
          {isExampleActive ? (
            <span className="font-sans text-[12px] font-bold text-[#6E707D]">
              Example assumptions
            </span>
          ) : null}
        </div>

        {CONVERSION_FIELDS.map((field) => {
          const val = input.assumptions[field.key];
          return (
            <div key={field.key} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={field.inputId}
                  className="font-sans text-[13px] font-bold text-[#1A1B21]"
                >
                  {field.label}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id={field.inputId}
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={val}
                    onChange={(e) => updateAssumption(field.key, e.target.value)}
                    className="w-16 min-h-[32px] px-2 text-right rounded-[6px] border border-[#D5D6E0] font-mono text-[14px] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
                  />
                  <span className="font-mono text-[14px] text-[#6E707D]">%</span>
                </div>
              </div>
              <input
                id={field.sliderId}
                type="range"
                min={0}
                max={100}
                step={0.5}
                value={val}
                aria-label={`${field.label} slider`}
                onChange={(e) => updateAssumption(field.key, e.target.value)}
                className="w-full h-1.5 rounded-[4px] bg-[#E5E4EC] accent-[#1F3B8F] cursor-pointer"
              />
            </div>
          );
        })}
      </section>

      {/* Collapsible: Current Funnel Performance */}
      <details className="rounded-[12px] bg-white border border-[#D5D6E0] group">
        <summary className="p-5 cursor-pointer flex items-center justify-between list-none">
          <div>
            <span className="font-display text-[16px] font-bold text-[#1A1B21] block">
              Current funnel performance
            </span>
            <span className="text-[13px] text-[#6E707D]">
              Optional — compare historical activity
            </span>
          </div>
          <ChevronDown
            className="w-5 h-5 text-[#6E707D] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="px-5 pb-5 pt-3 border-t border-[#E5E4EC] flex flex-col gap-3">
          <p className="text-[13px] leading-[18px] text-[#6E707D]">
            Use compatible reporting periods and definitions. Missing values remain unavailable
            rather than defaulting to zero.
          </p>

          <Checkbox
            label="Confirm counts represent a comparable period"
            description="Required before comparing current counts against required funnel stages."
            checked={Boolean(input.businessContext?.currentComparisonConfirmed)}
            onChange={(e) => {
              onUpdateInput((prev) => ({
                ...prev,
                businessContext: {
                  ...(prev.businessContext ?? {}),
                  currentComparisonConfirmed: e.target.checked,
                },
              }));
              onFieldChanged?.("currentComparisonConfirmed");
            }}
          />

          <div className="grid grid-cols-2 gap-3 pt-1">
            {CURRENT_ACTIVITY_FIELDS.map((field) => (
              <div key={field.key} className={field.key === "wonDeals" ? "col-span-2" : undefined}>
                <label
                  htmlFor={field.id}
                  className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
                >
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type="number"
                  min={0}
                  placeholder="—"
                  value={input.currentActivity?.[field.key] ?? ""}
                  onChange={(e) => updateCurrentActivity(field.key, e.target.value)}
                  className="w-full min-h-[40px] px-2.5 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
                />
              </div>
            ))}
          </div>
        </div>
      </details>

      {/* Collapsible: Acquisition Economics */}
      <details
        ref={economicsAccordionRef}
        id="accordion-economics"
        className="rounded-[12px] bg-white border border-[#D5D6E0] group"
      >
        <summary className="p-5 cursor-pointer flex items-center justify-between list-none">
          <div>
            <span className="font-display text-[16px] font-bold text-[#1A1B21] block">
              Acquisition economics
            </span>
            <span className="text-[13px] text-[#6E707D]">
              Optional — unlock CAC &amp; capacity metrics
            </span>
          </div>
          <ChevronDown
            className="w-5 h-5 text-[#6E707D] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="px-5 pb-5 pt-3 border-t border-[#E5E4EC] flex flex-col gap-3">
          <div>
            <label
              htmlFor="econ-spend"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Sales &amp; marketing expenditure ({input.currency})
            </label>
            <input
              id="econ-spend"
              type="number"
              min={0}
              placeholder="Not supplied"
              value={input.economics?.acquisitionSpend ?? ""}
              onChange={(e) => {
                const val = parseOptionalNonNegative(e.target.value);
                onUpdateInput((prev) => ({
                  ...prev,
                  economics: {
                    ...(prev.economics ?? {}),
                    acquisitionSpend: val,
                  },
                }));
                onFieldChanged?.("acquisitionSpend");
              }}
              className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="econ-margin"
                className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
              >
                Gross margin (%)
              </label>
              <input
                id="econ-margin"
                type="number"
                min={0}
                max={100}
                placeholder="—"
                value={input.economics?.grossMarginRate ?? ""}
                onChange={(e) => {
                  const val = parseOptionalNonNegative(e.target.value);
                  onUpdateInput((prev) => ({
                    ...prev,
                    economics: {
                      ...(prev.economics ?? {}),
                      grossMarginRate: val !== undefined ? Math.min(100, val) : undefined,
                    },
                  }));
                  onFieldChanged?.("grossMarginRate");
                }}
                className="w-full min-h-[40px] px-2.5 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
              />
            </div>

            <div>
              <label
                htmlFor="econ-reps"
                className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
              >
                Sales reps
              </label>
              <input
                id="econ-reps"
                type="number"
                min={1}
                placeholder="—"
                value={input.businessContext?.salesTeamSize ?? ""}
                onChange={(e) => {
                  const val = parseOptionalNonNegative(e.target.value);
                  onUpdateInput((prev) => ({
                    ...prev,
                    businessContext: {
                      ...(prev.businessContext ?? {}),
                      salesTeamSize: val !== undefined ? Math.max(1, Math.floor(val)) : undefined,
                    },
                  }));
                  onFieldChanged?.("salesTeamSize");
                }}
                className="w-full min-h-[40px] px-2.5 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="econ-rep-capacity"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Booked meetings capacity per rep (optional)
            </label>
            <input
              id="econ-rep-capacity"
              type="number"
              min={0}
              placeholder="—"
              value={input.businessContext?.repCapacityPerPeriod ?? ""}
              onChange={(e) => {
                const val = parseOptionalNonNegative(e.target.value);
                onUpdateInput((prev) => ({
                  ...prev,
                  businessContext: {
                    ...(prev.businessContext ?? {}),
                    repCapacityPerPeriod: val,
                  },
                }));
                onFieldChanged?.("repCapacityPerPeriod");
              }}
              className="w-full min-h-[40px] px-3 rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F]"
            />
          </div>
        </div>
      </details>

      {/* Collapsible: Business Context */}
      <details className="rounded-[12px] bg-white border border-[#D5D6E0] group">
        <summary className="p-5 cursor-pointer flex items-center justify-between list-none">
          <div>
            <span className="font-display text-[16px] font-bold text-[#1A1B21] block">
              About your business
            </span>
            <span className="text-[13px] text-[#6E707D]">Optional context (stays in browser)</span>
          </div>
          <ChevronDown
            className="w-5 h-5 text-[#6E707D] transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="px-5 pb-5 pt-3 border-t border-[#E5E4EC] grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="ctx-industry"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Industry
            </label>
            <select
              id="ctx-industry"
              value={input.businessContext?.industry ?? ""}
              onChange={(e) => {
                const industry = e.target.value || undefined;
                onUpdateInput((prev) => ({
                  ...prev,
                  businessContext: {
                    ...(prev.businessContext ?? {}),
                    industry,
                  },
                }));
              }}
              className="w-full min-h-[40px] px-2 rounded-[8px] border border-[#D5D6E0] bg-white font-sans text-[13px] text-[#1A1B21]"
            >
              <option value="">Select</option>
              <option value="B2B SaaS">B2B SaaS</option>
              <option value="Professional Services">Professional Services</option>
              <option value="Manufacturing & Supply">Manufacturing &amp; Supply</option>
              <option value="Agency / Consulting">Agency / Consulting</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ctx-size"
              className="block font-sans text-[12px] font-bold text-[#444651] mb-1"
            >
              Company size
            </label>
            <select
              id="ctx-size"
              value={input.businessContext?.companySize ?? ""}
              onChange={(e) => {
                const companySize = e.target.value || undefined;
                onUpdateInput((prev) => ({
                  ...prev,
                  businessContext: {
                    ...(prev.businessContext ?? {}),
                    companySize,
                  },
                }));
              }}
              className="w-full min-h-[40px] px-2 rounded-[8px] border border-[#D5D6E0] bg-white font-sans text-[13px] text-[#1A1B21]"
            >
              <option value="">Select</option>
              <option value="1-10">1–10</option>
              <option value="11-50">11–50</option>
              <option value="51-200">51–200</option>
              <option value="201+">201+</option>
            </select>
          </div>
        </div>
      </details>
    </aside>
  );
}
