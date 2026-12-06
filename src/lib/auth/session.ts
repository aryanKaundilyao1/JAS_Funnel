import { and, eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import {
  LOCAL_SESSION_COOKIE_NAME,
  getWorkOsAuthSession,
  verifyLocalSessionToken,
} from "@/lib/auth/workos";
import { getDb } from "@/lib/database/client";
import { toolkitUserProfiles, toolkitUsers } from "@/lib/database/schema";
import { isLocalAuthHarnessEnabled, isWorkOsConfigured } from "@/lib/env";
import type {
  AccountStatus,
  AuthenticatedSessionContext,
  AuthProvider,
  StaffRole,
  ToolkitUser,
  ToolkitUserProfile,
} from "@/types/auth";

export const DEFAULT_RETURN_TO = "/funnel" as const;

export class AuthSessionError extends Error {
  readonly status: 401 | 403;
  readonly code: string;

  constructor(code: string, message: string, status: 401 | 403) {
    super(message);
    this.name = "AuthSessionError";
    this.code = code;
    this.status = status;
  }
}

export function isAuthSessionError(error: unknown): error is AuthSessionError {
  return error instanceof AuthSessionError;
}

/**
 * Sanitizes a post-auth returnTo path to prevent open-redirect vulnerabilities.
 * Only relative same-origin paths starting with a single "/" (no "//", no scheme ":", no "\")
 * are permitted; all other inputs fall back to "/funnel".
 */
export function sanitizeReturnTo(raw?: string | null): string {
  if (!raw || typeof raw !== "string") {
    return DEFAULT_RETURN_TO;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return DEFAULT_RETURN_TO;
  }

  // Reject control characters, backslashes, schemes/colons, or protocol-relative "//"
  if (
    /[\u0000-\u001F\u007F]/.test(trimmed) ||
    trimmed.includes("\\") ||
    trimmed.includes(":") ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//")
  ) {
    return DEFAULT_RETURN_TO;
  }

  try {
    const parsed = new URL(trimmed, "https://jas.local");
    if (
      parsed.origin !== "https://jas.local" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//")
    ) {
      return DEFAULT_RETURN_TO;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return DEFAULT_RETURN_TO;
  }
}

function mapToolkitUserRow(row: typeof toolkitUsers.$inferSelect): ToolkitUser {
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

function mapToolkitUserProfileRow(
  row: typeof toolkitUserProfiles.$inferSelect
): ToolkitUserProfile {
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

function parseCookieHeaderValue(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }
  const segments = cookieHeader.split(";");
  for (const segment of segments) {
    const eqIdx = segment.indexOf("=");
    if (eqIdx === -1) {
      continue;
    }
    const key = segment.slice(0, eqIdx).trim();
    if (key === name) {
      const rawVal = segment.slice(eqIdx + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return undefined;
}

async function extractLocalSessionCookie(req?: Request | NextRequest): Promise<string | undefined> {
  if (req) {
    if ("cookies" in req && typeof req.cookies?.get === "function") {
      return req.cookies.get(LOCAL_SESSION_COOKIE_NAME)?.value;
    }
    return parseCookieHeaderValue(req.headers.get("cookie"), LOCAL_SESSION_COOKIE_NAME);
  }

  try {
    const cookieStore = await cookies();
    return cookieStore.get(LOCAL_SESSION_COOKIE_NAME)?.value;
  } catch {
    return undefined;
  }
}

export interface UpsertToolkitUserInput {
  authProvider: AuthProvider;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
}

/**
 * Upserts a toolkit_users record by (authProvider, providerUserId) and updates
 * authentication/activity timestamps. Returns null if PostgreSQL is unavailable.
 */
export async function upsertToolkitUser(
  input: UpsertToolkitUserInput
): Promise<ToolkitUser | null> {
  const db = getDb();
  if (!db) {
    return null;
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const now = new Date();

  const [row] = await db
    .insert(toolkitUsers)
    .values({
      authProvider: input.authProvider,
      providerUserId: input.providerUserId,
      email: normalizedEmail,
      emailVerified: input.emailVerified,
      lastAuthenticatedAt: now,
      lastActiveAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [toolkitUsers.authProvider, toolkitUsers.providerUserId],
      set: {
        email: normalizedEmail,
        emailVerified: sql`${toolkitUsers.emailVerified} OR ${input.emailVerified}`,
        lastAuthenticatedAt: now,
        lastActiveAt: now,
        updatedAt: now,
      },
    })
    .returning();

  return row ? mapToolkitUserRow(row) : null;
}

/**
 * Verifies the active authentication session (WorkOS AuthKit when configured, or
 * HMAC-signed local test-harness cookie when enabled) and loads the corresponding
 * toolkit_users + toolkit_user_profiles rows from PostgreSQL.
 *
 * Fails closed (returns null) if unauthenticated, expired, tampered, DB unavailable,
 * or if the account is RESTRICTED or DELETED.
 */
export async function getVerifiedSession(
  req?: Request | NextRequest
): Promise<AuthenticatedSessionContext | null> {
  let authProvider: AuthProvider;
  let providerUserId: string;
  let sessionId: string | null = null;
  let expectedUserId: string | undefined;

  if (isWorkOsConfigured()) {
    const workosSession = await getWorkOsAuthSession();
    if (!workosSession) {
      return null;
    }
    authProvider = "workos";
    providerUserId = workosSession.user.id;
    sessionId = workosSession.sessionId;
  } else if (isLocalAuthHarnessEnabled()) {
    const token = await extractLocalSessionCookie(req);
    const payload = await verifyLocalSessionToken(token);
    if (!payload) {
      return null;
    }
    authProvider = "local_test_harness";
    providerUserId = payload.providerUserId;
    sessionId = payload.sessionId;
    expectedUserId = payload.userId;
  } else {
    // Production without WorkOS configured: fail closed.
    return null;
  }

  const db = getDb();
  if (!db) {
    return null;
  }

  try {
    const [userRow] = await db
      .select()
      .from(toolkitUsers)
      .where(
        and(
          eq(toolkitUsers.authProvider, authProvider),
          eq(toolkitUsers.providerUserId, providerUserId)
        )
      )
      .limit(1);

    if (!userRow) {
      return null;
    }

    if (expectedUserId && userRow.id !== expectedUserId) {
      return null;
    }

    if (userRow.accountStatus === "DELETED" || userRow.accountStatus === "RESTRICTED") {
      return null;
    }

    const [profileRow] = await db
      .select()
      .from(toolkitUserProfiles)
      .where(eq(toolkitUserProfiles.userId, userRow.id))
      .limit(1);

    return {
      user: mapToolkitUserRow(userRow),
      profile: profileRow ? mapToolkitUserProfileRow(profileRow) : null,
      authMode: authProvider,
      sessionId,
    };
  } catch {
    return null;
  }
}

/**
 * Requires a verified authenticated session (throws 401 AuthSessionError otherwise).
 */
export async function requireAuthenticatedSession(
  req?: Request | NextRequest
): Promise<AuthenticatedSessionContext> {
  const session = await getVerifiedSession(req);
  if (!session) {
    throw new AuthSessionError("UNAUTHORIZED", "Authentication required.", 401);
  }
  return session;
}

/**
 * Requires a verified authenticated session with an ACTIVE, profile-completed account
 * (throws 401 if unauthenticated, 403 if PROFILE_INCOMPLETE, RESTRICTED, DELETED, or DELETION_REQUESTED).
 */
export async function requireActiveToolkitUser(
  req?: Request | NextRequest
): Promise<AuthenticatedSessionContext> {
  const session = await requireAuthenticatedSession(req);

  if (session.user.accountStatus === "RESTRICTED" || session.user.accountStatus === "DELETED") {
    throw new AuthSessionError("FORBIDDEN", "Account is not active.", 403);
  }

  if (session.user.accountStatus === "DELETION_REQUESTED") {
    throw new AuthSessionError("ACCOUNT_DELETION_REQUESTED", "Account deletion is pending.", 403);
  }

  if (!session.user.profileCompleted || session.user.accountStatus === "PROFILE_INCOMPLETE") {
    throw new AuthSessionError(
      "PROFILE_INCOMPLETE",
      "Profile onboarding must be completed before accessing this resource.",
      403
    );
  }

  return session;
}
