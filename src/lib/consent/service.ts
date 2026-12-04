import { and, eq, isNull } from "drizzle-orm";
import type { DatabaseClient } from "@/lib/database/client";
import { consentRecords } from "@/lib/database/schema";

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

export interface RequirementConsentFlags {
  requirementContact: boolean;
  diagnosticAttachment: boolean;
  communityInterest: boolean;
  contributorInterest: boolean;
  providerInterest: boolean;
  marketingOptIn: boolean;
  thirdPartyIntro: boolean;
  noticeVersion: string;
}

export interface ConsentRecordInsertPayload {
  contactId: string;
  requirementId: string | null;
  purpose: ConsentPurpose;
  granted: boolean;
  noticeVersion: string;
  sourceToolId: string;
  grantedAt: Date;
  withdrawnAt: Date | null;
}

export interface BuildRequirementConsentsParams {
  contactId: string;
  requirementId: string | null;
  sourceToolId: string;
  consents: RequirementConsentFlags;
  grantedAt?: Date;
}

const PURPOSE_FLAG_MAP: ReadonlyArray<{
  purpose: ConsentPurpose;
  key: Exclude<keyof RequirementConsentFlags, "noticeVersion">;
}> = [
  { purpose: "REQUIREMENT_CONTACT", key: "requirementContact" },
  { purpose: "DIAGNOSTIC_ATTACHMENT", key: "diagnosticAttachment" },
  { purpose: "COMMUNITY_INTEREST", key: "communityInterest" },
  { purpose: "CONTRIBUTOR_INTEREST", key: "contributorInterest" },
  { purpose: "PROVIDER_INTEREST", key: "providerInterest" },
  { purpose: "MARKETING_OPT_IN", key: "marketingOptIn" },
  { purpose: "THIRD_PARTY_INTRO", key: "thirdPartyIntro" },
];

/**
 * Builds immutable consent_records insert payloads for all seven independent
 * consent purposes, preserving explicit granted/not-granted choices.
 */
export function buildRequirementConsentRecords(
  params: BuildRequirementConsentsParams
): ConsentRecordInsertPayload[] {
  const grantedAt = params.grantedAt ?? new Date();

  return PURPOSE_FLAG_MAP.map(({ purpose, key }) => ({
    contactId: params.contactId,
    requirementId: params.requirementId,
    purpose,
    granted: Boolean(params.consents[key]),
    noticeVersion: params.consents.noticeVersion,
    sourceToolId: params.sourceToolId,
    grantedAt,
    withdrawnAt: null,
  }));
}

/**
 * Builds a single consent_records insert payload for a standalone consent event.
 */
export function buildConsentRecord(params: {
  contactId: string;
  requirementId?: string | null;
  purpose: ConsentPurpose;
  granted: boolean;
  noticeVersion: string;
  sourceToolId: string;
  grantedAt?: Date;
}): ConsentRecordInsertPayload {
  return {
    contactId: params.contactId,
    requirementId: params.requirementId ?? null,
    purpose: params.purpose,
    granted: params.granted,
    noticeVersion: params.noticeVersion,
    sourceToolId: params.sourceToolId,
    grantedAt: params.grantedAt ?? new Date(),
    withdrawnAt: null,
  };
}

export interface WithdrawConsentInput {
  contactId: string;
  purpose: ConsentPurpose;
  requirementId?: string;
  withdrawnAt?: Date;
}

export interface ConsentWithdrawalResult {
  policyStatus: "PENDING_OPERATIONAL_POLICY";
  contactId: string;
  purpose: ConsentPurpose;
  updatedCount: number;
  withdrawnAt: string;
}

/**
 * PROPOSED — PENDING OWNER APPROVAL (Internal operational policy contract).
 * Marks matching active consent_records as withdrawn with a timestamp.
 * Not exposed as a public HTTP endpoint.
 */
export async function withdrawConsent(
  db: DatabaseClient,
  input: WithdrawConsentInput
): Promise<ConsentWithdrawalResult> {
  const withdrawnAt = input.withdrawnAt ?? new Date();
  const conditions = [
    eq(consentRecords.contactId, input.contactId),
    eq(consentRecords.purpose, input.purpose),
    eq(consentRecords.granted, true),
    isNull(consentRecords.withdrawnAt),
  ];

  if (input.requirementId) {
    conditions.push(eq(consentRecords.requirementId, input.requirementId));
  }

  const updated = await db
    .update(consentRecords)
    .set({ withdrawnAt })
    .where(and(...conditions))
    .returning({ id: consentRecords.id });

  return {
    policyStatus: "PENDING_OPERATIONAL_POLICY",
    contactId: input.contactId,
    purpose: input.purpose,
    updatedCount: updated.length,
    withdrawnAt: withdrawnAt.toISOString(),
  };
}

export interface ContactDeletionRequestInput {
  contactId: string;
  requestedBy: string;
  reason?: string;
}

export interface ContactDeletionResult {
  policyStatus: "PENDING_OPERATIONAL_POLICY";
  accepted: false;
  contactId: string;
  message: string;
}

/**
 * PROPOSED — PENDING OWNER APPROVAL (Internal operational policy contract).
 * Contact erasure/anonymization workflow requires owner-approved retention,
 * legal-hold, and commercial audit policy before destructive execution.
 */
export async function requestContactDeletion(
  input: ContactDeletionRequestInput
): Promise<ContactDeletionResult> {
  return {
    policyStatus: "PENDING_OPERATIONAL_POLICY",
    accepted: false,
    contactId: input.contactId,
    message:
      "Contact deletion is queued behind owner-approved operational retention policy; no automated deletion executed.",
  };
}
