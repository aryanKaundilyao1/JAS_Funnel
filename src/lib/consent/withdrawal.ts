import { eq } from "drizzle-orm";
import {
  requestContactDeletion,
  withdrawConsent,
  type ConsentPurpose,
  type ContactDeletionRequestInput,
  type WithdrawConsentInput,
} from "@/lib/consent/service";
import { getDb, type DatabaseClient } from "@/lib/database/client";
import { businessContacts } from "@/lib/database/schema";
import { requireOperatorContext, type OperatorContext } from "@/lib/internal/authorization";
import { recordRequirementStatusTransition } from "@/lib/requirements/repository";
import { DatabaseUnavailableError } from "@/lib/requirements/service";

export const OPTIONAL_CONSENT_PURPOSES: ReadonlySet<ConsentPurpose> = new Set([
  "MARKETING_OPT_IN",
  "COMMUNITY_INTEREST",
  "CONTRIBUTOR_INTEREST",
  "PROVIDER_INTEREST",
  "THIRD_PARTY_INTRO",
  "DIAGNOSTIC_ATTACHMENT",
]);

export class ContactNotFoundError extends Error {
  readonly statusCode = 404;
  readonly code = "CONTACT_NOT_FOUND";

  constructor(message = "Business contact record not found.") {
    super(message);
    this.name = "ContactNotFoundError";
  }
}

/**
 * Authorized internal consent withdrawal.
 * Withdrawing optional network, marketing, or third-party intro consent marks
 * the matching consent_records withdrawn without erasing valid business_requirements.
 */
export async function executeConsentWithdrawal(
  operator: OperatorContext | null | undefined,
  input: WithdrawConsentInput,
  dbClient?: DatabaseClient | null
) {
  requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"]);
  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const withdrawalResult = await withdrawConsent(db, input);
  return {
    ...withdrawalResult,
    requirementRecordsPreserved: true,
    isOptionalConsentPurpose: OPTIONAL_CONSENT_PURPOSES.has(input.purpose),
  };
}

export interface WithdrawRequirementInput {
  requirementId: string;
  contactId: string;
  reason: string;
  alsoWithdrawContactConsent?: boolean;
}

/**
 * Authorized internal withdrawal of a commercial requirement.
 * Transitions status to WITHDRAWN with audit log and optionally withdraws
 * REQUIREMENT_CONTACT consent for that requirement without deleting audit history.
 */
export async function executeRequirementWithdrawal(
  operator: OperatorContext | null | undefined,
  input: WithdrawRequirementInput,
  dbClient?: DatabaseClient | null
) {
  const verifiedOperator = requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"]);
  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const reason = input.reason.trim();
  if (!reason) {
    throw new Error("A non-empty reason is required to withdraw a requirement.");
  }

  const transition = await recordRequirementStatusTransition(db, {
    requirementId: input.requirementId,
    reviewerRef: verifiedOperator.operatorId,
    newStatus: "WITHDRAWN",
    notes: reason,
  });

  let consentWithdrawal = null;
  if (input.alsoWithdrawContactConsent) {
    consentWithdrawal = await withdrawConsent(db, {
      contactId: input.contactId,
      purpose: "REQUIREMENT_CONTACT",
      requirementId: input.requirementId,
    });
  }

  return {
    transition,
    consentWithdrawal,
    auditHistoryPreserved: true,
  };
}

export interface ContactCorrectionInput {
  contactId: string;
  updates: {
    fullName?: string;
    companyName?: string;
    designation?: string | null;
    phone?: string | null;
    companyWebsite?: string | null;
    industry?: string | null;
    country?: string | null;
    companySize?: string | null;
  };
}

/**
 * Authorized internal contact correction. Updates allowlisted contact fields
 * while leaving immutable consent_records intact.
 */
export async function executeContactCorrection(
  operator: OperatorContext | null | undefined,
  input: ContactCorrectionInput,
  dbClient?: DatabaseClient | null
) {
  requireOperatorContext(operator, ["REVIEWER", "ADMIN"]);
  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const setPayload: Partial<typeof businessContacts.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.updates.fullName !== undefined) setPayload.fullName = input.updates.fullName.trim();
  if (input.updates.companyName !== undefined) {
    setPayload.companyName = input.updates.companyName.trim();
  }
  if (input.updates.designation !== undefined) setPayload.designation = input.updates.designation;
  if (input.updates.phone !== undefined) setPayload.phone = input.updates.phone;
  if (input.updates.companyWebsite !== undefined) {
    setPayload.companyWebsite = input.updates.companyWebsite;
  }
  if (input.updates.industry !== undefined) setPayload.industry = input.updates.industry;
  if (input.updates.country !== undefined) setPayload.country = input.updates.country;
  if (input.updates.companySize !== undefined) setPayload.companySize = input.updates.companySize;

  const updated = await db
    .update(businessContacts)
    .set(setPayload)
    .where(eq(businessContacts.id, input.contactId))
    .returning({
      id: businessContacts.id,
      fullName: businessContacts.fullName,
      companyName: businessContacts.companyName,
      updatedAt: businessContacts.updatedAt,
    });

  if (!updated[0]) {
    throw new ContactNotFoundError();
  }

  return {
    contact: updated[0],
    consentAuditPreserved: true,
  };
}

/**
 * Authorized contact deletion request. Queues behind owner-approved retention
 * policy and never executes automated destructive deletion.
 */
export async function executeAuthorizedDeletionRequest(
  operator: OperatorContext | null | undefined,
  input: ContactDeletionRequestInput
) {
  requireOperatorContext(operator, ["ADMIN"]);
  return requestContactDeletion(input);
}
