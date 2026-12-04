import type { RequirementCategory } from "./requirements";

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

export interface ExtendedFunnelActivity {
  repliesReceived?: number;
  positiveReplies?: number;
  proposalsSent?: number;
  revenueGenerated?: number;
}

export interface OptionalEconomicsInput {
  acquisitionSpend?: number;
  /** Percentage 0–100 */
  grossMarginRate?: number;
  costPerBookedMeeting?: number;
  costPerQualifiedOpportunity?: number;
  expectedCac?: number;
  customerValueHorizonMonths?: number;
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
  targetMarkets?: string;
  companySize?: string;
  businessModel?: string;
  customerAcquisitionModel?: string;
  salesCycleDays?: number;
  salesTeamSize?: number;
  /** User-supplied capacity per rep (meetings or prospects) — never invented */
  repCapacityPerPeriod?: number;
  /** Must be true before comparing current activity counts against required funnel */
  currentComparisonConfirmed?: boolean;
  /** True only if historical activity counts represent a single coherent cohort */
  historicalCohortConfirmed?: boolean;
  /** Optional explicit user target rates for diagnostic comparison */
  targetAssumptions?: Partial<ConversionAssumptions>;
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
  extendedActivity?: ExtendedFunnelActivity;
  economics?: OptionalEconomicsInput;
  businessContext?: BusinessContext;
}

export type CalculationStatus = "VALID" | "UNAVAILABLE" | "IMPOSSIBLE";

export type AvailabilityStatus = "AVAILABLE" | "UNAVAILABLE" | "INCOMPATIBLE";

export type DiagnosticSeverity = "info" | "warning" | "critical";

export interface DiagnosticFinding {
  code: string;
  title: string;
  message: string;
  severity: DiagnosticSeverity;
}

