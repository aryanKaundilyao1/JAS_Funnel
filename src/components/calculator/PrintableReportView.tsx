"use client";

import {
  PLANNING_DISCLAIMER,
  STAGE_LABELS,
  STAGE_ORDER,
  formatCurrency,
  formatInteger,
  formatPercentage,
} from "@/lib/calculator";
import type { CalculatorInput, FullCalculatorAnalysis } from "@/types/calculator";

export interface PrintableReportViewProps {
  input: CalculatorInput;
  analysis: FullCalculatorAnalysis;
  isIllustrativeExample?: boolean;
  isIncomplete?: boolean;
}

const MEASUREMENT_LABELS: Record<CalculatorInput["revenueMeasurement"], string> = {
  closed_won: "Closed-Won Revenue",
  booked_arr: "Booked ARR",
  recognized_revenue: "Recognized Revenue",
  gross_pipeline: "Gross Pipeline",
};

/**
 * Clean print-only summary (`hidden print:block`) for browser Print / Save as PDF.
 */
export function PrintableReportView({
  input,
  analysis,
  isIllustrativeExample = false,
  isIncomplete = false,
}: PrintableReportViewProps) {
  const activeResult = input.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
  const modeLabel = input.mode === "gap" ? "Remaining revenue gap" : "Total revenue target";
  const generatedOn = new Date().toISOString().slice(0, 10);

  if (isIncomplete) {
    return (
      <section
        aria-label="Printable sales funnel report"
        className="hidden print:block bg-white text-black p-6 text-[13px] leading-[19px]"
      >
        <h1 className="font-display text-[22px] font-bold text-[#1F3B8F] mb-2">
          JAS Funnel — Sales &amp; Pipeline Plan
        </h1>
        <p className="text-[13px] text-[#444651]">
          Complete your revenue target, average deal value, and conversion assumptions on JAS Funnel
          before printing or exporting your sales plan.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Printable sales funnel report"
      className="hidden print:block bg-white text-black p-6 text-[13px] leading-[19px]"
    >
      {isIllustrativeExample ? (
        <div className="mb-3 px-3 py-1.5 border border-[#D8ECD6] bg-[#F2F8F1] font-sans text-[11px] font-bold uppercase tracking-[0.6px] text-[#2C4A2B]">
          Illustrative Example — Not Verified Business Data
        </div>
      ) : null}
      <header className="border-b-2 border-[#1F3B8F] pb-3 mb-5 flex items-baseline justify-between">
        <div>
          <h1 className="font-display text-[24px] font-bold text-[#1F3B8F]">
            JAS Funnel — Sales &amp; Pipeline Plan
          </h1>
          <p className="text-[12px] text-[#444651]">
            Generated On: {generatedOn} | Mode: {modeLabel} | Period: {input.planningPeriod} |
            Currency: {input.currency} | Measurement: {MEASUREMENT_LABELS[input.revenueMeasurement]}
          </p>
        </div>
        <span className="font-mono text-[11px] text-[#6E707D]">tools.jasconnect.co.in/funnel</span>
      </header>

      <div className="grid grid-cols-2 gap-6 mb-5">
        <div>
          <h2 className="font-display text-[15px] font-bold mb-2">Revenue Summary</h2>
          <dl className="space-y-1">
            <div className="flex justify-between">
              <dt>Target revenue:</dt>
              <dd className="font-mono">
                {formatCurrency(analysis.revenueSummary.targetRevenue, input.currency)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Expected revenue:</dt>
              <dd className="font-mono">
                {formatCurrency(analysis.revenueSummary.currentExpectedRevenue, input.currency)}
              </dd>
            </div>
            <div className="flex justify-between font-bold">
              <dt>Revenue gap:</dt>
              <dd className="font-mono">
                {formatCurrency(analysis.revenueSummary.revenueGap, input.currency)}
              </dd>
            </div>
            {analysis.revenueSummary.revenueSurplus > 0 ? (
              <div className="flex justify-between font-bold text-[#2C4A2B]">
                <dt>Revenue surplus:</dt>
                <dd className="font-mono">
                  {formatCurrency(analysis.revenueSummary.revenueSurplus, input.currency)}
                </dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt>Attainment:</dt>
              <dd className="font-mono">
                {formatPercentage(analysis.revenueSummary.attainmentPercentage)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Average deal value:</dt>
              <dd className="font-mono">
                {formatCurrency(input.averageDealValue, input.currency)}
              </dd>
            </div>
          </dl>
        </div>

        <div>
          <h2 className="font-display text-[15px] font-bold mb-2">Conversion Assumptions</h2>
          <dl className="space-y-1">
            <div className="flex justify-between">
              <dt>Contact-to-booking:</dt>
              <dd className="font-mono">
                {formatPercentage(input.assumptions.contactToBookingRate)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Meeting attendance:</dt>
              <dd className="font-mono">
                {formatPercentage(input.assumptions.meetingAttendanceRate)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Qualification rate:</dt>
              <dd className="font-mono">{formatPercentage(input.assumptions.qualificationRate)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Opportunity win rate:</dt>
              <dd className="font-mono">
                {formatPercentage(input.assumptions.opportunityWinRate)}
              </dd>
            </div>
            <div className="flex justify-between font-bold">
              <dt>Overall prospect-to-win:</dt>
              <dd className="font-mono">
                {formatPercentage(activeResult.overallConversionRate, 2)}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mb-5">
        <h2 className="font-display text-[15px] font-bold mb-2">Required Funnel ({modeLabel})</h2>
        {activeResult.status !== "VALID" ? (
          <p className="text-[#B91C1C]">
            {activeResult.status}: {activeResult.statusReason}
          </p>
        ) : (
          <>
            <table className="w-full border-collapse border border-[#D5D6E0]">
              <thead>
                <tr className="bg-[#F4F3F8]">
                  <th className="border border-[#D5D6E0] px-3 py-1.5 text-left">Funnel Stage</th>
                  <th className="border border-[#D5D6E0] px-3 py-1.5 text-right">Required Count</th>
                </tr>
              </thead>
              <tbody>
                {STAGE_ORDER.map((key) => (
                  <tr key={key}>
                    <td className="border border-[#D5D6E0] px-3 py-1.5">{STAGE_LABELS[key]}</td>
                    <td className="border border-[#D5D6E0] px-3 py-1.5 text-right font-mono">
                      {formatInteger(activeResult.requiredFunnel[key])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-[12px] text-[#444651] mt-1.5">
              Nominal qualified pipeline required:{" "}
              <span className="font-mono font-bold">
                {formatCurrency(activeResult.nominalQualifiedPipelineValue, input.currency)}
              </span>
            </p>
          </>
        )}
      </div>

      <div className="mb-5">
        <h2 className="font-display text-[15px] font-bold mb-2">
          Economics &amp; Capacity Summary
        </h2>
        <div className="grid grid-cols-2 gap-4 text-[12px]">
          <dl className="space-y-1">
            <div className="flex justify-between">
              <dt>CAC:</dt>
              <dd className="font-mono">
                {analysis.economics.cac.status === "AVAILABLE"
                  ? formatCurrency(analysis.economics.cac.value, input.currency)
                  : "Additional input required"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Cost per booked meeting:</dt>
              <dd className="font-mono">
                {analysis.economics.costPerBookedMeeting.status === "AVAILABLE"
                  ? formatCurrency(analysis.economics.costPerBookedMeeting.value, input.currency)
                  : "Additional input required"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Gross profit per deal:</dt>
              <dd className="font-mono">
                {analysis.economics.grossProfitPerDeal.status === "AVAILABLE"
                  ? formatCurrency(analysis.economics.grossProfitPerDeal.value, input.currency)
                  : "Additional input required"}
              </dd>
            </div>
          </dl>
          <dl className="space-y-1">
            <div className="flex justify-between">
              <dt>Booked meetings / rep:</dt>
              <dd className="font-mono">
                {analysis.capacity.status === "AVAILABLE" &&
                analysis.capacity.bookedMeetingsPerRep !== null
                  ? formatInteger(analysis.capacity.bookedMeetingsPerRep)
                  : "Additional input required"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Prospects / rep:</dt>
              <dd className="font-mono">
                {analysis.capacity.status === "AVAILABLE" &&
                analysis.capacity.prospectsPerRep !== null
                  ? formatInteger(analysis.capacity.prospectsPerRep)
                  : "Additional input required"}
              </dd>
            </div>
            {analysis.capacity.status === "AVAILABLE" &&
            analysis.capacity.requiredTeamSizeAtSuppliedProductivity !== null ? (
              <div className="flex justify-between">
                <dt>Est. reps needed:</dt>
                <dd className="font-mono">
                  {formatInteger(analysis.capacity.requiredTeamSizeAtSuppliedProductivity)}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>

      {analysis.diagnostics.length > 0 ? (
        <div className="mb-5">
          <h2 className="font-display text-[15px] font-bold mb-2">Diagnostics</h2>
          <ul className="list-disc pl-5 space-y-1">
            {analysis.diagnostics.map((d) => (
              <li key={d.id}>
                <strong>{d.title}:</strong> {d.explanation} ({d.recommendedAction})
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {analysis.actionPlan.length > 0 ? (
        <div className="mb-5">
          <h2 className="font-display text-[15px] font-bold mb-2">Prioritized Action Plan</h2>
          <ol className="list-decimal pl-5 space-y-1">
            {analysis.actionPlan.map((item) => (
              <li key={item.priority}>
                <strong>{item.title}:</strong> {item.explanation} —{" "}
                <em>{item.suggestedNextStep}</em>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <div className="mb-4 text-[11px] text-[#444651]">
        <h2 className="font-display text-[13px] font-bold text-black mb-1">
          Timing, Scenarios &amp; Calculation Limitations
        </h2>
        <p>
          Planning horizon: {analysis.salesCycle.planningHorizonDays} days ({input.planningPeriod}).{" "}
          {analysis.salesCycle.status === "AVAILABLE" && analysis.salesCycle.salesCycleDays !== null
            ? `Reported average sales cycle: ${analysis.salesCycle.salesCycleDays} days.`
            : analysis.salesCycle.warning}
        </p>
        {analysis.salesCycle.status === "AVAILABLE" && analysis.salesCycle.warning ? (
          <p>{analysis.salesCycle.warning}</p>
        ) : null}
        <p>
          Scenario modeling note: interactive scenario comparisons are hypothetical only and do not
          overwrite baseline inputs.
        </p>
      </div>

      <footer className="border-t border-[#D5D6E0] pt-3 mt-5 text-[11px] text-[#444651]">
        <p>{activeResult.planningDisclaimer || PLANNING_DISCLAIMER}</p>
        <p className="mt-1 font-bold">
          Generated with JAS Funnel by JAS Connect — tools.jasconnect.co.in/funnel
        </p>
      </footer>
    </section>
  );
}
