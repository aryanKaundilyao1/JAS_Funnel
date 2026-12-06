import { and, desc, eq, gte, ilike, sql, type SQL } from "drizzle-orm";
import { getDb, type DatabaseClient } from "@/lib/database/client";
import {
  businessRequirements,
  consentRecords,
  toolkitUserActivities,
  toolkitUserProfiles,
  toolkitUsers,
} from "@/lib/database/schema";
import { requireOperatorContext, type OperatorContext } from "@/lib/internal/authorization";
import { DatabaseUnavailableError } from "@/lib/requirements/service";
import { UserNotFoundError } from "@/lib/users/repository";
import { ACCOUNT_STATUSES, type AccountStatus } from "@/types/auth";

function resolveDb(db?: DatabaseClient): DatabaseClient {
  const client = db ?? getDb();
  if (!client) {
    throw new DatabaseUnavailableError("Database is unavailable for internal user management.");
  }
  return client;
}

export interface UserStatsResult {
  totalUsers: number;
  profileCompletedCount: number;
  byAccountStatus: Record<string, number>;
  totalActivities: number;
  activitiesByType: Record<string, number>;
  linkedRequirementsCount: number;
}

/**
 * Returns aggregate toolkit user and activity statistics for authorized internal operators.
 */
export async function getUserStats(
  operator: OperatorContext,
  db?: DatabaseClient
): Promise<UserStatsResult> {
  requireOperatorContext(operator);
  const client = resolveDb(db);

  const [statusRows, completedRows, activityRows, reqCountRows] = await Promise.all([
    client
      .select({
        accountStatus: toolkitUsers.accountStatus,
        count: sql<number>`count(*)::int`,
      })
      .from(toolkitUsers)
      .groupBy(toolkitUsers.accountStatus),
    client
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(toolkitUsers)
      .where(eq(toolkitUsers.profileCompleted, true)),
    client
      .select({
        activityType: toolkitUserActivities.activityType,
        count: sql<number>`count(*)::int`,
      })
      .from(toolkitUserActivities)
      .groupBy(toolkitUserActivities.activityType),
    client
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(businessRequirements)
      .where(sql`${businessRequirements.userId} IS NOT NULL`),
  ]);

  const byAccountStatus: Record<string, number> = {};
  let totalUsers = 0;
  for (const row of statusRows) {
    byAccountStatus[row.accountStatus] = row.count;
    totalUsers += row.count;
  }

  const activitiesByType: Record<string, number> = {};
  let totalActivities = 0;
  for (const row of activityRows) {
    activitiesByType[row.activityType] = row.count;
    totalActivities += row.count;
  }

  return {
    totalUsers,
    profileCompletedCount: completedRows[0]?.count ?? 0,
    byAccountStatus,
    totalActivities,
    activitiesByType,
    linkedRequirementsCount: reqCountRows[0]?.count ?? 0,
  };
}

export interface ListToolkitUsersFilters {
  company?: string;
  designation?: string;
  country?: string;
  industry?: string;
  registeredAfter?: Date | string;
  accountStatus?: AccountStatus;
  limit?: number;
  offset?: number;
}

export interface OperatorUserListItem {
  id: string;
  email: string;
  accountStatus: AccountStatus;
  profileCompleted: boolean;
  fullName: string | null;
  companyName: string | null;
  designation: string | null;
  country: string | null;
  industry: string | null;
  lastAuthenticatedAt: string | null;
  lastActiveAt: string | null;
  createdAt: string;
}

const MAX_LIST_LIMIT = 100;
const DEFAULT_LIST_LIMIT = 25;

/**
 * Lists registered toolkit users with optional profile/status/date filters.
 */
