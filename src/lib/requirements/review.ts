import {
  requireOperatorContext,
  type OperatorContext,
  type OperatorRole,
} from "@/lib/internal/authorization";
import {
  ALLOWED_STATUS_TRANSITIONS,
  InvalidStatusTransitionError,
  isAllowedStatusTransition,
  type ListRequirementsForReviewOptions,
} from "@/lib/requirements/repository";
import {
  getRequirementForInternalReview,
  listRequirementsForInternalReview,
  transitionRequirementStatus,
} from "@/lib/requirements/service";
import { REQUIREMENT_STATUSES, type RequirementStatus } from "@/types/requirements";

export class ReviewNotesRequiredError extends Error {
  readonly statusCode = 400;
  readonly code = "REVIEW_NOTES_REQUIRED";

  constructor(targetStatus: RequirementStatus) {
    super(`Review notes or supporting reason are required when transitioning to ${targetStatus}.`);
    this.name = "ReviewNotesRequiredError";
  }
}

export interface ReviewTransitionRule {
  targetStatus: RequirementStatus;
  permittedFrom: readonly RequirementStatus[];
  requiredRoles: readonly OperatorRole[];
  requiresNotes: boolean;
  evidenceRequirement: string;
}

function getPermittedPreviousStatuses(targetStatus: RequirementStatus): RequirementStatus[] {
  return REQUIREMENT_STATUSES.filter((fromStatus) =>
    ALLOWED_STATUS_TRANSITIONS[fromStatus].includes(targetStatus)
  );
}

/**
 * Documents permitted previous statuses, required operator roles, and
 * supporting evidence/notes requirements for every requirement status transition.
 */
export const REVIEW_TRANSITION_RULES: Record<RequirementStatus, ReviewTransitionRule> = {
  PENDING_VERIFICATION: {
    targetStatus: "PENDING_VERIFICATION",
    permittedFrom: getPermittedPreviousStatuses("PENDING_VERIFICATION"),
    requiredRoles: ["REVIEWER", "ADMIN", "SYSTEM_CLI"],
    requiresNotes: false,
    evidenceRequirement:
      "Returned from NEEDS_INFORMATION after additional submitter details are received.",
  },
  NEEDS_INFORMATION: {
    targetStatus: "NEEDS_INFORMATION",
    permittedFrom: getPermittedPreviousStatuses("NEEDS_INFORMATION"),
    requiredRoles: ["REVIEWER", "ADMIN", "SYSTEM_CLI"],
    requiresNotes: true,
    evidenceRequirement:
      "Document which specific commercial or contact fields are missing or unclear.",
  },
  VERIFIED: {
    targetStatus: "VERIFIED",
    permittedFrom: getPermittedPreviousStatuses("VERIFIED"),
    requiredRoles: ["REVIEWER", "ADMIN"],
    requiresNotes: false,
    evidenceRequirement:
      "Confirm contact identity, business legitimacy, and coherent commercial need.",
  },
  DUPLICATE: {
    targetStatus: "DUPLICATE",
    permittedFrom: getPermittedPreviousStatuses("DUPLICATE"),
    requiredRoles: ["REVIEWER", "ADMIN"],
    requiresNotes: true,
    evidenceRequirement: "Reference the existing requirement code that this submission duplicates.",
  },
  REJECTED: {
    targetStatus: "REJECTED",
    permittedFrom: getPermittedPreviousStatuses("REJECTED"),
    requiredRoles: ["REVIEWER", "ADMIN"],
    requiresNotes: true,
    evidenceRequirement:
      "Record clear rejection reason (e.g., spam, invalid domain, out-of-scope).",
  },
  QUALIFIED: {
    targetStatus: "QUALIFIED",
    permittedFrom: getPermittedPreviousStatuses("QUALIFIED"),
    requiredRoles: ["REVIEWER", "ADMIN"],
    requiresNotes: false,
    evidenceRequirement:
      "Commercial qualification criteria reviewed against budget, timeline, and scope.",
  },
  MATCHING_APPROVED: {
    targetStatus: "MATCHING_APPROVED",
    permittedFrom: getPermittedPreviousStatuses("MATCHING_APPROVED"),
    requiredRoles: ["ADMIN"],
    requiresNotes: true,
    evidenceRequirement:
      "Verify active REQUIREMENT_CONTACT and THIRD_PARTY_INTRO consent before matching.",
  },
  INTRODUCTION_MADE: {
    targetStatus: "INTRODUCTION_MADE",
    permittedFrom: getPermittedPreviousStatuses("INTRODUCTION_MADE"),
    requiredRoles: ["REVIEWER", "ADMIN"],
    requiresNotes: true,
    evidenceRequirement: "Record date and channel of authorized commercial introduction.",
  },
  CONVERTED: {
    targetStatus: "CONVERTED",
    permittedFrom: getPermittedPreviousStatuses("CONVERTED"),
    requiredRoles: ["ADMIN"],
    requiresNotes: true,
    evidenceRequirement: "Record confirmed commercial conversion outcome.",
  },
  WITHDRAWN: {
    targetStatus: "WITHDRAWN",
    permittedFrom: getPermittedPreviousStatuses("WITHDRAWN"),
    requiredRoles: ["REVIEWER", "ADMIN", "SYSTEM_CLI"],
    requiresNotes: true,
    evidenceRequirement: "Record submitter withdrawal request reference or timestamp.",
  },
  CLOSED: {
    targetStatus: "CLOSED",
    permittedFrom: getPermittedPreviousStatuses("CLOSED"),
    requiredRoles: ["REVIEWER", "ADMIN", "SYSTEM_CLI"],
    requiresNotes: true,
    evidenceRequirement: "Record closure summary or final disposition.",
  },
};

