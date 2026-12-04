import { randomBytes } from "node:crypto";
import { and, eq, gte } from "drizzle-orm";
import { getDb, type DatabaseClient } from "@/lib/database/client";
import { businessContacts, consentRecords, networkInterests } from "@/lib/database/schema";
import { DUPLICATE_COOLDOWN_MS } from "@/lib/security";
import { sha256Hex } from "@/lib/security/rate-limit";
import type { NetworkInterestInput } from "@/lib/validation/network";
import type { ConsentPurpose } from "@/types/analytics";
import type { NetworkInterestType } from "@/types/network";

export class DatabaseUnavailableError extends Error {
  constructor(message = "Database is not configured or unavailable.") {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

export class DuplicateSubmissionError extends Error {
  constructor(
    message = "A matching registration was already submitted recently. Please wait before submitting again."
  ) {
    super(message);
    this.name = "DuplicateSubmissionError";
  }
}

export interface NetworkInterestRegistrationResult {
  referenceCode: string;
  interestType: NetworkInterestType;
  status: "REGISTERED";
  message: string;
}

const INTEREST_CONSENT_PURPOSE_MAP: Record<NetworkInterestType, ConsentPurpose> = {
  COMMUNITY: "COMMUNITY_INTEREST",
  CONTRIBUTOR: "CONTRIBUTOR_INTEREST",
  SERVICE_PROVIDER: "PROVIDER_INTEREST",
};

const INTEREST_CONFIRMATION_MESSAGES: Record<NetworkInterestType, string> = {
  COMMUNITY: "Your community interest registration has been recorded.",
  CONTRIBUTOR: "Your contributor registration has been recorded.",
  SERVICE_PROVIDER: "Your service provider registration has been recorded.",
};

export function mapInterestTypeToConsentPurpose(interestType: NetworkInterestType): ConsentPurpose {
  return INTEREST_CONSENT_PURPOSE_MAP[interestType];
}

export function generateNetworkReferenceCode(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `NET-${year}-${suffix}`;
}

export function computeNetworkSubmissionHash(input: NetworkInterestInput): string {
  const canonical = {
    interestType: input.interestType,
    email: input.email.trim().toLowerCase(),
    companyName: input.companyName.trim().toLowerCase(),
    linkedinUrl: (input.linkedinUrl ?? "").trim().toLowerCase(),
    capabilitiesSummary: (input.capabilitiesSummary ?? "").trim(),
  };
  return sha256Hex(JSON.stringify(canonical));
}

/**
 * Persists a network interest registration, resolving or inserting the contact
 * without overwriting existing identity fields, enforcing duplicate cooldown,
 * and recording explicit consent in a single transaction.
 */
export async function persistNetworkInterest(
  input: NetworkInterestInput,
  dbClient?: DatabaseClient | null
): Promise<NetworkInterestRegistrationResult> {
  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const submissionHash = computeNetworkSubmissionHash(input);
  const cooldownSince = new Date(Date.now() - DUPLICATE_COOLDOWN_MS);
  const normalizedEmail = input.email.trim().toLowerCase();

  return db.transaction(async (tx) => {
    const recentDuplicates = await tx
      .select({ id: networkInterests.id })
      .from(networkInterests)
      .where(
        and(
          eq(networkInterests.submissionHash, submissionHash),
          gte(networkInterests.createdAt, cooldownSince)
        )
      )
      .limit(1);

    if (recentDuplicates.length > 0) {
      throw new DuplicateSubmissionError();
    }

    const existingContacts = await tx
      .select({ id: businessContacts.id })
      .from(businessContacts)
      .where(eq(businessContacts.email, normalizedEmail))
      .limit(1);

    let contactId: string;
    if (existingContacts.length > 0 && existingContacts[0]) {
      contactId = existingContacts[0].id;
    } else {
      const insertedContacts = await tx
        .insert(businessContacts)
        .values({
          fullName: input.fullName.trim(),
          email: normalizedEmail,
          companyName: input.companyName.trim(),
          designation: input.designation || null,
          phone: input.phone || null,
        })
        .returning({ id: businessContacts.id });

      if (!insertedContacts[0]) {
        throw new Error("Failed to create business contact record.");
      }
      contactId = insertedContacts[0].id;
    }

    const referenceCode = generateNetworkReferenceCode();

    await tx.insert(networkInterests).values({
      referenceCode,
      contactId,
      interestType: input.interestType,
      linkedinUrl: input.linkedinUrl || null,
      expertiseIndustries: input.expertiseIndustries,
      geographicCoverage: input.geographicCoverage,
      opportunityCategories: input.opportunityCategories,
      capabilitiesSummary: input.capabilitiesSummary || null,
      contributionPreferences: input.contributionPreferences || null,
      preferredCustomerTypes: input.preferredCustomerTypes || null,
      targetMarkets: input.targetMarkets || null,
      minEngagementValue: input.minEngagementValue || null,
      commercialPreferences: input.commercialPreferences || null,
      submissionHash,
      status: "REGISTERED",
    });

    await tx.insert(consentRecords).values({
      contactId,
      requirementId: null,
      purpose: mapInterestTypeToConsentPurpose(input.interestType),
      granted: true,
      noticeVersion: input.noticeVersion,
      sourceToolId: input.sourceToolId || null,
    });

    return {
      referenceCode,
      interestType: input.interestType,
      status: "REGISTERED",
      message: INTEREST_CONFIRMATION_MESSAGES[input.interestType],
    };
  });
}