export async function listToolkitUsers(
  operator: OperatorContext,
  filters: ListToolkitUsersFilters = {},
  db?: DatabaseClient
): Promise<OperatorUserListItem[]> {
  requireOperatorContext(operator);
  const client = resolveDb(db);

  const boundedLimit = Math.min(Math.max(1, filters.limit ?? DEFAULT_LIST_LIMIT), MAX_LIST_LIMIT);
  const boundedOffset = Math.max(0, filters.offset ?? 0);

  const conditions: SQL[] = [];

  if (filters.accountStatus) {
    conditions.push(eq(toolkitUsers.accountStatus, filters.accountStatus));
  }
  if (filters.registeredAfter) {
    const afterDate =
      filters.registeredAfter instanceof Date
        ? filters.registeredAfter
        : new Date(filters.registeredAfter);
    if (!Number.isNaN(afterDate.getTime())) {
      conditions.push(gte(toolkitUsers.createdAt, afterDate));
    }
  }
  if (filters.company?.trim()) {
    conditions.push(ilike(toolkitUserProfiles.companyName, `%${filters.company.trim()}%`));
  }
  if (filters.designation?.trim()) {
    conditions.push(ilike(toolkitUserProfiles.designation, `%${filters.designation.trim()}%`));
  }
  if (filters.country?.trim()) {
    conditions.push(ilike(toolkitUserProfiles.country, `%${filters.country.trim()}%`));
  }
  if (filters.industry?.trim()) {
    conditions.push(ilike(toolkitUserProfiles.industry, `%${filters.industry.trim()}%`));
  }

  const baseQuery = client
    .select({
      id: toolkitUsers.id,
      email: toolkitUsers.email,
      accountStatus: toolkitUsers.accountStatus,
      profileCompleted: toolkitUsers.profileCompleted,
      fullName: toolkitUserProfiles.fullName,
      companyName: toolkitUserProfiles.companyName,
      designation: toolkitUserProfiles.designation,
      country: toolkitUserProfiles.country,
      industry: toolkitUserProfiles.industry,
      lastAuthenticatedAt: toolkitUsers.lastAuthenticatedAt,
      lastActiveAt: toolkitUsers.lastActiveAt,
      createdAt: toolkitUsers.createdAt,
    })
    .from(toolkitUsers)
    .leftJoin(toolkitUserProfiles, eq(toolkitUsers.id, toolkitUserProfiles.userId));

  const rows =
    conditions.length > 0
      ? await baseQuery
          .where(and(...conditions))
          .orderBy(desc(toolkitUsers.createdAt))
          .limit(boundedLimit)
          .offset(boundedOffset)
      : await baseQuery
          .orderBy(desc(toolkitUsers.createdAt))
          .limit(boundedLimit)
          .offset(boundedOffset);

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    accountStatus: row.accountStatus as AccountStatus,
    profileCompleted: row.profileCompleted,
    fullName: row.fullName ?? null,
    companyName: row.companyName ?? null,
    designation: row.designation ?? null,
    country: row.country ?? null,
    industry: row.industry ?? null,
    lastAuthenticatedAt: row.lastAuthenticatedAt ? row.lastAuthenticatedAt.toISOString() : null,
    lastActiveAt: row.lastActiveAt ? row.lastActiveAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }));
}

export interface OperatorUserDetail {
  user: {
    id: string;
    authProvider: string;
    email: string;
    emailVerified: boolean;
    accountStatus: AccountStatus;
    profileCompleted: boolean;
    staffRole: string;
    lastAuthenticatedAt: string | null;
    lastActiveAt: string | null;
    deletionRequestedAt: string | null;
    createdAt: string;
  };
  profile: {
    fullName: string;
    companyName: string;
    designation: string;
    phone: string | null;
    country: string | null;
    industry: string | null;
    termsAcceptedVersion: string;
    privacyAcknowledgedVersion: string;
  } | null;
  activitySummary: {
    totalActivities: number;
    countsByType: Record<string, number>;
    recentActivities: Array<{
      toolId: string;
      activityType: string;
      createdAt: string;
    }>;
  };
  requirementCount: number;
  contactPermissions: Array<{
    purpose: string;
    granted: boolean;
    noticeVersion: string;
    grantedAt: string;
    withdrawnAt: string | null;
  }>;
}

/**
 * Loads full operator view for a single registered toolkit user.
 */
