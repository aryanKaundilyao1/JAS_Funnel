import { getDb } from "@/lib/database/client";
import { DatabaseUnavailableError, UnknownSourceToolError } from "@/lib/requirements/service";
import { getToolById } from "@/lib/tools/registry";
import {
  completeUserOnboarding,
  exportUserOwnData,
  getToolkitUserWithProfile,
  recordUserActivity,
  requestAccountDeletion,
  updateUserProfile,
  upsertToolkitUserFromProvider,
  type UpsertProviderUserParams,
  type UserOwnDataExport,
} from "@/lib/users/repository";
import type { ProfileOnboardingInput, ProfileUpdateInput } from "@/lib/validation/profile";
import type {
  AuthenticatedSessionContext,
  ToolkitActivityType,
  ToolkitUser,
  ToolkitUserProfile,
} from "@/types/auth";

export type SessionGateResult =
  | { ok: true; session: AuthenticatedSessionContext }
  | { ok: false; status: 401 | 403; code: string; message: string };

/**
 * Enforces that a verified session exists and belongs to an ACTIVE user
 * with a completed onboarding profile.
 */
export function checkActiveSession(
  session: AuthenticatedSessionContext | null | undefined
): SessionGateResult {
  if (!session) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Authentication is required to access this resource.",
    };
  }

  if (!session.user.profileCompleted || session.user.accountStatus === "PROFILE_INCOMPLETE") {
    return {
      ok: false,
      status: 403,
      code: "PROFILE_INCOMPLETE",
      message: "Please complete your visitor profile before continuing.",
    };
  }

  if (session.user.accountStatus !== "ACTIVE") {
    return {
      ok: false,
      status: 403,
      code: "ACCOUNT_RESTRICTED",
      message: `Account is currently ${session.user.accountStatus} and cannot perform this action.`,
    };
  }

  return { ok: true, session };
}

export async function provisionToolkitUser(params: UpsertProviderUserParams): Promise<ToolkitUser> {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError("User provisioning is temporarily unavailable.");
  }
  return upsertToolkitUserFromProvider(db, params);
}

export async function getToolkitAccount(
  userId: string
): Promise<{ user: ToolkitUser; profile: ToolkitUserProfile | null } | null> {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError("User account lookup is temporarily unavailable.");
  }
  return getToolkitUserWithProfile(db, userId);
}

export async function onboardToolkitUser(
  userId: string,
  input: ProfileOnboardingInput
): Promise<{ user: ToolkitUser; profile: ToolkitUserProfile }> {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError("Onboarding persistence is temporarily unavailable.");
  }
  return completeUserOnboarding(db, userId, input);
}

export async function updateToolkitUserProfile(
  userId: string,
  input: ProfileUpdateInput
): Promise<ToolkitUserProfile> {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError("Profile update is temporarily unavailable.");
  }
  return updateUserProfile(db, userId, input);
}

export async function requestToolkitAccountDeletion(userId: string): Promise<ToolkitUser> {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError("Account deletion request is temporarily unavailable.");
  }
  return requestAccountDeletion(db, userId);
}

export async function logToolkitUserActivity(params: {
  userId: string;
  toolId: string;
  activityType: ToolkitActivityType | string;
  metadata?: Record<string, unknown>;
}): Promise<{ id: string; activityType: ToolkitActivityType; createdAt: string }> {
  const tool = getToolById(params.toolId);
  if (!tool) {
    throw new UnknownSourceToolError(params.toolId);
  }
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError("Activity tracking is temporarily unavailable.");
  }
  return recordUserActivity(db, params);
}

export async function exportToolkitUserOwnData(userId: string): Promise<UserOwnDataExport> {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError("Account data export is temporarily unavailable.");
  }
  return exportUserOwnData(db, userId);
}
