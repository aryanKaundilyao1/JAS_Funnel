import { desc, eq, sql } from "drizzle-orm";
import type { DatabaseClient } from "@/lib/database/client";
import {
  businessRequirements,
  consentRecords,
  toolkitUserActivities,
  toolkitUserProfiles,
  toolkitUsers,
} from "@/lib/database/schema";
import { SENSITIVE_LOG_KEYS } from "@/lib/security";
import type { ProfileOnboardingInput, ProfileUpdateInput } from "@/lib/validation/profile";
import {
  TOOLKIT_ACTIVITY_TYPES,
  type AccountStatus,
  type AuthProvider,
  type StaffRole,
  type ToolkitActivityType,
  type ToolkitUser,
  type ToolkitUserProfile,
} from "@/types/auth";

export class UserNotFoundError extends Error {
  readonly statusCode = 404;
  readonly code = "USER_NOT_FOUND";

  constructor(message = "Toolkit user account not found.") {
    super(message);
    this.name = "UserNotFoundError";
  }
}

export class ProfileNotFoundError extends Error {
  readonly statusCode = 404;
  readonly code = "PROFILE_NOT_FOUND";

  constructor(message = "User profile has not been completed yet.") {
    super(message);
    this.name = "ProfileNotFoundError";
  }
}

export class AccountStatusForbiddenError extends Error {
  readonly statusCode = 403;
  readonly code = "ACCOUNT_STATUS_FORBIDDEN";

  constructor(message = "This operation is not permitted for the current account status.") {
    super(message);
    this.name = "AccountStatusForbiddenError";
  }
}

export class InvalidActivityTypeError extends Error {
  readonly statusCode = 400;
  readonly code = "INVALID_ACTIVITY_TYPE";

  constructor(activityType: string) {
    super(`Unsupported toolkit activity type: ${activityType}`);
    this.name = "InvalidActivityTypeError";
  }
}

const VALID_ACTIVITY_TYPES: ReadonlySet<string> = new Set(TOOLKIT_ACTIVITY_TYPES);

const EXTRA_FORBIDDEN_METADATA_KEYS = new Set([
  "full_name",
  "company_name",
  "companyname",
  "fullname",
  "phonenumber",
  "phone_number",
  "mobile",
  "address",
  "ip",
  "ipaddress",
  "ip_address",
  "useragent",
  "user_agent",
  "sessionid",
  "session_id",
  "monthlyrevenue",
  "monthly_revenue",
  "annualrevenue",
  "annual_revenue",
  "revenuegap",
  "revenue_gap",
  "conversionrate",
  "conversion_rate",
  "winrate",
  "win_rate",
  "qualificationrate",
  "qualification_rate",
  "attendancerate",
  "attendance_rate",
]);

function isForbiddenMetadataKey(key: string): boolean {
  if (SENSITIVE_LOG_KEYS.has(key)) {
    return true;
  }
  const lower = key.toLowerCase();
  if (SENSITIVE_LOG_KEYS.has(lower) || EXTRA_FORBIDDEN_METADATA_KEYS.has(lower)) {
    return true;
  }
  return false;
}

/**
 * Recursively strips any forbidden PII, secret, or raw calculator financial keys
 * from activity metadata before persistence.
 */
export function sanitizeActivityMetadata(
  metadata: Record<string, unknown> | null | undefined,
  depth = 0
): Record<string, unknown> {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata) || depth > 5) {
    return {};
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (isForbiddenMetadataKey(key)) {
      continue;
    }
    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      sanitized[key] = value;
    } else if (Array.isArray(value)) {
      sanitized[key] = value
        .slice(0, 20)
        .filter(
          (item) =>
            item === null ||
            typeof item === "string" ||
            typeof item === "number" ||
            typeof item === "boolean"
        );
    } else if (typeof value === "object") {
      sanitized[key] = sanitizeActivityMetadata(value as Record<string, unknown>, depth + 1);
    }
  }
  return sanitized;
}

