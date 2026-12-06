/**
 * PENDING_LEGAL_POLICY: Automated record purging is disabled until the Product
 * Owner and legal counsel approve explicit retention windows, legal-hold rules,
 * and commercial audit requirements.
 */
export const RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY" as const;

export const RETENTION_RECORD_CLASSES = [
  "TOOLKIT_ACCOUNT",
  "TOOLKIT_PROFILE",
  "TOOLKIT_ACTIVITY",
  "BUSINESS_REQUIREMENT",
  "BUSINESS_CONTACT",
  "CONSENT_RECORD",
  "NETWORK_INTEREST",
  "RESEARCH_CONTRIBUTION",
  "TOOL_EVENT",
] as const;

export type RetentionRecordClass = (typeof RETENTION_RECORD_CLASSES)[number];

export interface RetentionEvaluationInput {
  recordClass: RetentionRecordClass;
  createdAt: Date | string;
  hasActiveOptionalConsent?: boolean;
  optionalConsentWithdrawn?: boolean;
  requirementStatus?: string;
}

export interface RetentionEvaluationResult {
  policyStatus: typeof RETENTION_POLICY_STATUS;
  recordClass: RetentionRecordClass;
  autoPurgePermitted: false;
  action: "RETAIN_PENDING_POLICY";
  reason: string;
  optionalConsentWithdrawalErasesRequirement: false;
}

/**
 * Evaluates retention status for a given record class.
 * Never auto-purges records without an owner-approved legal retention policy.
 * Explicitly enforces that withdrawing optional network/marketing consent does
 * not erase valid business requirement records.
 */
export function evaluateRecordRetention(
  input: RetentionEvaluationInput
): RetentionEvaluationResult {
  let reason =
    "Record retained under PENDING_LEGAL_POLICY; automated purging requires owner-approved retention schedule.";

  if (input.recordClass === "CONSENT_RECORD") {
    reason =
      "Consent audit records are immutable and retained for compliance verification under PENDING_LEGAL_POLICY.";
  } else if (input.recordClass === "TOOLKIT_ACCOUNT" || input.recordClass === "TOOLKIT_PROFILE") {
    reason =
      "Account and professional profile records are retained under PENDING_LEGAL_POLICY; automated deletion is disabled until owner-approved retention and deletion-fulfillment windows are configured.";
  } else if (input.recordClass === "TOOLKIT_ACTIVITY") {
    reason =
      "Limited authenticated toolkit activity records are retained under PENDING_LEGAL_POLICY; automated purging requires an owner-approved retention schedule.";
  } else if (input.recordClass === "BUSINESS_REQUIREMENT" && input.optionalConsentWithdrawn) {
    reason =
      "Withdrawing optional network or marketing consent does not erase valid commercial requirement records; retained under PENDING_LEGAL_POLICY.";
  } else if (input.recordClass === "RESEARCH_CONTRIBUTION") {
    reason =
      "Anonymized, banded research contributions contain no contact PII and are retained under PENDING_LEGAL_POLICY.";
  }

  return {
    policyStatus: RETENTION_POLICY_STATUS,
    recordClass: input.recordClass,
    autoPurgePermitted: false,
    action: "RETAIN_PENDING_POLICY",
    reason,
    optionalConsentWithdrawalErasesRequirement: false,
  };
}