export interface RequirementListFilterInput {
  status?: RequirementStatus;
  sourceToolId?: string;
  category?: string;
  limit?: number;
  offset?: number;
}

export interface NormalizedRequirementListFilters extends ListRequirementsForReviewOptions {
  sourceToolId?: string;
  category?: string;
  limit: number;
  offset: number;
}

const MAX_LIST_LIMIT = 100;
const DEFAULT_LIST_LIMIT = 25;

/**
 * Pure filter normalization helper ensuring bounded pagination (1..100) and
 * sanitized optional filter fields.
 */
export function buildRequirementListFilters(
  input: RequirementListFilterInput = {}
): NormalizedRequirementListFilters {
  const rawLimit =
    typeof input.limit === "number" && Number.isFinite(input.limit)
      ? Math.trunc(input.limit)
      : DEFAULT_LIST_LIMIT;
  const rawOffset =
    typeof input.offset === "number" && Number.isFinite(input.offset)
      ? Math.trunc(input.offset)
      : 0;

  const limit = Math.min(Math.max(1, rawLimit), MAX_LIST_LIMIT);
  const offset = Math.max(0, rawOffset);

  const sourceToolId = input.sourceToolId?.trim() || undefined;
  const category = input.category?.trim() || undefined;

  return {
    status: input.status,
    sourceToolId,
    category,
    limit,
    offset,
  };
}

/**
 * Pure validation of a requirement review transition against operator role,
 * state machine rules, and required notes.
 */
export function validateReviewTransition(params: {
  fromStatus: RequirementStatus;
  toStatus: RequirementStatus;
  operator: OperatorContext;
  notes?: string;
}): ReviewTransitionRule {
  const rule = REVIEW_TRANSITION_RULES[params.toStatus];
  requireOperatorContext(params.operator, rule.requiredRoles);

  if (!isAllowedStatusTransition(params.fromStatus, params.toStatus)) {
    throw new InvalidStatusTransitionError(params.fromStatus, params.toStatus);
  }

  if (rule.requiresNotes && (!params.notes || params.notes.trim().length === 0)) {
    throw new ReviewNotesRequiredError(params.toStatus);
  }

  return rule;
}

export interface ExecuteAuthorizedReviewParams {
  requirementId: string;
  newStatus: RequirementStatus;
  notes?: string;
}

/**
 * Executes an authorized requirement status transition, enforcing operator
 * context, role authorization, required notes, and audit-trail persistence.
 */
export async function executeAuthorizedRequirementReview(
  operator: OperatorContext | null | undefined,
  params: ExecuteAuthorizedReviewParams
) {
  const rule = REVIEW_TRANSITION_RULES[params.newStatus];
  const verifiedOperator = requireOperatorContext(operator, rule.requiredRoles);

  if (rule.requiresNotes && (!params.notes || params.notes.trim().length === 0)) {
    throw new ReviewNotesRequiredError(params.newStatus);
  }

  return transitionRequirementStatus({
    requirementId: params.requirementId,
    reviewerRef: verifiedOperator.operatorId,
    newStatus: params.newStatus,
    notes: params.notes?.trim() || undefined,
  });
}

/**
 * Authorized internal listing of requirements with bounded pagination.
 */
export async function listAuthorizedRequirementsForReview(
  operator: OperatorContext | null | undefined,
  filters: RequirementListFilterInput = {}
) {
  requireOperatorContext(operator);
  const normalized = buildRequirementListFilters(filters);
  return listRequirementsForInternalReview({
    status: normalized.status,
    limit: normalized.limit,
    offset: normalized.offset,
  });
}

/**
 * Authorized internal detail retrieval for a single requirement.
 */
export async function getAuthorizedRequirementForReview(
  operator: OperatorContext | null | undefined,
  requirementId: string
) {
  requireOperatorContext(operator);
  return getRequirementForInternalReview(requirementId);
}