export async function getUserDetailForOperator(
  operator: OperatorContext,
  userId: string,
  db?: DatabaseClient
): Promise<OperatorUserDetail | null> {
  requireOperatorContext(operator);
  const client = resolveDb(db);

  const userRows = await client
    .select()
    .from(toolkitUsers)
    .where(eq(toolkitUsers.id, userId))
    .limit(1);

  const userRow = userRows[0];
  if (!userRow) {
    return null;
  }

  const [profileRows, activityCounts, recentActivities, reqCountRows, consents] = await Promise.all(
    [
      client
        .select()
        .from(toolkitUserProfiles)
        .where(eq(toolkitUserProfiles.userId, userId))
        .limit(1),
      client
        .select({
          activityType: toolkitUserActivities.activityType,
          count: sql<number>`count(*)::int`,
        })
        .from(toolkitUserActivities)
        .where(eq(toolkitUserActivities.userId, userId))
        .groupBy(toolkitUserActivities.activityType),
      client
        .select({
          toolId: toolkitUserActivities.toolId,
          activityType: toolkitUserActivities.activityType,
          createdAt: toolkitUserActivities.createdAt,
        })
        .from(toolkitUserActivities)
        .where(eq(toolkitUserActivities.userId, userId))
        .orderBy(desc(toolkitUserActivities.createdAt))
        .limit(20),
      client
        .select({
          count: sql<number>`count(*)::int`,
        })
        .from(businessRequirements)
        .where(eq(businessRequirements.userId, userId)),
      client
        .select({
          purpose: consentRecords.purpose,
          granted: consentRecords.granted,
          noticeVersion: consentRecords.noticeVersion,
          grantedAt: consentRecords.grantedAt,
          withdrawnAt: consentRecords.withdrawnAt,
        })
        .from(consentRecords)
        .where(eq(consentRecords.userId, userId))
        .orderBy(desc(consentRecords.grantedAt)),
    ]
  );

  const countsByType: Record<string, number> = {};
  let totalActivities = 0;
  for (const row of activityCounts) {
    countsByType[row.activityType] = row.count;
    totalActivities += row.count;
  }

  const profileRow = profileRows[0] ?? null;

  return {
    user: {
      id: userRow.id,
      authProvider: userRow.authProvider,
      email: userRow.email,
      emailVerified: userRow.emailVerified,
      accountStatus: userRow.accountStatus as AccountStatus,
      profileCompleted: userRow.profileCompleted,
      staffRole: userRow.staffRole,
      lastAuthenticatedAt: userRow.lastAuthenticatedAt
        ? userRow.lastAuthenticatedAt.toISOString()
        : null,
      lastActiveAt: userRow.lastActiveAt ? userRow.lastActiveAt.toISOString() : null,
      deletionRequestedAt: userRow.deletionRequestedAt
        ? userRow.deletionRequestedAt.toISOString()
        : null,
      createdAt: userRow.createdAt.toISOString(),
    },
    profile: profileRow
      ? {
          fullName: profileRow.fullName,
          companyName: profileRow.companyName,
          designation: profileRow.designation,
          phone: profileRow.phone,
          country: profileRow.country,
          industry: profileRow.industry,
          termsAcceptedVersion: profileRow.termsAcceptedVersion,
          privacyAcknowledgedVersion: profileRow.privacyAcknowledgedVersion,
        }
      : null,
    activitySummary: {
      totalActivities,
      countsByType,
      recentActivities: recentActivities.map((a) => ({
        toolId: a.toolId,
        activityType: a.activityType,
        createdAt: a.createdAt.toISOString(),
      })),
    },
    requirementCount: reqCountRows[0]?.count ?? 0,
    contactPermissions: consents.map((c) => ({
      purpose: c.purpose,
      granted: c.granted,
      noticeVersion: c.noticeVersion,
      grantedAt: c.grantedAt.toISOString(),
      withdrawnAt: c.withdrawnAt ? c.withdrawnAt.toISOString() : null,
    })),
  };
}

export interface UpdateAccountStatusParams {
  userId: string;
  newStatus: AccountStatus;
  reason?: string;
}

const VALID_ACCOUNT_STATUS_SET: ReadonlySet<string> = new Set(ACCOUNT_STATUSES);

/**
 * Updates a toolkit user's account status (e.g. RESTRICTED, DELETED, ACTIVE)
 * for operator restriction or deletion processing.
 */
export async function updateUserAccountStatusByOperator(
  operator: OperatorContext,
  params: UpdateAccountStatusParams,
  db?: DatabaseClient
): Promise<{
  userId: string;
  previousStatus: AccountStatus;
  newStatus: AccountStatus;
  operatorId: string;
  reason: string | null;
  updatedAt: string;
}> {
  const verifiedOperator = requireOperatorContext(operator, ["ADMIN", "SYSTEM_CLI"]);
  if (!VALID_ACCOUNT_STATUS_SET.has(params.newStatus)) {
    throw new Error(`Invalid account status: ${params.newStatus}`);
  }

  const client = resolveDb(db);
  const now = new Date();

  const existingRows = await client
    .select({
      id: toolkitUsers.id,
      accountStatus: toolkitUsers.accountStatus,
      deletionRequestedAt: toolkitUsers.deletionRequestedAt,
    })
    .from(toolkitUsers)
    .where(eq(toolkitUsers.id, params.userId))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new UserNotFoundError();
  }

  const updateValues: Partial<typeof toolkitUsers.$inferInsert> = {
    accountStatus: params.newStatus,
    updatedAt: now,
  };

  if (params.newStatus === "DELETION_REQUESTED" && !existing.deletionRequestedAt) {
    updateValues.deletionRequestedAt = now;
  }

  await client.update(toolkitUsers).set(updateValues).where(eq(toolkitUsers.id, params.userId));

  return {
    userId: params.userId,
    previousStatus: existing.accountStatus as AccountStatus,
    newStatus: params.newStatus,
    operatorId: verifiedOperator.operatorId,
    reason: params.reason?.trim() || null,
    updatedAt: now.toISOString(),
  };
}
