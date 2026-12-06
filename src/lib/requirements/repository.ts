import { randomBytes } from "node:crypto";
import { and, desc, eq, gte } from "drizzle-orm";
import { buildRequirementConsentRecords } from "@/lib/consent/service";
import type { DatabaseClient } from "@/lib/database/client";
import {
  businessContacts,
  businessRequirements,
  consentRecords,
  requirementReviews,
} from "@/lib/database/schema";
import type { NormalizedRequirementRecord } from "@/lib/requirements/normalization";
import { DUPLICATE_COOLDOWN_MS } from "@/lib/security";
import type { RequirementStatus } from "@/types/requirements";

export class IdempotencyConflictError extends Error {
  readonly statusCode = 409;
  readonly code = "IDEMPOTENCY_CONFLICT";

  constructor(
    message = "Idempotency key was already used for a different requirement submission."
  ) {
    super(message);
    this.name = "IdempotencyConflictError";
  }
}

export class DuplicateSubmissionError extends Error {
  readonly statusCode = 409;
  readonly code = "DUPLICATE_SUBMISSION";

  constructor(
    message = "A matching requirement was recently submitted. Please wait before submitting again."
  ) {
    super(message);
    this.name = "DuplicateSubmissionError";
  }
}

export class RequirementNotFoundError extends Error {
  readonly statusCode = 404;
  readonly code = "REQUIREMENT_NOT_FOUND";

  constructor(message = "Requirement record not found.") {
    super(message);
    this.name = "RequirementNotFoundError";
  }
}

export class InvalidStatusTransitionError extends Error {
  readonly statusCode = 409;
  readonly code = "INVALID_STATUS_TRANSITION";

  constructor(fromStatus: RequirementStatus, toStatus: RequirementStatus) {
    super(`Transition from ${fromStatus} to ${toStatus} is not permitted.`);
    this.name = "InvalidStatusTransitionError";
  }
}

export const ALLOWED_STATUS_TRANSITIONS: Record<RequirementStatus, readonly RequirementStatus[]> = {
  PENDING_VERIFICATION: [
    "NEEDS_INFORMATION",
    "VERIFIED",
    "DUPLICATE",
    "REJECTED",
    "WITHDRAWN",
    "CLOSED",
  ],
  NEEDS_INFORMATION: [
    "PENDING_VERIFICATION",
    "VERIFIED",
    "DUPLICATE",
    "REJECTED",
    "WITHDRAWN",
    "CLOSED",
  ],
  VERIFIED: ["QUALIFIED", "DUPLICATE", "REJECTED", "WITHDRAWN", "CLOSED"],
  QUALIFIED: ["MATCHING_APPROVED", "REJECTED", "WITHDRAWN", "CLOSED"],
  MATCHING_APPROVED: ["INTRODUCTION_MADE", "WITHDRAWN", "CLOSED"],
  INTRODUCTION_MADE: ["CONVERTED", "WITHDRAWN", "CLOSED"],
  CONVERTED: ["CLOSED"],
  DUPLICATE: ["CLOSED"],
  REJECTED: ["CLOSED"],
  WITHDRAWN: ["CLOSED"],
  CLOSED: [],
};

export function isAllowedStatusTransition(
  fromStatus: RequirementStatus,
  toStatus: RequirementStatus
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[fromStatus].includes(toStatus);
}

export function generateRequirementReferenceCode(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `REQ-${year}-${suffix}`;
}

export interface CreateRequirementParams {
  normalized: NormalizedRequirementRecord;
  submissionHash: string;
  idempotencyKey?: string;
  userId?: string | null;
  nowMs?: number;
}

export interface CreateRequirementResult {
  referenceCode: string;
  status: RequirementStatus;
  idempotentReplay: boolean;
}

/**
 * Persists a new business requirement, resolving/creating the business contact
 * and recording immutable consent records inside a single PostgreSQL transaction.
 */
