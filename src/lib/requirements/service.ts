import { getDb } from "@/lib/database/client";
import {
  computeSubmissionHash,
  normalizeRequirementSubmission,
} from "@/lib/requirements/normalization";
import {
  createRequirementSubmission,
  getRequirementByIdForReview,
  listRequirementsForReview,
  recordRequirementStatusTransition,
  type CreateRequirementResult,
  type ListRequirementsForReviewOptions,
  type RecordStatusTransitionParams,
} from "@/lib/requirements/repository";
import { getToolById } from "@/lib/tools/registry";
import type { RequirementSubmissionInput } from "@/lib/validation/requirements";

export class DatabaseUnavailableError extends Error {
  readonly statusCode = 503;
  readonly code = "DATABASE_UNAVAILABLE";

  constructor(message = "Requirement persistence is temporarily unavailable.") {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

export class UnknownSourceToolError extends Error {
  readonly statusCode = 400;
  readonly code = "INVALID_SOURCE_TOOL";

  constructor(toolId: string) {
    super(`Unknown or unsupported source tool: ${toolId}`);
    this.name = "UnknownSourceToolError";
  }
}

export interface SubmitRequirementOptions {
  idempotencyKey?: string;
  userId?: string | null;
  nowMs?: number;
}

/**
 * Orchestrates tool validation, normalization, SHA-256 deduplication hashing,
 * and transactional persistence for a public requirement submission.
 */
export async function submitRequirement(
  input: RequirementSubmissionInput,
  options: SubmitRequirementOptions = {}
): Promise<CreateRequirementResult> {
  const tool = getToolById(input.sourceToolId);
  if (!tool) {
    throw new UnknownSourceToolError(input.sourceToolId);
  }

  const normalized = normalizeRequirementSubmission(input, {
    userId: options.userId ?? null,
  });
  const submissionHash = computeSubmissionHash(normalized);

  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const idempotencyKey = options.idempotencyKey ?? input.idempotencyKey;

  return createRequirementSubmission(db, {
    normalized,
    submissionHash,
    idempotencyKey,
    userId: options.userId ?? null,
    nowMs: options.nowMs,
  });
}

/**
 * Internal review service wrapper: list requirements with bounded pagination.
 */
export async function listRequirementsForInternalReview(
  options: ListRequirementsForReviewOptions = {}
) {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError();
  }
  return listRequirementsForReview(db, options);
}

/**
 * Internal review service wrapper: get single requirement detail for review.
 */
export async function getRequirementForInternalReview(requirementId: string) {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError();
  }
  return getRequirementByIdForReview(db, requirementId);
}

/**
 * Internal review service wrapper: transition requirement status with audit log.
 */
export async function transitionRequirementStatus(params: RecordStatusTransitionParams) {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError();
  }
  return recordRequirementStatusTransition(db, params);
}
