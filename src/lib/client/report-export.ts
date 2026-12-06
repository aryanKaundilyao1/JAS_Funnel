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
export interface ReportExportOptions {
  isIllustrativeExample?: boolean;
}

export function formatSalesPlanText(
  analysis: FullCalculatorAnalysis,
  input: CalculatorInput,
  options?: ReportExportOptions
): string {
  const activeResult = input.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget;
  const modeLabel = input.mode === "gap" ? "Incremental Gap" : "Total Target";
  const generatedOn = new Date().toISOString().slice(0, 10);

  const lines: string[] = [
    "JAS FUNNEL — SALES & PIPELINE PLAN",
    "==================================",
    ...(options?.isIllustrativeExample
      ? ["NOTE: ILLUSTRATIVE EXAMPLE — NOT VERIFIED BUSINESS DATA", ""]
      : []),
    `Generated On: ${generatedOn}`,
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
    `Overall Prospect-to-Win Rate: ${formatPercentage(activeResult.overallConversionRate, 2)}`,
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

  lines.push(
    "",
    "ECONOMICS & CAPACITY SUMMARY",
    "----------------------------",
    `Customer Acquisition Cost (CAC): ${
      analysis.economics.cac.status === "AVAILABLE"
        ? formatCurrency(analysis.economics.cac.value, input.currency)
        : "Additional input required"
    }`,
    `Cost per Booked Meeting: ${
      analysis.economics.costPerBookedMeeting.status === "AVAILABLE"
        ? formatCurrency(analysis.economics.costPerBookedMeeting.value, input.currency)
        : "Additional input required"
    }`,
    `Gross Profit per Deal: ${
      analysis.economics.grossProfitPerDeal.status === "AVAILABLE"
        ? formatCurrency(analysis.economics.grossProfitPerDeal.value, input.currency)
        : "Additional input required"
    }`,
    `Est. Required Acquisition Spend: ${
      analysis.economics.estimatedRequiredAcquisitionSpend.status === "AVAILABLE"
        ? formatCurrency(analysis.economics.estimatedRequiredAcquisitionSpend.value, input.currency)
        : "Additional input required"
    }`,
    `Booked Meetings per Rep: ${
      analysis.capacity.status === "AVAILABLE" && analysis.capacity.bookedMeetingsPerRep !== null
        ? formatInteger(analysis.capacity.bookedMeetingsPerRep)
        : "Additional input required"
    }`,
    `Prospects per Rep: ${
      analysis.capacity.status === "AVAILABLE" && analysis.capacity.prospectsPerRep !== null
        ? formatInteger(analysis.capacity.prospectsPerRep)
        : "Additional input required"
    }`
  );

  if (
    analysis.capacity.status === "AVAILABLE" &&
    analysis.capacity.requiredTeamSizeAtSuppliedProductivity !== null
  ) {
    lines.push(
      `Est. Team Size Needed (at supplied booked-meeting capacity/rep): ${formatInteger(
        analysis.capacity.requiredTeamSizeAtSuppliedProductivity
      )}`
    );
  }

  lines.push(
    "",
    "SCENARIO MODELING NOTE",
    "----------------------",
    "Interactive scenario comparisons in JAS Funnel are hypothetical only and never overwrite your baseline assumptions."
  );

  if (analysis.diagnostics.length > 0) {
    lines.push("", "DIAGNOSTICS", "-----------");
    for (const diag of analysis.diagnostics) {
      lines.push(`[${diag.severity.toUpperCase()}] ${diag.title}`);
      if (diag.baselineOrComparison) {
        lines.push(`  Classification: ${diag.baselineOrComparison}`);
      }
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
      if (item.potentialModeledBenefit) {
        lines.push(`   Modeled Impact: ${item.potentialModeledBenefit}`);
      }
    }
  }

  lines.push("", "TIMING & CALCULATION LIMITATIONS", "--------------------------------");
  lines.push(
    `Planning Horizon: ${analysis.salesCycle.planningHorizonDays} days (${PERIOD_LABELS[input.planningPeriod]})`
  );
  if (analysis.salesCycle.status === "AVAILABLE" && analysis.salesCycle.salesCycleDays !== null) {
    lines.push(`Reported Average Sales Cycle: ${analysis.salesCycle.salesCycleDays} days`);
    if (analysis.salesCycle.warning) {
      lines.push(`Timing Note: ${analysis.salesCycle.warning}`);
    }
  } else if (analysis.salesCycle.warning) {
    lines.push(`Timing Note: ${analysis.salesCycle.warning}`);
  }
  for (const warning of analysis.historical.warnings) {
    lines.push(`Historical Note: ${warning}`);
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