export async function createRequirementSubmission(
  db: DatabaseClient,
  params: CreateRequirementParams
): Promise<CreateRequirementResult> {
  const nowMs = params.nowMs ?? Date.now();
  const now = new Date(nowMs);
  const cooldownCutoff = new Date(nowMs - DUPLICATE_COOLDOWN_MS);

  return db.transaction(async (tx) => {
    if (params.idempotencyKey) {
      const existingByIdempotency = await tx
        .select({
          referenceCode: businessRequirements.referenceCode,
          status: businessRequirements.status,
          submissionHash: businessRequirements.submissionHash,
        })
        .from(businessRequirements)
        .where(eq(businessRequirements.idempotencyKey, params.idempotencyKey))
        .limit(1);

      const existing = existingByIdempotency[0];
      if (existing) {
        if (existing.submissionHash === params.submissionHash) {
          return {
            referenceCode: existing.referenceCode,
            status: existing.status as RequirementStatus,
            idempotentReplay: true,
          };
        }
        throw new IdempotencyConflictError();
      }
    }

    const recentDuplicate = await tx
      .select({ id: businessRequirements.id })
      .from(businessRequirements)
      .where(
        and(
          eq(businessRequirements.submissionHash, params.submissionHash),
          gte(businessRequirements.createdAt, cooldownCutoff)
        )
      )
      .limit(1);

    if (recentDuplicate.length > 0) {
      throw new DuplicateSubmissionError();
    }

    // Resolve contact by normalized email; do not overwrite existing identity fields
    const existingContacts = await tx
      .select({ id: businessContacts.id })
      .from(businessContacts)
      .where(eq(businessContacts.email, params.normalized.contact.email))
      .limit(1);

    let contactId: string;
    if (existingContacts[0]) {
      contactId = existingContacts[0].id;
    } else {
      const insertedContacts = await tx
        .insert(businessContacts)
        .values({
          fullName: params.normalized.contact.fullName,
          email: params.normalized.contact.email,
          companyName: params.normalized.contact.companyName,
          designation: params.normalized.contact.designation,
          phone: params.normalized.contact.phone,
          companyWebsite: params.normalized.contact.companyWebsite,
          industry: params.normalized.contact.industry,
          country: params.normalized.contact.country,
          companySize: params.normalized.contact.companySize,
        })
        .returning({ id: businessContacts.id });

      const insertedContact = insertedContacts[0];
      if (!insertedContact) {
        throw new Error("Failed to insert business contact.");
      }
      contactId = insertedContact.id;
    }

    const referenceCode = generateRequirementReferenceCode(now);
    const resolvedUserId = params.userId ?? params.normalized.userId ?? null;

    const insertedRequirements = await tx
      .insert(businessRequirements)
      .values({
        referenceCode,
        contactId,
        userId: resolvedUserId,
        sourceToolId: params.normalized.requirement.sourceToolId,
        toolVersion: params.normalized.requirement.toolVersion,
        submissionEntryPoint: params.normalized.requirement.submissionEntryPoint,
        category: params.normalized.requirement.category,
        description: params.normalized.requirement.description,
        productsServices: params.normalized.requirement.productsServices,
        targetCustomers: params.normalized.requirement.targetCustomers,
        targetMarkets: params.normalized.requirement.targetMarkets,
        budgetRange: params.normalized.requirement.budgetRange,
        budgetCurrency: params.normalized.requirement.budgetCurrency,
        purchaseTimeline: params.normalized.requirement.purchaseTimeline,
        desiredOutcome: params.normalized.requirement.desiredOutcome,
        diagnosticSummary: params.normalized.requirement.diagnosticSummary,
        campaignAttribution: params.normalized.requirement.campaignAttribution,
        partnerReferral: params.normalized.requirement.partnerReferral,
        idempotencyKey: params.idempotencyKey ?? null,
        submissionHash: params.submissionHash,
        status: "PENDING_VERIFICATION",
      })
      .returning({
        id: businessRequirements.id,
        referenceCode: businessRequirements.referenceCode,
        status: businessRequirements.status,
      });

    const createdRequirement = insertedRequirements[0];
    if (!createdRequirement) {
      throw new Error("Failed to insert business requirement.");
    }

    const consentRows = buildRequirementConsentRecords({
      contactId,
      requirementId: createdRequirement.id,
      sourceToolId: params.normalized.requirement.sourceToolId,
      consents: params.normalized.consents,
      grantedAt: now,
    }).map((row) => ({
      ...row,
      userId: resolvedUserId,
    }));

    await tx.insert(consentRecords).values(consentRows);

    return {
      referenceCode: createdRequirement.referenceCode,
      status: createdRequirement.status as RequirementStatus,
      idempotentReplay: false,
    };
  });
}

export interface ListRequirementsForReviewOptions {
  status?: RequirementStatus;
  limit?: number;
  offset?: number;
}

