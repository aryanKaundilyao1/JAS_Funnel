"use client";

import { ChevronDown, Info } from "lucide-react";
import { useState, type RefObject } from "react";
import { Checkbox } from "@/components/ui";
import type { ExampleState } from "@/hooks/use-calculator";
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
  exampleState?: ExampleState;
  isRestoredFromStorage?: boolean;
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
  help: string;
  example: string;
}> = [
  {
    key: "contactToBookingRate",
    label: "Contact-to-booking rate",
    inputId: "rate-booking-num",
    sliderId: "rate-booking",
    help: "Share of contacted prospects who book a meeting. Lower rates require more outreach volume.",
    example:
      "Example: If 100 prospects are contacted and 12 book a meeting, the booking rate is 12%.",
  },
  {
    key: "meetingAttendanceRate",
    label: "Meeting attendance rate",
    inputId: "rate-attendance-num",
    sliderId: "rate-attendance",
    help: "Share of booked meetings where the prospect actually attends (accounts for no-shows).",
    example:
      "Example: If 10 meetings are booked and 8 prospects show up, the attendance rate is 80%.",
  },
  {
    key: "qualificationRate",
    label: "Qualification rate",
    inputId: "rate-qualification-num",
    sliderId: "rate-qualification",
    help: "Share of attended meetings that become qualified sales opportunities with real fit and intent.",
    example:
      "Example: If 10 meetings take place and 5 become qualified opportunities, the rate is 50%.",
  },
  {
    key: "opportunityWinRate",
    label: "Opportunity win rate",
    inputId: "rate-win-num",
    sliderId: "rate-win",
    help: "Share of qualified opportunities that close as won deals. Higher win rates reduce required pipeline.",
    example:
      "Example: If 4 qualified opportunities are created and 1 closes won, the win rate is 25%.",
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

function sanitizeNumericString(raw: string): string {
  return raw.replace(/[,$\u20B9\u00A3\u20AC%\s]/g, "");
}

function FieldHelp({
  id,
  label,
  text,
  example,
}: {
  id: string;
  label: string;
  text: string;
  example?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={id}
        aria-label={`Help for ${label}`}
        title={text}
        className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#6E707D] hover:text-[#1F3B8F] hover:bg-[#F4F3F8] focus:outline-none focus:ring-2 focus:ring-[#1F3B8F] transition-colors shrink-0"
      >
        <Info className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      {open ? (
        <div
          id={id}
          className="col-span-full mt-1 mb-1.5 px-3 py-2 rounded-[6px] bg-[#F4F3F8] border border-[#E5E4EC] text-[12px] leading-[17px] text-[#444651]"
        >
          <p>{text}</p>
          {example ? <p className="mt-1 font-medium text-[#1A1B21]">{example}</p> : null}
        </div>
      ) : null}
    </>
  );
}

interface FormattedNumberInputProps {
  id: string;
  value: number | undefined;
  onValueChange: (nextValue: number | undefined) => void;
  required?: boolean;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  integerOnly?: boolean;
  className?: string;
}

function FormattedNumberInput({
  id,
  value,
  onValueChange,
  required = false,
  prefix,
  suffix,
  placeholder,
  min = 0,
  max,
  integerOnly = false,
  className = "",
}: FormattedNumberInputProps) {
  const [draftText, setDraftText] = useState<string | null>(null);

  const formattedDisplay =
    value !== undefined && Number.isFinite(value)
      ? value.toLocaleString("en-US", {
          maximumFractionDigits: integerOnly ? 0 : 2,
        })
      : "";

  const displayValue = draftText !== null ? draftText : formattedDisplay;

  function clampAndRound(num: number): number {
    let next = integerOnly ? Math.floor(num) : num;
    if (next < min) next = min;
    if (max !== undefined && next > max) next = max;
    return next;
  }

  return (
    <div className="relative flex items-center">
      {prefix ? (
        <span
          className="absolute left-3 font-mono text-[14px] text-[#6E707D] pointer-events-none select-none"
          aria-hidden="true"
        >
          {prefix}
        </span>
      ) : null}
      <input
        id={id}
        type="text"
        inputMode={integerOnly ? "numeric" : "decimal"}
        placeholder={placeholder}
        value={displayValue}
        onWheel={(e) => e.currentTarget.blur()}
        onChange={(e) => {
          const raw = e.target.value;
          setDraftText(raw);
          const cleaned = sanitizeNumericString(raw);
          if (cleaned === "") {
            if (!required) {
              onValueChange(undefined);
            }
            return;
          }
          const parsed = Number(cleaned);
          if (Number.isFinite(parsed) && parsed >= 0) {
            onValueChange(clampAndRound(parsed));
          }
        }}
        onBlur={() => {
          const currentDraft = draftText;
          setDraftText(null);
          if (currentDraft === null) {
            return;
          }
          const cleaned = sanitizeNumericString(currentDraft);
          if (cleaned === "") {
            onValueChange(required ? clampAndRound(0) : undefined);
            return;
          }
          const parsed = Number(cleaned);
          if (Number.isFinite(parsed)) {
            onValueChange(clampAndRound(parsed));
          } else if (required && value === undefined) {
            onValueChange(clampAndRound(0));
          }
        }}
        className={`w-full min-h-[40px] rounded-[8px] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
          prefix ? "pl-8" : "pl-3"
        } ${suffix ? "pr-8" : "pr-3"} ${className}`}
      />
      {suffix ? (
        <span
          className="absolute right-3 font-mono text-[14px] text-[#6E707D] pointer-events-none select-none"
          aria-hidden="true"
        >
          {suffix}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Left-hand calculator input panel.
 * Keeps all financial & activity inputs strictly in browser state.
 */
export function CalculatorInputPanel({
  input,
  isExampleActive = false,
  exampleState,
  isRestoredFromStorage = false,
  onUpdateInput,
  onFieldChanged,
  economicsAccordionRef,
}: CalculatorInputPanelProps) {
  const effectiveExampleState: ExampleState =
    exampleState ?? (isExampleActive ? "illustrative" : "none");
  const showIllustrativeBadge = effectiveExampleState !== "none";
  const currencySymbol = CURRENCY_SYMBOLS[input.currency];

  function updateAssumption(key: keyof ConversionAssumptions, value: number) {
    const bounded = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
    onUpdateInput((prev) => ({
      ...prev,
      assumptions: {
        ...prev.assumptions,
        [key]: bounded,
      },
    }));
    onFieldChanged?.(key);
  }

  function updateCurrentActivity(key: keyof FunnelCounts, val: number | undefined) {
    onUpdateInput((prev) => ({
      ...prev,
      currentActivity: {
        ...(prev.currentActivity ?? {}),
        [key]: val,
      },
    }));
    onFieldChanged?.(`currentActivity.${key}`);
  }

  return (
    <aside aria-label="Calculator inputs" className="w-full flex flex-col gap-4 no-print">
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
      <section className="p-5 sm:p-6 rounded-[12px] bg-white border border-[#D5D6E0] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
            Revenue targets
          </h2>
          {effectiveExampleState === "illustrative" ? (
            <span className="px-2 py-0.5 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[11px] font-bold uppercase tracking-[0.4px]">
              Illustrative example
            </span>
          ) : effectiveExampleState === "edited_example" ? (
            <span className="px-2 py-0.5 rounded-[4px] bg-[#EEF2FB] text-[#1F3B8F] font-sans text-[11px] font-bold uppercase tracking-[0.4px]">
              Example (edited)
            </span>
          ) : isRestoredFromStorage ? (
            <span className="px-2 py-0.5 rounded-[4px] bg-[#EEF2FB] text-[#1F3B8F] font-sans text-[11px] font-bold uppercase tracking-[0.4px]">
              Restored saved inputs
            </span>
          ) : null}
        </div>

        {showIllustrativeBadge ? (
          <p className="text-[12px] leading-[17px] text-[#2C4A2B] bg-[#F2F8F1] border border-[#D8ECD6] rounded-[6px] px-3 py-2">
            {effectiveExampleState === "illustrative"
              ? "Viewing illustrative example assumptions. Edit any value or click Reset to enter your own numbers."
              : "Started from the illustrative example and edited with your own adjustments."}
          </p>
        ) : null}

        <div>
          <div className="grid grid-cols-[1fr_auto] items-center mb-1">
            <label
              htmlFor="input-target-rev"
              className="font-sans text-[13px] font-bold text-[#444651]"
            >
              Target revenue
            </label>
            <FieldHelp
              id="help-target-rev"
              label="Target revenue"
              text="Total new revenue goal for the selected reporting period, before subtracting existing pipeline. Sets the benchmark for attainment % and Total revenue target mode."
            />
          </div>
          <FormattedNumberInput
            id="input-target-rev"
            required
            min={0}
            prefix={currencySymbol}
            value={input.targetRevenue}
            onValueChange={(val) => {
              onUpdateInput({ targetRevenue: val ?? 0 });
              onFieldChanged?.("targetRevenue");
            }}
          />
        </div>

        <div>
          <div className="grid grid-cols-[1fr_auto] items-center mb-1">
            <label
              htmlFor="input-expected-rev"
              className="font-sans text-[13px] font-bold text-[#444651]"
            >
              Current expected revenue
            </label>
            <FieldHelp
              id="help-expected-rev"
              label="Current expected revenue"
              text="Revenue already expected to close from committed deals or existing pipeline in this period (enter 0 if starting from scratch). Subtracted from Target revenue to calculate your remaining gap."
            />
          </div>
          <FormattedNumberInput
            id="input-expected-rev"
            required
            min={0}
            prefix={currencySymbol}
            value={input.currentExpectedRevenue}
            onValueChange={(val) => {
              onUpdateInput({ currentExpectedRevenue: val ?? 0 });
              onFieldChanged?.("currentExpectedRevenue");
            }}
          />
        </div>

        <div>
          <div className="grid grid-cols-[1fr_auto] items-center mb-1">
            <label
              htmlFor="input-deal-value"
              className="font-sans text-[13px] font-bold text-[#444651]"
            >
              Average deal value
            </label>
            <FieldHelp
              id="help-deal-value"
              label="Average deal value"
              text="Typical contract or order value per won deal. Enter a positive amount; it divides your revenue target or gap to determine required closed deals."
            />
          </div>
          <FormattedNumberInput
            id="input-deal-value"
            required
            min={0}
            prefix={currencySymbol}
            value={input.averageDealValue}
            onValueChange={(val) => {
              onUpdateInput({ averageDealValue: val ?? 0 });
              onFieldChanged?.("averageDealValue");
            }}
          />
        </div>

        <div>
          <div className="grid grid-cols-[1fr_auto] items-center mb-1">
            <label
              htmlFor="input-sales-cycle"
              className="font-sans text-[13px] font-bold text-[#444651]"
            >
              Average sales cycle in days (optional)
            </label>
            <FieldHelp
              id="help-sales-cycle"
              label="Average sales cycle"
              text="Typical days from first prospect outreach to signed deal (leave blank if unknown). Used to flag whether newly sourced prospects can close within your reporting period."
            />
          </div>
          <FormattedNumberInput
            id="input-sales-cycle"
            min={0}
            integerOnly
            placeholder="e.g. 45"
            value={input.businessContext?.salesCycleDays}
            onValueChange={(days) => {
              onUpdateInput((prev) => ({
                ...prev,
                businessContext: {
                  ...(prev.businessContext ?? {}),
                  salesCycleDays: days,
                },
              }));
              onFieldChanged?.("salesCycleDays");
            }}
          />
        </div>
      </section>

      {/* Conversion Assumptions */}
      <section className="p-5 sm:p-6 rounded-[12px] bg-white border border-[#D5D6E0] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-[18px] leading-[24px] font-bold text-[#1A1B21]">
            Conversion assumptions
          </h2>
          {effectiveExampleState === "illustrative" ? (
            <span className="font-sans text-[11px] font-bold uppercase tracking-[0.4px] text-[#6E707D]">
              Illustrative defaults
            </span>
          ) : null}
        </div>

        {CONVERSION_FIELDS.map((field) => {
          const val = input.assumptions[field.key];
          return (
            <div key={field.key} className="flex flex-col gap-1.5">
              <div className="grid grid-cols-[1fr_auto] items-center gap-2">
                <div className="flex items-center gap-1 min-w-0">
                  <label
                    htmlFor={field.inputId}
                    className="font-sans text-[13px] font-bold text-[#1A1B21]"
                  >
                    {field.label}
                  </label>
                  <FieldHelp
                    id={`help-${field.key}`}
                    label={field.label}
                    text={field.help}
                    example={field.example}
                  />
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <input
                    id={field.inputId}
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={val}
                    onWheel={(e) => e.currentTarget.blur()}
                    onChange={(e) => {
                      const parsed = Number(e.target.value);
                      updateAssumption(field.key, Number.isFinite(parsed) ? parsed : 0);
                    }}
                    onBlur={() => onFieldChanged?.(field.key)}
                    className="w-16 min-h-[32px] px-2 text-right rounded-[6px] border border-[#D5D6E0] font-mono text-[14px] tabular-nums focus:border-[#1F3B8F] focus:ring-1 focus:ring-[#1F3B8F] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
                onChange={(e) => updateAssumption(field.key, Number(e.target.value))}
                className="w-full h-1.5 rounded-[4px] bg-[#E5E4EC] accent-[#1F3B8F] cursor-pointer"
              />
              {field.key === "contactToBookingRate" ? (
                <p className="text-[11px] leading-[15px] text-[#6E707D]">{field.example}</p>
              ) : null}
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
          <div className="px-3 py-2 rounded-[6px] bg-[#F4F3F8] border border-[#E5E4EC] text-[12px] leading-[17px] text-[#444651]">
            <p className="font-bold text-[#1A1B21] mb-0.5">Comparison limitations</p>
            <p>
              Enter counts from the same reporting period and stage definitions as your target.
              Blank fields remain <span className="font-medium">not supplied</span> rather than
              defaulting to zero.
            </p>
          </div>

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
                <FormattedNumberInput
                  id={field.id}
                  min={0}
                  integerOnly
                  placeholder="Not supplied"
                  value={input.currentActivity?.[field.key]}
                  onValueChange={(val) => updateCurrentActivity(field.key, val)}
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
            <div className="grid grid-cols-[1fr_auto] items-center mb-1">
              <label
                htmlFor="econ-spend"
                className="font-sans text-[12px] font-bold text-[#444651]"
              >
                Sales &amp; marketing expenditure ({input.currency})
              </label>
              <FieldHelp
                id="help-econ-spend"
                label="Sales and marketing expenditure"
                text="Total period sales and marketing spend (ad spend, outbound tools, team allocation). Used to calculate implied CAC and ROI; leave blank if unknown."
              />
            </div>
            <FormattedNumberInput
              id="econ-spend"
              min={0}
              prefix={currencySymbol}
              placeholder="Not supplied"
              value={input.economics?.acquisitionSpend}
              onValueChange={(val) => {
                onUpdateInput((prev) => ({
                  ...prev,
                  economics: {
                    ...(prev.economics ?? {}),
                    acquisitionSpend: val,
                  },
                }));
                onFieldChanged?.("acquisitionSpend");
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="grid grid-cols-[1fr_auto] items-center mb-1">
                <label
                  htmlFor="econ-margin"
                  className="font-sans text-[12px] font-bold text-[#444651]"
                >
                  Gross margin (%)
                </label>
                <FieldHelp
                  id="help-econ-margin"
                  label="Gross margin"
                  text="Percentage of revenue retained after direct delivery/COGS costs (0–100%). Used for gross-profit CAC payback."
                />
              </div>
              <FormattedNumberInput
                id="econ-margin"
                min={0}
                max={100}
                suffix="%"
                placeholder="—"
                value={input.economics?.grossMarginRate}
                onValueChange={(val) => {
                  onUpdateInput((prev) => ({
                    ...prev,
                    economics: {
                      ...(prev.economics ?? {}),
                      grossMarginRate: val,
                    },
                  }));
                  onFieldChanged?.("grossMarginRate");
                }}
              />
            </div>

            <div>
              <div className="grid grid-cols-[1fr_auto] items-center mb-1">
                <label
                  htmlFor="econ-reps"
                  className="font-sans text-[12px] font-bold text-[#444651]"
                >
                  Sales reps
                </label>
                <FieldHelp
                  id="help-econ-reps"
                  label="Sales reps"
                  text="Number of active reps handling booked meetings. Multiplied by per-rep capacity to check team bandwidth."
                />
              </div>
              <FormattedNumberInput
                id="econ-reps"
                min={1}
                integerOnly
                placeholder="—"
                value={input.businessContext?.salesTeamSize}
                onValueChange={(val) => {
                  onUpdateInput((prev) => ({
                    ...prev,
                    businessContext: {
                      ...(prev.businessContext ?? {}),
                      salesTeamSize: val,
                    },
                  }));
                  onFieldChanged?.("salesTeamSize");
                }}
              />
            </div>
          </div>

          <div>
            <div className="grid grid-cols-[1fr_auto] items-center mb-1">
              <label
                htmlFor="econ-rep-capacity"
                className="font-sans text-[12px] font-bold text-[#444651]"
              >
                Booked meetings capacity per rep (optional)
              </label>
              <FieldHelp
                id="help-econ-rep-capacity"
                label="Booked meetings capacity per rep"
                text="Maximum booked meetings one rep can realistically run in the selected period. Flags capacity bottlenecks if required meetings exceed team capacity."
              />
            </div>
            <FormattedNumberInput
              id="econ-rep-capacity"
              min={0}
              integerOnly
              placeholder="Not supplied"
              value={input.businessContext?.repCapacityPerPeriod}
              onValueChange={(val) => {
                onUpdateInput((prev) => ({
                  ...prev,
                  businessContext: {
                    ...(prev.businessContext ?? {}),
                    repCapacityPerPeriod: val,
                  },
                }));
                onFieldChanged?.("repCapacityPerPeriod");
              }}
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
