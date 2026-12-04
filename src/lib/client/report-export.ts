import {
  PLANNING_DISCLAIMER,
  STAGE_LABELS,
  STAGE_ORDER,
  formatCurrency,
  formatInteger,
  formatPercentage,
} from "@/lib/calculator";
import type { CalculatorInput, FullCalculatorAnalysis, PlanningPeriod } from "@/types/calculator";

const PERIOD_LABELS: Record<PlanningPeriod, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  annual: "Annual",
};

const MEASUREMENT_LABELS: Record<CalculatorInput["revenueMeasurement"], string> = {
  closed_won: "Closed-Won Revenue",
  booked_arr: "Booked ARR",
  recognized_revenue: "Recognized Revenue",
  gross_pipeline: "Gross Pipeline",
};

/**
 * Formats a complete, human-readable sales plan summary for clipboard Copy Results.
 * Pure TypeScript, browser-safe, and includes the mandatory planning disclaimer
 * and discreet JAS Funnel attribution.
 */
export function formatSalesPlanText(
  analysis: FullCalculatorAnalysis,
  input: CalculatorInput
): string {
  const activeResult = input.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
  const modeLabel = input.mode === "gap" ? "Incremental Gap" : "Total Target";

  const lines: string[] = [
    "JAS FUNNEL — SALES & PIPELINE PLAN",
    "==================================",
    `Planning Mode: ${modeLabel}`,
    `Reporting Period: ${PERIOD_LABELS[input.planningPeriod]}`,
    `Currency: ${input.currency}`,
    `Revenue Measurement: ${MEASUREMENT_LABELS[input.revenueMeasurement]}`,
    "",
    "REVENUE SUMMARY",
    "---------------",
    `Target Revenue: ${formatCurrency(analysis.revenueSummary.targetRevenue, input.currency)}`,
    `Current Expected Revenue: ${formatCurrency(analysis.revenueSummary.currentExpectedRevenue, input.currency)}`,
    `Revenue Gap: ${formatCurrency(analysis.revenueSummary.revenueGap, input.currency)}`,
    ...(analysis.revenueSummary.revenueSurplus > 0
      ? [
          `Revenue Surplus: ${formatCurrency(analysis.revenueSummary.revenueSurplus, input.currency)}`,
        ]
      : []),
    `Attainment: ${formatPercentage(analysis.revenueSummary.attainmentPercentage)}`,
    `Average Deal Value: ${formatCurrency(input.averageDealValue, input.currency)}`,
    "",
    "CONVERSION ASSUMPTIONS",
    "----------------------",
    `Contact to Booked Meeting: ${formatPercentage(input.assumptions.contactToBookingRate)}`,
    `Meeting Attendance Rate: ${formatPercentage(input.assumptions.meetingAttendanceRate)}`,
    `Qualification Rate: ${formatPercentage(input.assumptions.qualificationRate)}`,
    `Opportunity Win Rate: ${formatPercentage(input.assumptions.opportunityWinRate)}`,
    `Overall Prospect-to-Win Rate: ${formatPercentage(activeResult.overallConversionRate * 100, 2)}`,
    "",
    `REQUIRED FUNNEL (${modeLabel.toUpperCase()})`,
    "----------------------------------------",
  ];

  if (activeResult.status !== "VALID") {
    lines.push(`Calculation Status: ${activeResult.status}`);
    if (activeResult.statusReason) {
      lines.push(`Note: ${activeResult.statusReason}`);
    }
  } else {
    for (const stageKey of STAGE_ORDER) {
      lines.push(
        `${STAGE_LABELS[stageKey]}: ${formatInteger(activeResult.requiredFunnel[stageKey])}`
      );
    }
    lines.push(
      `Nominal Qualified Pipeline Required: ${formatCurrency(
        activeResult.nominalQualifiedPipelineValue,
        input.currency
      )}`
    );
  }

  if (analysis.diagnostics.length > 0) {
    lines.push("", "DIAGNOSTICS", "-----------");
    for (const diag of analysis.diagnostics) {
      lines.push(`[${diag.severity.toUpperCase()}] ${diag.title}`);
      lines.push(`  ${diag.explanation}`);
      lines.push(`  Recommended Action: ${diag.recommendedAction}`);
    }
  }

  if (analysis.actionPlan.length > 0) {
    lines.push("", "PRIORITIZED ACTION PLAN", "-----------------------");
    for (const item of analysis.actionPlan) {
      lines.push(`${item.priority}. ${item.title}`);
      lines.push(`   ${item.explanation}`);
      lines.push(`   Evidence: ${item.numericalEvidence}`);
      lines.push(`   Next Step: ${item.suggestedNextStep}`);
    }
  }

  lines.push(
    "",
    "PLANNING DISCLAIMER",
    "-------------------",
    activeResult.planningDisclaimer || PLANNING_DISCLAIMER,
    "",
    "Generated with JAS Funnel — tools.jasconnect.co.in/funnel"
  );

  return lines.join("\n");
}
