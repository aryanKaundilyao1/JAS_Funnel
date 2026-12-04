export const OPERATOR_ROLES = ["REVIEWER", "ADMIN", "SYSTEM_CLI"] as const;
export type OperatorRole = (typeof OPERATOR_ROLES)[number];

export const OPERATOR_AUTH_SOURCES = ["OPERATOR_CLI", "VERIFIED_INTERNAL_AUTH"] as const;
export type OperatorAuthSource = (typeof OPERATOR_AUTH_SOURCES)[number];

/**
 * UNVERIFIED: WorkOS / JAS staff SSO authentication has not been verified or
 * connected to this repository. Until an owner-approved internal auth provider
 * is integrated, internal operations must only run via explicit OperatorContext
 * in server-side or restricted operator CLI contexts.
 */
export const INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED" as const;

export interface OperatorContext {
  operatorId: string;
  role: OperatorRole;
  authSource: OperatorAuthSource;
}

export class UnauthorizedOperatorError extends Error {
  readonly statusCode: 401 | 403;
  readonly code: "UNAUTHENTICATED_OPERATOR" | "FORBIDDEN_OPERATOR";

  constructor(
    message = "Valid internal operator context is required.",
    statusCode: 401 | 403 = 401
  ) {
    super(message);
    this.name = "UnauthorizedOperatorError";
    this.statusCode = statusCode;
    this.code = statusCode === 403 ? "FORBIDDEN_OPERATOR" : "UNAUTHENTICATED_OPERATOR";
  }
}

const VALID_ROLES: ReadonlySet<string> = new Set(OPERATOR_ROLES);
const VALID_AUTH_SOURCES: ReadonlySet<string> = new Set(OPERATOR_AUTH_SOURCES);

/**
 * Validates that an internal caller has supplied a non-empty, structurally valid
 * OperatorContext. Throws UnauthorizedOperatorError (401/403) otherwise.
 */
export function requireOperatorContext(
  ctx: OperatorContext | null | undefined,
  allowedRoles?: readonly OperatorRole[]
): OperatorContext {
  if (!ctx || typeof ctx !== "object") {
    throw new UnauthorizedOperatorError("Operator context is missing.", 401);
  }

  const operatorId = typeof ctx.operatorId === "string" ? ctx.operatorId.trim() : "";
  if (!operatorId) {
    throw new UnauthorizedOperatorError("Operator ID is missing or empty.", 401);
  }

  if (!VALID_AUTH_SOURCES.has(ctx.authSource)) {
    throw new UnauthorizedOperatorError("Operator auth source is invalid or unverified.", 401);
  }

  if (!VALID_ROLES.has(ctx.role)) {
    throw new UnauthorizedOperatorError("Operator role is missing or unrecognized.", 403);
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(ctx.role)) {
    throw new UnauthorizedOperatorError(
      `Operator role ${ctx.role} is not permitted for this operation.`,
      403
    );
  }

  return {
    operatorId,
    role: ctx.role,
    authSource: ctx.authSource,
  };
}
