import type {
  AvailabilityStatus,
  CalculationMode,
  Currency,
  FunnelStageKey,
  PlanningPeriod,
  ScenarioType,
} from "./calculator";

export const ANALYSIS_SECTIONS = [
  "REQUIRED_FUNNEL",
  "REVENUE_PROGRESS",
  "CURRENT_VS_REQUIRED",
  "SCENARIO_COMPARISON",
  "CONVERSION_SENSITIVITY",
  "SALES_ECONOMICS",
] as const;

export type AnalysisSection = (typeof ANALYSIS_SECTIONS)[number];

export const CHART_TYPES = [
  "funnel",
  "grouped_bar",
  "horizontal_bar",
  "donut",
  "pictorial",
  "scenario_bar",
  "sensitivity_line",
  "conversion_radar",
  "revenue_waterfall",
] as const;

export type ChartType = (typeof CHART_TYPES)[number];

export type ChartOrientation = "vertical" | "horizontal";

export type ChartExportFormat = "svg" | "png" | "csv" | "print";

export interface VisualizationDefinition {
  id: string;
  displayName: string;
  chartType: ChartType;
  description: string;
  analysisSection: AnalysisSection;
  compatibleModes: readonly CalculationMode[];
  supportedOrientations: readonly ChartOrientation[];
  supportedSettings: readonly (
    "orientation" | "showLabels" | "showConversions" | "showComparison" | "scenarioSelector"
  )[];
  availabilityRequirements: string[];
  exportCapabilities: readonly ChartExportFormat[];
  accessibilitySummary: string;
  isMvpCore: boolean;
}

export interface VisualizationCompatibility {
  visualizationId: string;
  compatible: boolean;
  status: AvailabilityStatus;
  reason?: string;
  fallbackVisualizationId?: string;
}

export interface VisualizationPreferences {
  analysisSection: AnalysisSection;
  visualizationId: string;
  mode: CalculationMode;
  orientation: ChartOrientation;
  showLabels: boolean;
  showConversions: boolean;
  showComparison: boolean;
  selectedScenarioType: ScenarioType;
}

export interface FunnelChartStageDatum {
  stageId: FunnelStageKey;
  label: string;
  required: number;
  current: number | null;
  shortfall: number | null;
  conversionRateToNextPct: number | null;
  explanation: string;
  status: AvailabilityStatus;
  /** Illustrative width percentage (0-100) clearly distinct from proportional scaling */
  illustrativeWidthPct: number;
  /** Proportional width percentage relative to top stage */
  proportionalWidthPct: number;
}

export interface FunnelVisualizationDataset {
  kind: "funnel";
  mode: CalculationMode;
  currency: Currency;
  planningPeriod: PlanningPeriod;
  status: AvailabilityStatus;
  reason?: string;
  widthScalingNote: string;
  stages: FunnelChartStageDatum[];
}

export interface ComparisonBarDatum {
  stageId: FunnelStageKey;
  label: string;
  required: number;
  current: number | null;
  additionalNeeded: number | null;
  achievementPercentage: number | null;
  status: AvailabilityStatus;
  warning?: string;
}

export interface ComparisonVisualizationDataset {
  kind: "comparison";
  mode: CalculationMode;
  planningPeriod: PlanningPeriod;
  orientation: ChartOrientation;
  hasCompatibleCurrentData: boolean;
  status: AvailabilityStatus;
  reason?: string;
  items: ComparisonBarDatum[];
}

export interface CircularSegmentDatum {
  id: string;
  label: string;
  value: number;
  percentage: number;
  tokenRole: "primary" | "accent" | "neutral" | "warning";
}

export interface RevenueProgressDataset {
  kind: "revenue_progress";
  currency: Currency;
  targetRevenue: number;
  expectedRevenue: number;
  revenueGap: number;
  revenueSurplus: number;
  /** Visual ring completion capped at 100% when target is exceeded */
  ringCompletionPct: number;
  /** Actual attainment % (can exceed 100%, or null if target is 0) */
  actualAttainmentPct: number | null;
  status: AvailabilityStatus;
  reason?: string;
  segments: CircularSegmentDatum[];
}

export interface PictorialSeries {
  id: string;
  label: string;
  iconName: "building" | "users" | "calendar" | "target" | "briefcase" | "dollar";
  exactValue: number;
  unitValue: number;
  totalUnits: number;
  filledUnits: number;
  partialFraction: number;
  scaleDisclosure: string;
}

export interface PictorialVisualizationDataset {
  kind: "pictorial";
  mode: CalculationMode;
  currency: Currency;
  status: AvailabilityStatus;
  reason?: string;
  maxIconsPerRow: number;
  series: PictorialSeries[];
}

export interface ScenarioChartDatum {
  scenarioId: string;
  label: string;
  scenarioType: ScenarioType;
  prospects: number;
  bookedMeetings: number;
  attendedMeetings: number;
  qualifiedOpportunities: number;
  deals: number;
  nominalPipelineValue: number;
  bookedMeetingsDelta: number | null;
  bookedMeetingsReductionPct: number | null;
}

export interface ScenarioVisualizationDataset {
  kind: "scenario_comparison";
  mode: CalculationMode;
  currency: Currency;
  status: AvailabilityStatus;
  reason?: string;
  activitySeries: ScenarioChartDatum[];
  estimateDisclaimer: string;
}

export type SensitivityVariable =
  | "contactToBookingRate"
  | "meetingAttendanceRate"
  | "qualificationRate"
  | "opportunityWinRate"
  | "averageDealValue";

export interface SensitivityPoint {
  variableValue: number;
  label: string;
  status: AvailabilityStatus;
  requiredProspects: number | null;
  requiredBookedMeetings: number | null;
  requiredQualifiedOpportunities: number | null;
  requiredDeals: number | null;
  nominalPipelineValue: number | null;
}

export interface SensitivityVisualizationDataset {
  kind: "sensitivity";
  independentVariable: SensitivityVariable;
  mode: CalculationMode;
  currency: Currency;
  points: SensitivityPoint[];
  disclaimer: string;
}

export interface RadarAxisDatum {
  axisKey:
    "contactToBookingRate" | "meetingAttendanceRate" | "qualificationRate" | "opportunityWinRate";
  label: string;
  baselinePct: number;
  comparisonPct: number | null;
}

export interface RadarVisualizationDataset {
  kind: "radar";
  comparisonLabel: string | null;
  axes: RadarAxisDatum[];
  methodologyNote: string;
}

export interface WaterfallStepDatum {
  id: string;
  label: string;
  value: number;
  runningTotal: number;
  stepType: "base" | "gap" | "modeled" | "surplus" | "total";
  isModeledEstimate: boolean;
}

export interface WaterfallVisualizationDataset {
  kind: "waterfall";
  currency: Currency;
  status: AvailabilityStatus;
  reason?: string;
  steps: WaterfallStepDatum[];
  disclaimer: string;
}

export interface AccessibleChartSummary {
  title: string;
  ariaLabel: string;
  summaryText: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  notes: string[];
}
