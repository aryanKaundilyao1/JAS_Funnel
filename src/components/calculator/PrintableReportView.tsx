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
}

/**
 * Clean print-only summary (`hidden print:block`) for browser Print / Save as PDF.
 */
export function PrintableReportView({ input, analysis }: PrintableReportViewProps) {
  const activeResult = input.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
  const modeLabel = input.mode === "gap" ? "Remaining revenue gap" : "Total revenue target";

  return (
    <section
      aria-label="Printable sales funnel report"
      className="hidden print:block bg-white text-black p-6 text-[13px] leading-[19px]"
    >
      <header className="border-b-2 border-[#1F3B8F] pb-3 mb-5 flex items-baseline justify-between">
        <div>
          <h1 className="font-display text-[24px] font-bold text-[#1F3B8F]">
            JAS Funnel — Sales &amp; Pipeline Plan
          </h1>
          <p className="text-[12px] text-[#444651]">
            Mode: {modeLabel} | Period: {input.planningPeriod} | Currency: {input.currency}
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
        )}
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

      <footer className="border-t border-[#D5D6E0] pt-3 mt-5 text-[11px] text-[#444651]">
        <p>{activeResult.planningDisclaimer || PLANNING_DISCLAIMER}</p>
        <p className="mt-1 font-bold">
          Generated with JAS Funnel by JAS Connect — tools.jasconnect.co.in/funnel
        </p>
      </footer>
    </section>
  );
}