export interface RevenueSummary {
  targetRevenue: number;
  currentExpectedRevenue: number;
  revenueGap: number;
  revenueSurplus: number;
  attainmentPercentage: number | null;
  attainmentStatus: AvailabilityStatus;
  requiredTotalDeals: number | null;
  additionalDealsRequired: number | null;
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

export interface HistoricalMetric {
  key: string;
  label: string;
  numerator: number | null;
  denominator: number | null;
  /** Decimal 0–1 (or >1 if period-level ratio exceeds 100%) */
  rate: number | null;
  status: AvailabilityStatus;
  definition: string;
  warnings: string[];
}

export interface HistoricalFunnelAnalytics {
  metrics: HistoricalMetric[];
  isCohortConfirmed: boolean;
  hasIncompatibleRatios: boolean;
  warnings: string[];
}

export interface StageComparison {
  stage: FunnelStageKey;
  label: string;
  current: number | null;
  required: number;
  /** Positive means shortfall; negative or 0 means current meets/exceeds required */
  absoluteGap: number | null;
  /** Never negative: max(0, required - current) */
  additionalNeeded: number | null;
  achievementPercentage: number | null;
  status: AvailabilityStatus;
  warning?: string;
}

export interface EconomicsMetricResult {
  value: number | null;
  status: AvailabilityStatus;
  reason?: string;
  assumptions: string[];
}

export interface EconomicsResult {
  currency: Currency;
  cac: EconomicsMetricResult;
  costPerBookedMeeting: EconomicsMetricResult;
  costPerAttendedMeeting: EconomicsMetricResult;
  costPerQualifiedOpportunity: EconomicsMetricResult;
  grossProfitPerDeal: EconomicsMetricResult;
  estimatedRequiredAcquisitionSpend: EconomicsMetricResult;
  additionalAcquisitionBudget: EconomicsMetricResult;
  nominalPipelineCoverage: EconomicsMetricResult;
  breakEvenAcquisitionCost: EconomicsMetricResult;
}

export interface CapacityResult {
  teamSize: number | null;
  prospectsPerRep: number | null;
  bookedMeetingsPerRep: number | null;
  attendedMeetingsPerRep: number | null;
  qualifiedOpportunitiesPerRep: number | null;
  reportedCapacityPerRep: number | null;
  additionalCapacityNeeded: number | null;
  requiredTeamSizeAtSuppliedProductivity: number | null;
  status: AvailabilityStatus;
  reason?: string;
}

export interface SalesCycleAnalysis {
  salesCycleDays: number | null;
  planningHorizonDays: number;
  exceedsHorizon: boolean;
  status: AvailabilityStatus;
  warning?: string;
  distinctions: string[];
}

export const DIAGNOSTIC_CATEGORIES = [
  "INSUFFICIENT_PROSPECT_VOLUME",
  "INSUFFICIENT_MEETING_VOLUME",
  "BOOKING_CONVERSION_GAP",
  "ATTENDANCE_CONVERSION_GAP",
  "QUALIFICATION_CONVERSION_GAP",
  "OPPORTUNITY_WIN_RATE_GAP",
  "LOW_DEAL_VALUE_RELATIVE_TO_TARGET",
  "CAPACITY_CONSTRAINT",
  "SALES_CYCLE_TIMING_RISK",
  "INSUFFICIENT_DATA",
  "TARGET_ALREADY_ACHIEVED",
] as const;

export type DiagnosticCategory = (typeof DIAGNOSTIC_CATEGORIES)[number];

export interface SalesDiagnostic {
  id: string;
  category: DiagnosticCategory;
  severity: DiagnosticSeverity;
  title: string;
  explanation: string;
  supportingEvidence: string[];
  baselineOrComparison?: string;
  recommendedAction: string;
  dataLimitations: string[];
  suggestedRequirementCategory?: RequirementCategory;
}

export interface ActionPlanItem {
  priority: number;
  title: string;
  explanation: string;
  relatedDiagnosticId: string;
  numericalEvidence: string;
  suggestedNextStep: string;
  potentialModeledBenefit?: string;
}

export type ScenarioType =
  "BASELINE" | "IMPROVED_CONVERSION" | "INCREASED_OUTREACH" | "IMPROVED_DEAL_VALUE" | "CUSTOM";

export interface ScenarioOverrides {
  assumptions?: Partial<ConversionAssumptions>;
  averageDealValue?: number;
  prospectsCapacity?: number;
  meetingCapacity?: number;
  acquisitionBudget?: number;
}

export interface ForwardModeledOutcomes {
  expectedBookedMeetings: number;
  expectedAttendedMeetings: number;
  expectedQualifiedOpportunities: number;
  expectedDeals: number;
  expectedRevenue: number;
  disclaimer: string;
}

export interface ScenarioDelta {
  dealsDelta: number;
  qualifiedOpportunitiesDelta: number;
  attendedMeetingsDelta: number;
  bookedMeetingsDelta: number;
  prospectsDelta: number;
  bookedMeetingsReductionPct: number | null;
  pipelineValueDelta: number;
  revenueGapDelta: number;
}

export interface ScenarioComparisonResult {
  id: string;
  type: ScenarioType;
  label: string;
  originalAssumptions: ConversionAssumptions;
  modifiedAssumptions: ConversionAssumptions;
  totalTargetResult: CalculatorResult;
  incrementalGapResult: CalculatorResult;
  forwardModeledOutcomes?: ForwardModeledOutcomes;
  deltaFromBaseline: ScenarioDelta | null;
  warnings: string[];
}

export interface SalesScenario {
  id: string;
  name: string;
  input: CalculatorInput;
  result: CalculatorResult;
  notes?: string;
}

export interface FullCalculatorAnalysis {
  revenueSummary: RevenueSummary;
  totalTarget: CalculatorResult;
  incrementalGap: CalculatorResult;
  historical: HistoricalFunnelAnalytics;
  comparison: StageComparison[];
  economics: EconomicsResult;
  capacity: CapacityResult;
  salesCycle: SalesCycleAnalysis;
  diagnostics: SalesDiagnostic[];
  actionPlan: ActionPlanItem[];
}
