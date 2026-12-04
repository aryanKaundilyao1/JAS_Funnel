import type { FunnelStageKey, PlanningPeriod } from "@/types/calculator";

export const TOOL_ID = "JAS-TOOL-001" as const;
export const CALCULATION_VERSION = "1.0.0" as const;

export const PLANNING_HORIZON_DAYS: Record<PlanningPeriod, number> = {
  monthly: 30,
  quarterly: 90,
  annual: 365,
};

export const PLANNING_DISCLAIMER =
  "These figures are planning estimates based on your supplied revenue targets, deal value, and conversion assumptions. Actual results depend on execution quality, seasonality, and sales cycle timing; pipeline generated within a period may close outside that reporting period.";

export const STAGE_ORDER: readonly FunnelStageKey[] = [
  "prospects",
  "bookedMeetings",
  "attendedMeetings",
  "qualifiedOpportunities",
  "wonDeals",
] as const;

export const STAGE_LABELS: Record<FunnelStageKey, string> = {
  prospects: "Prospects / Accounts Contacted",
  bookedMeetings: "Booked Meetings",
  attendedMeetings: "Attended Meetings",
  qualifiedOpportunities: "Qualified Opportunities",
  wonDeals: "Won Deals",
};