function toToolkitUser(row: typeof toolkitUsers.$inferSelect): ToolkitUser {
  return {
    id: row.id,
    authProvider: row.authProvider as AuthProvider,
    providerUserId: row.providerUserId,
    email: row.email,
    emailVerified: row.emailVerified,
    accountStatus: row.accountStatus as AccountStatus,
    profileCompleted: row.profileCompleted,
    staffRole: row.staffRole as StaffRole,
    lastAuthenticatedAt: row.lastAuthenticatedAt ? row.lastAuthenticatedAt.toISOString() : null,
    lastActiveAt: row.lastActiveAt ? row.lastActiveAt.toISOString() : null,
    deletionRequestedAt: row.deletionRequestedAt ? row.deletionRequestedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toToolkitUserProfile(row: typeof toolkitUserProfiles.$inferSelect): ToolkitUserProfile {
  return {
    userId: row.userId,
    fullName: row.fullName,
    companyName: row.companyName,
    designation: row.designation,
    phone: row.phone,
    country: row.country,
    industry: row.industry,
    termsAcceptedVersion: row.termsAcceptedVersion,
    termsAcceptedAt: row.termsAcceptedAt.toISOString(),
    privacyAcknowledgedVersion: row.privacyAcknowledgedVersion,
    privacyAcknowledgedAt: row.privacyAcknowledgedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function normalizeOptionalField(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed.length > 0 ? trimmed : null;
}

export interface UpsertProviderUserParams {
  authProvider: AuthProvider;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  now?: Date;
}

/**
 * Idempotently provisions or updates a toolkit_users row from a verified auth provider.
 */
export async function upsertToolkitUserFromProvider(
  db: DatabaseClient,
  params: UpsertProviderUserParams
): Promise<ToolkitUser> {
  const now = params.now ?? new Date();
  const normalizedEmail = params.email.trim().toLowerCase();

  const rows = await db
    .insert(toolkitUsers)
    .values({
      authProvider: params.authProvider,
      providerUserId: params.providerUserId.trim(),
      email: normalizedEmail,
      emailVerified: params.emailVerified,
      accountStatus: "PROFILE_INCOMPLETE",
      profileCompleted: false,
      staffRole: "NONE",
      lastAuthenticatedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [toolkitUsers.authProvider, toolkitUsers.providerUserId],
      set: {
        email: normalizedEmail,
        emailVerified: params.emailVerified,
        lastAuthenticatedAt: now,
        updatedAt: now,
      },
    })
    .returning();

  const row = rows[0];
  if (!row) {
    throw new Error("Failed to upsert toolkit user.");
  }
  return toToolkitUser(row);
}

/**
 * Loads a toolkit user and their optional profile by userId.
 */
export async function getToolkitUserWithProfile(
  db: DatabaseClient,
  userId: string
): Promise<{ user: ToolkitUser; profile: ToolkitUserProfile | null } | null> {
  const [userRows, profileRows] = await Promise.all([
    db.select().from(toolkitUsers).where(eq(toolkitUsers.id, userId)).limit(1),
    db.select().from(toolkitUserProfiles).where(eq(toolkitUserProfiles.userId, userId)).limit(1),
  ]);

  const userRow = userRows[0];
  if (!userRow) {
    return null;
  }

  return {
    user: toToolkitUser(userRow),
    profile: profileRows[0] ? toToolkitUserProfile(profileRows[0]) : null,
  };
}

/**
 * Transactionally completes visitor onboarding:
 * 1. Upserts `toolkit_user_profiles`
 * 2. Marks `toolkit_users.profileCompleted = true` and `accountStatus = "ACTIVE"`
 * 3. Records `ACCOUNT_OPERATION`, `TERMS_ACCEPTANCE`, and `PRIVACY_ACKNOWLEDGMENT` in `consent_records`
 * 4. Logs `PROFILE_COMPLETED` activity
 * Never creates a fake `business_contacts` or `business_requirements` row.
 */
export async function completeUserOnboarding(
  db: DatabaseClient,
  userId: string,
  input: ProfileOnboardingInput,
  now: Date = new Date()
): Promise<{ user: ToolkitUser; profile: ToolkitUserProfile }> {
  return db.transaction(async (tx) => {
    const existingUsers = await tx
      .select()
      .from(toolkitUsers)
      .where(eq(toolkitUsers.id, userId))
      .limit(1);

    const existingUser = existingUsers[0];
    if (!existingUser) {
      throw new UserNotFoundError();
    }

    if (
      existingUser.accountStatus === "RESTRICTED" ||
      existingUser.accountStatus === "DELETED" ||
      existingUser.accountStatus === "DELETION_REQUESTED"
    ) {
      throw new AccountStatusForbiddenError(
        `Cannot complete onboarding when account status is ${existingUser.accountStatus}.`
      );
    }

    const fullName = input.fullName.trim().replace(/\s+/g, " ");
    const companyName = input.companyName.trim().replace(/\s+/g, " ");
    const designation = input.designation.trim().replace(/\s+/g, " ");
    const phone = normalizeOptionalField(input.phone);
    const country = normalizeOptionalField(input.country);
    const industry = normalizeOptionalField(input.industry);

    const profileRows = await tx
      .insert(toolkitUserProfiles)
      .values({
        userId,
        fullName,
        companyName,
        designation,
        phone,
        country,
        industry,
        termsAcceptedVersion: input.policyVersion,
        termsAcceptedAt: now,
        privacyAcknowledgedVersion: input.policyVersion,
        privacyAcknowledgedAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: toolkitUserProfiles.userId,
        set: {
          fullName,
          companyName,
          designation,
          phone,
          country,
          industry,
          termsAcceptedVersion: input.policyVersion,
          termsAcceptedAt: now,
          privacyAcknowledgedVersion: input.policyVersion,
          privacyAcknowledgedAt: now,
          updatedAt: now,
        },
      })
      .returning();

    const updatedUsers = await tx
      .update(toolkitUsers)
      .set({
        profileCompleted: true,
        accountStatus: "ACTIVE",
        lastActiveAt: now,
        updatedAt: now,
      })
      .where(eq(toolkitUsers.id, userId))
      .returning();

    await tx.insert(consentRecords).values([
      {
        contactId: null,
        userId,
        requirementId: null,
        purpose: "ACCOUNT_OPERATION",
        granted: true,
        noticeVersion: input.policyVersion,
        sourceToolId: "JAS-TOOL-001",
        grantedAt: now,
        withdrawnAt: null,
      },
      {
        contactId: null,
        userId,
        requirementId: null,
        purpose: "TERMS_ACCEPTANCE",
        granted: true,
        noticeVersion: input.policyVersion,
        sourceToolId: "JAS-TOOL-001",
        grantedAt: now,
        withdrawnAt: null,
      },
      {
        contactId: null,
        userId,
        requirementId: null,
        purpose: "PRIVACY_ACKNOWLEDGMENT",
        granted: true,
        noticeVersion: input.policyVersion,
        sourceToolId: "JAS-TOOL-001",
        grantedAt: now,
        withdrawnAt: null,
      },
    ]);

    await tx.insert(toolkitUserActivities).values({
      userId,
      toolId: "JAS-TOOL-001",
      activityType: "PROFILE_COMPLETED",
      metadata: { policyVersion: input.policyVersion },
      createdAt: now,
    });

    const updatedUser = updatedUsers[0];
    const savedProfile = profileRows[0];
    if (!updatedUser || !savedProfile) {
      throw new Error("Failed to complete user onboarding.");
    }

    return {
      user: toToolkitUser(updatedUser),
      profile: toToolkitUserProfile(savedProfile),
    };
  });
}

/**
 * Updates `toolkit_user_profiles` for `userId` only and logs `PROFILE_UPDATED`.
 */
export async function updateUserProfile(
  db: DatabaseClient,
  userId: string,
  input: ProfileUpdateInput,
  now: Date = new Date()
): Promise<ToolkitUserProfile> {
  return db.transaction(async (tx) => {
    const existingUsers = await tx
      .select({ accountStatus: toolkitUsers.accountStatus })
      .from(toolkitUsers)
      .where(eq(toolkitUsers.id, userId))
      .limit(1);

    const existingUser = existingUsers[0];
    if (!existingUser) {
      throw new UserNotFoundError();
    }
    if (existingUser.accountStatus !== "ACTIVE") {
      throw new AccountStatusForbiddenError(
        `Profile updates require an ACTIVE account (current status: ${existingUser.accountStatus}).`
      );
    }

    const existingProfiles = await tx
      .select()
      .from(toolkitUserProfiles)
      .where(eq(toolkitUserProfiles.userId, userId))
      .limit(1);

    if (!existingProfiles[0]) {
      throw new ProfileNotFoundError();
    }

    const updates: Partial<typeof toolkitUserProfiles.$inferInsert> = {
      updatedAt: now,
    };
    const updatedFields: string[] = [];

    if (input.fullName !== undefined) {
      updates.fullName = input.fullName.trim().replace(/\s+/g, " ");
      updatedFields.push("fullName");
    }
    if (input.companyName !== undefined) {
      updates.companyName = input.companyName.trim().replace(/\s+/g, " ");
      updatedFields.push("companyName");
    }
    if (input.designation !== undefined) {
      updates.designation = input.designation.trim().replace(/\s+/g, " ");
      updatedFields.push("designation");
    }
    if (input.phone !== undefined) {
      updates.phone = normalizeOptionalField(input.phone);
      updatedFields.push("phone");
    }
    if (input.country !== undefined) {
      updates.country = normalizeOptionalField(input.country);
      updatedFields.push("country");
    }
    if (input.industry !== undefined) {
      updates.industry = normalizeOptionalField(input.industry);
      updatedFields.push("industry");
    }

    const updatedRows = await tx
      .update(toolkitUserProfiles)
      .set(updates)
      .where(eq(toolkitUserProfiles.userId, userId))
      .returning();

    await tx
      .update(toolkitUsers)
      .set({ lastActiveAt: now, updatedAt: now })
      .where(eq(toolkitUsers.id, userId));

    await tx.insert(toolkitUserActivities).values({
      userId,
      toolId: "JAS-TOOL-001",
      activityType: "PROFILE_UPDATED",
      metadata: { updatedFields },
      createdAt: now,
    });

    const updated = updatedRows[0];
    if (!updated) {
      throw new ProfileNotFoundError();
    }
    return toToolkitUserProfile(updated);
  });
}

/**
 * Marks a user's account as `DELETION_REQUESTED` with a timestamp.
 */
export async function requestAccountDeletion(
  db: DatabaseClient,
  userId: string,
  now: Date = new Date()
): Promise<ToolkitUser> {
  const rows = await db
    .update(toolkitUsers)
    .set({
      accountStatus: "DELETION_REQUESTED",
      deletionRequestedAt: now,
      updatedAt: now,
    })
    .where(eq(toolkitUsers.id, userId))
    .returning();

  const row = rows[0];
  if (!row) {
    throw new UserNotFoundError();
  }
  return toToolkitUser(row);
}

/**
 * Records a validated toolkit activity for `userId`, stripping any forbidden PII
 * or raw calculator financial keys from `metadata`.
 */
export async function recordUserActivity(
  db: DatabaseClient,
  params: {
    userId: string;
    toolId: string;
    activityType: ToolkitActivityType | string;
    metadata?: Record<string, unknown>;
    now?: Date;
  }
): Promise<{ id: string; activityType: ToolkitActivityType; createdAt: string }> {
  if (!VALID_ACTIVITY_TYPES.has(params.activityType)) {
    throw new InvalidActivityTypeError(params.activityType);
  }

  const now = params.now ?? new Date();
  const sanitizedMetadata = sanitizeActivityMetadata(params.metadata);

  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(toolkitUserActivities)
      .values({
        userId: params.userId,
        toolId: params.toolId,
        activityType: params.activityType,
        metadata: sanitizedMetadata,
        createdAt: now,
      })
      .returning({
        id: toolkitUserActivities.id,
        activityType: toolkitUserActivities.activityType,
        createdAt: toolkitUserActivities.createdAt,
      });

    await tx
      .update(toolkitUsers)
      .set({ lastActiveAt: now, updatedAt: now })
      .where(eq(toolkitUsers.id, params.userId));

    const row = inserted[0];
    if (!row) {
      throw new Error("Failed to record toolkit user activity.");
    }
    return {
      id: row.id,
      activityType: row.activityType as ToolkitActivityType,
      createdAt: row.createdAt.toISOString(),
    };
  });
}

export interface UserOwnDataExport {
  user: ToolkitUser;
  profile: ToolkitUserProfile | null;
  consentRecords: Array<{
    id: string;
    purpose: string;
    granted: boolean;
    noticeVersion: string;
    sourceToolId: string | null;
    grantedAt: string;
    withdrawnAt: string | null;
  }>;
  activitySummary: {
    totalActivities: number;
    countsByType: Record<string, number>;
    recentActivities: Array<{
      id: string;
      toolId: string;
      activityType: string;
      metadata: Record<string, unknown>;
      createdAt: string;
    }>;
  };
  requirements: Array<{
    referenceCode: string;
    sourceToolId: string;
    category: string;
    status: string;
    createdAt: string;
  }>;
}

/**
 * Exports strictly the authenticated user's own profile, consent records,
 * activity summary, and own submitted requirements.
 */
export async function exportUserOwnData(
  db: DatabaseClient,
  userId: string
): Promise<UserOwnDataExport> {
  const account = await getToolkitUserWithProfile(db, userId);
  if (!account) {
    throw new UserNotFoundError();
  }

  const [consents, activityCounts, recentActivities, ownRequirements] = await Promise.all([
    db
      .select({
        id: consentRecords.id,
        purpose: consentRecords.purpose,
        granted: consentRecords.granted,
        noticeVersion: consentRecords.noticeVersion,
        sourceToolId: consentRecords.sourceToolId,
        grantedAt: consentRecords.grantedAt,
        withdrawnAt: consentRecords.withdrawnAt,
      })
      .from(consentRecords)
      .where(eq(consentRecords.userId, userId))
      .orderBy(desc(consentRecords.grantedAt)),
    db
      .select({
        activityType: toolkitUserActivities.activityType,
        count: sql<number>`count(*)::int`,
      })
      .from(toolkitUserActivities)
      .where(eq(toolkitUserActivities.userId, userId))
      .groupBy(toolkitUserActivities.activityType),
    db
      .select({
        id: toolkitUserActivities.id,
        toolId: toolkitUserActivities.toolId,
        activityType: toolkitUserActivities.activityType,
        metadata: toolkitUserActivities.metadata,
        createdAt: toolkitUserActivities.createdAt,
      })
      .from(toolkitUserActivities)
      .where(eq(toolkitUserActivities.userId, userId))
      .orderBy(desc(toolkitUserActivities.createdAt))
      .limit(50),
    db
      .select({
        referenceCode: businessRequirements.referenceCode,
        sourceToolId: businessRequirements.sourceToolId,
        category: businessRequirements.category,
        status: businessRequirements.status,
        createdAt: businessRequirements.createdAt,
      })
      .from(businessRequirements)
      .where(eq(businessRequirements.userId, userId))
      .orderBy(desc(businessRequirements.createdAt)),
  ]);

  const countsByType: Record<string, number> = {};
  let totalActivities = 0;
  for (const row of activityCounts) {
    countsByType[row.activityType] = row.count;
    totalActivities += row.count;
  }

  return {
    user: account.user,
    profile: account.profile,
    consentRecords: consents.map((c) => ({
      ...c,
      grantedAt: c.grantedAt.toISOString(),
      withdrawnAt: c.withdrawnAt ? c.withdrawnAt.toISOString() : null,
    })),
    activitySummary: {
      totalActivities,
      countsByType,
      recentActivities: recentActivities.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      })),
    },
    requirements: ownRequirements.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}
