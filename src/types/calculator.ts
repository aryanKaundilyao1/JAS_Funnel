export const CURRENCIES = ["USD", "INR", "GBP", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const PLANNING_PERIODS = ["monthly", "quarterly", "annual"] as const;
export type PlanningPeriod = (typeof PLANNING_PERIODS)[number];

export const REVENUE_MEASUREMENTS = [
  "closed_won",
  "booked_arr",
  "recognized_revenue",
  "gross_pipeline",
] as const;
export type RevenueMeasurement = (typeof REVENUE_MEASUREMENTS)[number];

export const CALCULATION_MODES = ["total", "gap"] as const;
export type CalculationMode = (typeof CALCULATION_MODES)[number];

export type FunnelStageKey =
  "prospects" | "bookedMeetings" | "attendedMeetings" | "qualifiedOpportunities" | "wonDeals";

export interface FunnelCounts {
  prospects: number;
  bookedMeetings: number;
  attendedMeetings: number;
  qualifiedOpportunities: number;
  wonDeals: number;
}

export interface FunnelStage {
  key: FunnelStageKey;
  label: string;
  required: number;
  current?: number;
  delta?: number;
  conversionRateToNext?: number;
}

export interface ConversionAssumptions {
  /** Percentage 0–100 (converted to decimal at calculation entry) */
  contactToBookingRate: number;
  /** Percentage 0–100 */
  meetingAttendanceRate: number;
  /** Percentage 0–100 */
  qualificationRate: number;
  /** Percentage 0–100 */
  opportunityWinRate: number;
}

export interface BusinessContext {
  industry?: string;
  country?: string;
  companySize?: string;
  businessModel?: string;
  salesCycleDays?: number;
  salesTeamSize?: number;
  /** Must be true before comparing current activity counts against required funnel */
  currentComparisonConfirmed?: boolean;
}

export interface CalculatorInput {
  currency: Currency;
  planningPeriod: PlanningPeriod;
  revenueMeasurement: RevenueMeasurement;
  mode: CalculationMode;
  targetRevenue: number;
  currentExpectedRevenue: number;
  averageDealValue: number;
  assumptions: ConversionAssumptions;
  currentActivity?: Partial<FunnelCounts>;
  businessContext?: BusinessContext;
}

export type CalculationStatus = "VALID" | "UNAVAILABLE" | "IMPOSSIBLE";

export type DiagnosticSeverity = "info" | "warning" | "critical";

export interface DiagnosticFinding {
  code: string;
  title: string;
  message: string;
  severity: DiagnosticSeverity;
}

export interface CalculatorResult {
  status: CalculationStatus;
  statusReason?: string;
  mode: CalculationMode;
  currency: Currency;
  planningPeriod: PlanningPeriod;
  targetRevenue: number;
  currentExpectedRevenue: number;
  revenueGap: number;
  relevantRevenue: number;
  attainmentPercentage: number | null;
  nominalQualifiedPipelineValue: number;
  overallConversionRate: number;
  requiredFunnel: FunnelCounts;
  stages: FunnelStage[];
  diagnostics: DiagnosticFinding[];
  planningDisclaimer: string;
}

export interface SalesScenario {
  id: string;
  name: string;
  input: CalculatorInput;
  result: CalculatorResult;
  notes?: string;
}
