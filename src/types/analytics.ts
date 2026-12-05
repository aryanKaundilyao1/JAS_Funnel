export const CONSENT_PURPOSES = [
  "REQUIREMENT_CONTACT",
  "DIAGNOSTIC_ATTACHMENT",
  "COMMUNITY_INTEREST",
  "CONTRIBUTOR_INTEREST",
  "PROVIDER_INTEREST",
  "MARKETING_OPT_IN",
  "THIRD_PARTY_INTRO",
] as const;

export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export interface ConsentRecord {
  id: string;
  contactId: string;
  requirementId?: string | null;
  purpose: ConsentPurpose;
  granted: boolean;
  noticeVersion: string;
  grantedAt: string;
  withdrawnAt?: string | null;
}

export interface ResearchContribution {
  id: string;
  toolId: string;
  industry?: string | null;
  companySizeBand?: string | null;
  market?: string | null;
  dealValueBand?: string | null;
  revenueGapBand?: string | null;
  qualificationRateBand?: string | null;
  winRateBand?: string | null;
  salesTeamSizeBand?: string | null;
  primaryBottleneck?: string | null;
  noticeVersion: string;
  createdAt: string;
}

export const ANALYTICS_EVENT_NAMES = [
  "tool_viewed",
  "calculator_started",
  "calculator_completed",
  "scenario_changed",
  "report_exported",
  "requirement_form_started",
  "requirement_submitted",
  "research_contribution_submitted",
  "community_link_clicked",
  "contributor_interest_submitted",
  "provider_interest_submitted",
  "visualization_changed",
  "scenario_comparison_viewed",
  "chart_exported",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

/**
 * Strictly allowlisted metadata for usage analytics.
 * Never include PII or exact calculator financial/funnel inputs.
 */
export interface AnalyticsEventMetadata {
  toolId?: string;
  referrerDomain?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  reportingPeriod?: "monthly" | "quarterly" | "annual";
  currency?: "USD" | "INR" | "GBP" | "EUR";
  mode?: "total" | "gap";
  hasDiagnostics?: boolean;
  changedField?: string;
  exportType?: "copy" | "print";
  entryPoint?: "calculator" | "direct" | "quick_enquiry";
  category?: string;
  diagnosticAttached?: boolean;
  sourceRoute?: string;
  visualizationId?: string;
  chartType?: string;
  analysisSection?: string;
  exportFormat?: "svg" | "png" | "csv" | "print";
}

export interface AnalyticsEvent {
  id?: string;
  toolId: string;
  eventName: AnalyticsEventName;
  sessionNonce?: string | null;
  attribution?: {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    referrerDomain?: string;
  } | null;
  metadata?: AnalyticsEventMetadata | null;
  createdAt?: string;
}
