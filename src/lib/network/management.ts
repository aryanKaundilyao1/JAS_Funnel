import { and, desc, eq } from "drizzle-orm";
import { getDb, type DatabaseClient } from "@/lib/database/client";
import { networkInterests } from "@/lib/database/schema";
import { requireOperatorContext, type OperatorContext } from "@/lib/internal/authorization";
import { DatabaseUnavailableError } from "@/lib/network/repository";
import type { NetworkInterestStatus, NetworkInterestType } from "@/types/network";

export class NetworkInterestNotFoundError extends Error {
  readonly statusCode = 404;
  readonly code = "NETWORK_INTEREST_NOT_FOUND";

  constructor(message = "Network interest record not found.") {
    super(message);
    this.name = "NetworkInterestNotFoundError";
  }
}

export class InvalidNetworkStatusTransitionError extends Error {
  readonly statusCode = 409;
  readonly code = "INVALID_NETWORK_STATUS_TRANSITION";

  constructor(fromStatus: NetworkInterestStatus, toStatus: NetworkInterestStatus) {
    super(`Network interest transition from ${fromStatus} to ${toStatus} is not permitted.`);
    this.name = "InvalidNetworkStatusTransitionError";
  }
}

export const ALLOWED_NETWORK_STATUS_TRANSITIONS: Record<
  NetworkInterestStatus,
  readonly NetworkInterestStatus[]
> = {
  REGISTERED: ["REVIEWED", "APPROVED", "ARCHIVED"],
  REVIEWED: ["APPROVED", "ARCHIVED"],
  APPROVED: ["ARCHIVED"],
  ARCHIVED: [],
};

export function isAllowedNetworkStatusTransition(
  fromStatus: NetworkInterestStatus,
  toStatus: NetworkInterestStatus
): boolean {
  return ALLOWED_NETWORK_STATUS_TRANSITIONS[fromStatus].includes(toStatus);
}

export interface ListNetworkInterestsOptions {
  interestType?: NetworkInterestType;
  status?: NetworkInterestStatus;
  limit?: number;
  offset?: number;
}

const MAX_NETWORK_PAGE_SIZE = 100;
const DEFAULT_NETWORK_PAGE_SIZE = 25;

/**
 * Authorized internal listing of network interests with bounded pagination (1..100).
 */
export async function listNetworkInterestsForInternalReview(
  operator: OperatorContext | null | undefined,
  options: ListNetworkInterestsOptions = {},
  dbClient?: DatabaseClient | null
) {
  requireOperatorContext(operator);

  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const boundedLimit = Math.min(
    Math.max(1, options.limit ?? DEFAULT_NETWORK_PAGE_SIZE),
    MAX_NETWORK_PAGE_SIZE
  );
  const boundedOffset = Math.max(0, options.offset ?? 0);

  const conditions = [];
  if (options.interestType) {
    conditions.push(eq(networkInterests.interestType, options.interestType));
  }
  if (options.status) {
    conditions.push(eq(networkInterests.status, options.status));
  }

  const baseQuery = db
    .select({
      id: networkInterests.id,
      referenceCode: networkInterests.referenceCode,
      contactId: networkInterests.contactId,
      interestType: networkInterests.interestType,
      expertiseIndustries: networkInterests.expertiseIndustries,
      geographicCoverage: networkInterests.geographicCoverage,
      opportunityCategories: networkInterests.opportunityCategories,
      status: networkInterests.status,
      createdAt: networkInterests.createdAt,
    })
    .from(networkInterests);

  if (conditions.length > 0) {
    return baseQuery
      .where(and(...conditions))
      .orderBy(desc(networkInterests.createdAt))
      .limit(boundedLimit)
      .offset(boundedOffset);
  }

  return baseQuery
    .orderBy(desc(networkInterests.createdAt))
    .limit(boundedLimit)
    .offset(boundedOffset);
}

export interface TransitionNetworkInterestParams {
  networkInterestId: string;
  newStatus: NetworkInterestStatus;
}

/**
 * Authorized internal status transition for a COMMUNITY, CONTRIBUTOR, or
 * SERVICE_PROVIDER network interest registration.
 */
export async function transitionNetworkInterestStatus(
  operator: OperatorContext | null | undefined,
  params: TransitionNetworkInterestParams,
  dbClient?: DatabaseClient | null
) {
  const verifiedOperator = requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"]);

  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  return db.transaction(async (tx) => {
    const existingRows = await tx
      .select({
        id: networkInterests.id,
        referenceCode: networkInterests.referenceCode,
        interestType: networkInterests.interestType,
        status: networkInterests.status,
      })
      .from(networkInterests)
      .where(eq(networkInterests.id, params.networkInterestId))
      .limit(1);

    const existing = existingRows[0];
    if (!existing) {
      throw new NetworkInterestNotFoundError();
    }

    const fromStatus = existing.status as NetworkInterestStatus;
    if (!isAllowedNetworkStatusTransition(fromStatus, params.newStatus)) {
      throw new InvalidNetworkStatusTransitionError(fromStatus, params.newStatus);
    }

    const updatedRows = await tx
      .update(networkInterests)
      .set({ status: params.newStatus })
      .where(eq(networkInterests.id, params.networkInterestId))
      .returning({
        id: networkInterests.id,
        referenceCode: networkInterests.referenceCode,
        interestType: networkInterests.interestType,
        status: networkInterests.status,
      });

    return {
      networkInterest: updatedRows[0],
      previousStatus: fromStatus,
      reviewedBy: verifiedOperator.operatorId,
    };
  });
}
