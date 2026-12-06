export const AUTH_PROVIDERS = ["workos", "local_test_harness"] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

export const ACCOUNT_STATUSES = [
  "PROFILE_INCOMPLETE",
  "ACTIVE",
  "RESTRICTED",
  "DELETION_REQUESTED",
  "DELETED",
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const STAFF_ROLES = [
  "NONE",
  "READ_ONLY_ANALYST",
  "RESEARCH_ANALYST",
  "OUTREACH_OPERATOR",
  "OPERATIONS_REVIEWER",
  "SUPER_ADMIN",
] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const TOOLKIT_ACTIVITY_TYPES = [
  "TOOL_ACCESSED",
  "CALCULATOR_COMPLETED",
  "REPORT_EXPORTED",
  "ENQUIRY_SUBMITTED",
  "DETAILED_REQUIREMENT_SUBMITTED",
  "PROFILE_COMPLETED",
  "PROFILE_UPDATED",
] as const;
export type ToolkitActivityType = (typeof TOOLKIT_ACTIVITY_TYPES)[number];

export interface ToolkitUser {
  id: string;
  authProvider: AuthProvider;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  accountStatus: AccountStatus;
  profileCompleted: boolean;
  staffRole: StaffRole;
  lastAuthenticatedAt: string | null;
  lastActiveAt: string | null;
  deletionRequestedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ToolkitUserProfile {
  userId: string;
  fullName: string;
  companyName: string;
  designation: string;
  phone: string | null;
  country: string | null;
  industry: string | null;
  termsAcceptedVersion: string;
  termsAcceptedAt: string;
  privacyAcknowledgedVersion: string;
  privacyAcknowledgedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthenticatedSessionContext {
  user: ToolkitUser;
  profile: ToolkitUserProfile | null;
  authMode: AuthProvider;
  sessionId: string | null;
}
