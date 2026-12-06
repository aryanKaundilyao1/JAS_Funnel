import type {
  CalculatorInput,
  HistoricalFunnelAnalytics,
  HistoricalMetric,
} from "@/types/calculator";
import { safeDivide } from "./conversions";

interface MetricSpec {
  key: string;
  label: string;
  numerator: number | undefined;
  denominator: number | undefined;
  numeratorLabel: string;
  denominatorLabel: string;
  definition: string;
}

function evaluateHistoricalMetric(spec: MetricSpec): HistoricalMetric {
  const warnings: string[] = [];
  const numerator = spec.numerator ?? null;
  const denominator = spec.denominator ?? null;

  if (numerator === null || denominator === null) {
    const missing: string[] = [];
    if (numerator === null) missing.push(spec.numeratorLabel);
    if (denominator === null) missing.push(spec.denominatorLabel);
    warnings.push(`Missing input: ${missing.join(" and ")}.`);
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate: null,
      status: "UNAVAILABLE",
      definition: spec.definition,
      warnings,
    };
  }

  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || numerator < 0) {
    warnings.push("Numerator and denominator must be finite non-negative numbers.");
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate: null,
      status: "UNAVAILABLE",
      definition: spec.definition,
      warnings,
    };
  }

  if (denominator <= 0) {
    warnings.push(
      `Denominator (${spec.denominatorLabel}) is ${denominator}; conversion rate is only computed when denominator > 0.`
    );
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate: null,
      status: "UNAVAILABLE",
      definition: spec.definition,
      warnings,
    };
  }

  const rate = safeDivide(numerator, denominator);
  if (rate === null) {
    warnings.push("Unable to compute finite ratio.");
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate: null,
      status: "UNAVAILABLE",
      definition: spec.definition,
      warnings,
    };
  }

  if (rate > 1) {
    warnings.push(
      `${spec.numeratorLabel} (${numerator}) exceeds ${spec.denominatorLabel} (${denominator}), producing a ratio above 100%. This indicates non-cohort or carryover period activity.`
    );
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate,
      status: "INCOMPATIBLE",
      definition: spec.definition,
      warnings,
    };
  }

  return {
    key: spec.key,
    label: spec.label,
    numerator,
    denominator,
    rate,
    status: "AVAILABLE",
    definition: spec.definition,
    warnings,
  };
}

/**
 * Computes historical funnel conversion metrics from supplied current and
 * extended activity counts, flagging zero denominators and >100% non-cohort ratios.
 */
export function calculateHistoricalAnalytics(input: CalculatorInput): HistoricalFunnelAnalytics {
  const activity = input.currentActivity;
  const extended = input.extendedActivity;
  const isCohortConfirmed = input.businessContext?.historicalCohortConfirmed === true;

  const specs: MetricSpec[] = [
    {
      key: "replyRate",
      label: "Reply Rate",
      numerator: extended?.repliesReceived,
      denominator: activity?.prospects,
      numeratorLabel: "Replies Received",
      denominatorLabel: "Prospects",
      definition: "Replies Received / Prospects Contacted",
    },
    {
      key: "positiveReplyRate",
      label: "Positive Reply Rate",
      numerator: extended?.positiveReplies,
      denominator: extended?.repliesReceived,
      numeratorLabel: "Positive Replies",
      denominatorLabel: "Replies Received",
      definition: "Positive Replies / Replies Received",
    },
    {
      key: "contactToBookingRate",
      label: "Contact-to-Booking Rate",
      numerator: activity?.bookedMeetings,
      denominator: activity?.prospects,
      numeratorLabel: "Booked Meetings",
      denominatorLabel: "Prospects",
      definition: "Booked Meetings / Prospects Contacted",
    },
    {
      key: "attendanceRate",
      label: "Meeting Attendance Rate",
      numerator: activity?.attendedMeetings,
      denominator: activity?.bookedMeetings,
      numeratorLabel: "Attended Meetings",
      denominatorLabel: "Booked Meetings",
      definition: "Attended Meetings / Booked Meetings",
    },
    {
      key: "qualificationRate",
      label: "Qualification Rate",
      numerator: activity?.qualifiedOpportunities,
      denominator: activity?.attendedMeetings,
      numeratorLabel: "Qualified Opportunities",
      denominatorLabel: "Attended Meetings",
      definition: "Qualified Opportunities / Attended Meetings",
    },
    {
      key: "proposalConversionRate",
      label: "Proposal Conversion Rate",
      numerator: extended?.proposalsSent,
      denominator: activity?.qualifiedOpportunities,
      numeratorLabel: "Proposals Sent",
      denominatorLabel: "Qualified Opportunities",
      definition: "Proposals Sent / Qualified Opportunities",
    },
    {
      key: "proposalWinRate",
      label: "Proposal Win Rate",
      numerator: activity?.wonDeals,
      denominator: extended?.proposalsSent,
      numeratorLabel: "Won Deals",
      denominatorLabel: "Proposals Sent",
      definition: "Won Deals / Proposals Sent",
    },
    {
      key: "opportunityWinRate",
      label: "Opportunity Win Rate",
      numerator: activity?.wonDeals,
      denominator: activity?.qualifiedOpportunities,
      numeratorLabel: "Won Deals",
      denominatorLabel: "Qualified Opportunities",
      definition: "Won Deals / Qualified Opportunities",
    },
    {
      key: "overallProspectToDealRate",
      label: "Overall Prospect-to-Deal Rate",
      numerator: activity?.wonDeals,
      denominator: activity?.prospects,
      numeratorLabel: "Won Deals",
      denominatorLabel: "Prospects",
      definition: "Won Deals / Prospects Contacted",
    },
  ];

  const metrics = specs.map(evaluateHistoricalMetric);
  const hasIncompatibleRatios = metrics.some((m) => m.status === "INCOMPATIBLE");
  const allUnavailable = metrics.every((m) => m.status === "UNAVAILABLE");

  const warnings: string[] = [];
  if (allUnavailable) {
    warnings.push(
      "Historical conversion rates are unavailable because no stage pairs have both numerator and denominator > 0."
    );
  }
  if (!isCohortConfirmed) {
    warnings.push(
      "Historical activity counts are not confirmed as a single coherent cohort; period-level ratios may reflect carryover pipeline from prior periods."
    );
  }
  if (hasIncompatibleRatios) {
    warnings.push(
      "One or more historical ratios exceed 100%, indicating numerator counts include activity from earlier cohorts."
    );
  }

  return {
    metrics,
    isCohortConfirmed,
    hasIncompatibleRatios,
    warnings,
  };
}