const MAX_REVIEW_PAGE_SIZE = 100;
const DEFAULT_REVIEW_PAGE_SIZE = 25;

/**
 * Internal review query with bounded pagination (limit <= 100).
 */
export async function listRequirementsForReview(
  db: DatabaseClient,
  options: ListRequirementsForReviewOptions = {}
) {
  const boundedLimit = Math.min(
    Math.max(1, options.limit ?? DEFAULT_REVIEW_PAGE_SIZE),
    MAX_REVIEW_PAGE_SIZE
  );
  const boundedOffset = Math.max(0, options.offset ?? 0);

  const query = db
    .select({
      id: businessRequirements.id,
      referenceCode: businessRequirements.referenceCode,
      contactId: businessRequirements.contactId,
      sourceToolId: businessRequirements.sourceToolId,
      toolVersion: businessRequirements.toolVersion,
      submissionEntryPoint: businessRequirements.submissionEntryPoint,
      category: businessRequirements.category,
      status: businessRequirements.status,
      budgetRange: businessRequirements.budgetRange,
      budgetCurrency: businessRequirements.budgetCurrency,
      purchaseTimeline: businessRequirements.purchaseTimeline,
      createdAt: businessRequirements.createdAt,
      updatedAt: businessRequirements.updatedAt,
    })
    .from(businessRequirements);

  if (options.status) {
    return query
      .where(eq(businessRequirements.status, options.status))
      .orderBy(desc(businessRequirements.createdAt))
      .limit(boundedLimit)
      .offset(boundedOffset);
  }

  return query
    .orderBy(desc(businessRequirements.createdAt))
    .limit(boundedLimit)
    .offset(boundedOffset);
}

/**
 * Internal review detail loader returning requirement, contact, consents, and review audit trail.
 */
export async function getRequirementByIdForReview(db: DatabaseClient, requirementId: string) {
  const rows = await db
    .select()
    .from(businessRequirements)
    .where(eq(businessRequirements.id, requirementId))
    .limit(1);

  const requirement = rows[0];
  if (!requirement) {
    return null;
  }

  const [contacts, consents, reviews] = await Promise.all([
    db
      .select()
      .from(businessContacts)
      .where(eq(businessContacts.id, requirement.contactId))
      .limit(1),
    db.select().from(consentRecords).where(eq(consentRecords.requirementId, requirement.id)),
    db
      .select()
      .from(requirementReviews)
      .where(eq(requirementReviews.requirementId, requirement.id))
      .orderBy(desc(requirementReviews.createdAt)),
  ]);

  return {
    requirement,
    contact: contacts[0] ?? null,
    consents,
    reviews,
  };
}

export interface RecordStatusTransitionParams {
  requirementId: string;
  reviewerRef: string;
  newStatus: RequirementStatus;
  notes?: string;
}

/**
 * Atomically validates and records an internal requirement status transition
 * along with its audit entry in `requirement_reviews`.
 */
export async function recordRequirementStatusTransition(
  db: DatabaseClient,
  params: RecordStatusTransitionParams
) {
  return db.transaction(async (tx) => {
    const existingRows = await tx
      .select({
        id: businessRequirements.id,
        referenceCode: businessRequirements.referenceCode,
        status: businessRequirements.status,
      })
      .from(businessRequirements)
      .where(eq(businessRequirements.id, params.requirementId))
      .limit(1);

    const existing = existingRows[0];
    if (!existing) {
      throw new RequirementNotFoundError();
    }

    const previousStatus = existing.status as RequirementStatus;
    if (!isAllowedStatusTransition(previousStatus, params.newStatus)) {
      throw new InvalidStatusTransitionError(previousStatus, params.newStatus);
    }

    const now = new Date();

    const updatedRows = await tx
      .update(businessRequirements)
      .set({
        status: params.newStatus,
        updatedAt: now,
      })
      .where(eq(businessRequirements.id, params.requirementId))
      .returning({
        id: businessRequirements.id,
        referenceCode: businessRequirements.referenceCode,
        status: businessRequirements.status,
        updatedAt: businessRequirements.updatedAt,
      });

    const reviewRows = await tx
      .insert(requirementReviews)
      .values({
        requirementId: params.requirementId,
        reviewerRef: params.reviewerRef,
        previousStatus,
        newStatus: params.newStatus,
        notes: params.notes ?? null,
      })
      .returning();

    return {
      requirement: updatedRows[0],
      review: reviewRows[0],
    };
  });
}
