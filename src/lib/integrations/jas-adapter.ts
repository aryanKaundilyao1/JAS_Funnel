import type { ConsentRecord } from "@/types/analytics";
import type { BusinessContact, BusinessRequirement, RequirementStatus } from "@/types/requirements";

/**
 * Future JAS Connect Sync Integration Boundary (DEFERRED — Post-Verification).
 *
 * Status: UNVERIFIED / DEFERRED per docs/04-data/JAS_INTEGRATION.md.
 * Rules:
 * 1. Main JAS production schemas (organizations, contacts, opportunities, evidence)
 *    are UNVERIFIED and must be inspected and owner-approved before any network calls.
 * 2. Only requirements in VERIFIED or QUALIFIED status with valid granted consent
 *    are eligible for future sync.
 * 3. Never auto-sync PENDING_VERIFICATION records into paying customer feeds.
 */

export const SYNC_ELIGIBLE_STATUSES: ReadonlySet<RequirementStatus> = new Set([
  "VERIFIED",
  "QUALIFIED",
]);

export interface JasOrganizationPayload {
  companyName: string;
  companyWebsite?: string | null;
  industry?: string | null;
  country?: string | null;
  companySize?: string | null;
}

export interface JasContactPayload {
  fullName: string;
  email: string;
  designation?: string | null;
  phone?: string | null;
}

export interface JasOpportunityPayload {
  referenceCode: string;
  sourceToolId: string;
  toolVersion: string;
  category: string;
  description: string;
  budgetRange?: string | null;
  budgetCurrency?: string | null;
  purchaseTimeline?: string | null;
  desiredOutcome?: string | null;
}

export interface JasEvidencePayload {
  referenceCode: string;
  diagnosticSummary?: Record<string, unknown> | null;
}

export interface JasSyncBundle {
  organization: JasOrganizationPayload;
  contact: JasContactPayload;
  opportunity: JasOpportunityPayload;
  evidence?: JasEvidencePayload;
}

export interface JasSyncResult {
  synced: boolean;
  reason?: string;
  externalReferenceId?: string;
}

export interface JasConnectSyncAdapter {
  syncVerifiedRequirement(
    contact: BusinessContact,
    requirement: BusinessRequirement,
    consents: ConsentRecord[]
  ): Promise<JasSyncResult>;
}

/**
 * Checks whether a requirement meets baseline eligibility for future JAS Connect sync.
 */
export function isEligibleForJasSync(
  requirement: Pick<BusinessRequirement, "status">,
  consents: Pick<ConsentRecord, "purpose" | "granted" | "withdrawnAt">[]
): boolean {
  if (!SYNC_ELIGIBLE_STATUSES.has(requirement.status)) {
    return false;
  }
  return consents.some((c) => c.purpose === "REQUIREMENT_CONTACT" && c.granted && !c.withdrawnAt);
}

/**
 * Safe no-op adapter for MVP. Performs zero network calls.
 */
export class DeferredJasConnectAdapter implements JasConnectSyncAdapter {
  async syncVerifiedRequirement(
    _contact: BusinessContact,
    requirement: BusinessRequirement,
    consents: ConsentRecord[]
  ): Promise<JasSyncResult> {
    if (!isEligibleForJasSync(requirement, consents)) {
      return {
        synced: false,
        reason: "Requirement is not in a sync-eligible status or lacks active consent.",
      };
    }
    return {
      synced: false,
      reason: "DEFERRED: JAS Connect sync adapter is disabled in MVP pending schema verification.",
    };
  }
}
