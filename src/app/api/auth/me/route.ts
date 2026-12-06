import { errorResponse, okResponse, validationErrorResponse } from "@/lib/api/response";
import { getVerifiedSession } from "@/lib/auth/session";
import { DatabaseUnavailableError } from "@/lib/requirements/service";
import {
  generateRequestId,
  isContentLengthWithinLimit,
  MAX_JSON_PAYLOAD_BYTES,
  redactSensitiveData,
} from "@/lib/security";
import { isAllowedOrigin } from "@/lib/security/origin";
import { checkRateLimitDistributed, extractClientIp, sha256Hex } from "@/lib/security/rate-limit";
import {
  AccountStatusForbiddenError,
  ProfileNotFoundError,
  UserNotFoundError,
} from "@/lib/users/repository";
import {
  checkActiveSession,
  exportToolkitUserOwnData,
  getToolkitAccount,
  requestToolkitAccountDeletion,
  updateToolkitUserProfile,
} from "@/lib/users/service";
import { profileUpdateSchema } from "@/lib/validation/profile";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = generateRequestId();
  const session = await getVerifiedSession(request);

  if (!session) {
    return errorResponse(
      "UNAUTHENTICATED",
      "Authentication is required.",
      401,
      undefined,
      requestId
    );
  }

  try {
    const url = new URL(request.url);
    const wantsExport = url.searchParams.get("export") === "true";

    if (wantsExport) {
      const exported = await exportToolkitUserOwnData(session.user.id);
      return okResponse(exported, 200, requestId);
    }

    const account = await getToolkitAccount(session.user.id);
    if (!account) {
      return errorResponse("USER_NOT_FOUND", "Account not found.", 404, undefined, requestId);
    }

    return okResponse(
      {
        user: account.user,
        profile: account.profile,
        authMode: session.authMode,
      },
      200,
      requestId
    );
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    if (error instanceof DatabaseUnavailableError) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    console.error(
      "[GET /api/auth/me] Unexpected failure:",
      redactSensitiveData({
        requestId,
        errorName: error instanceof Error ? error.name : "UnknownError",
      })
    );
    return errorResponse(
      "INTERNAL_ERROR",
      "Unable to load account details.",
      500,
      undefined,
      requestId
    );
  }
}

export async function PATCH(request: Request) {
  const requestId = generateRequestId();
  if (!isAllowedOrigin(request)) {
    return errorResponse("FORBIDDEN_ORIGIN", "Origin not allowed.", 403, undefined, requestId);
  }

  const clientIp = extractClientIp(request);
  const rateLimit = await checkRateLimitDistributed(`auth:me-patch:${sha256Hex(clientIp)}`, {
    maxRequests: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many profile update requests.",
      429,
      undefined,
      requestId
    );
  }

  const session = await getVerifiedSession(request);
  const gate = checkActiveSession(session);
  if (!gate.ok) {
    return errorResponse(gate.code, gate.message, gate.status, undefined, requestId);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return errorResponse(
      "UNSUPPORTED_MEDIA_TYPE",
      "Content-Type must be application/json.",
      415,
      undefined,
      requestId
    );
  }

  const lengthCheck = isContentLengthWithinLimit(request, MAX_JSON_PAYLOAD_BYTES);
  if (!lengthCheck.ok) {
    return errorResponse(
      "PAYLOAD_TOO_LARGE",
      "Request payload exceeds maximum allowed size.",
      413,
      undefined,
      requestId
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return errorResponse("INVALID_BODY", "Unable to read request body.", 400, undefined, requestId);
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_JSON_PAYLOAD_BYTES) {
    return errorResponse(
      "PAYLOAD_TOO_LARGE",
      "Request payload exceeds maximum allowed size.",
      413,
      undefined,
      requestId
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return errorResponse("INVALID_JSON", "Malformed JSON request body.", 400, undefined, requestId);
  }

  const parsed = profileUpdateSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error, requestId);
  }

  try {
    const profile = await updateToolkitUserProfile(gate.session.user.id, parsed.data);
    return okResponse({ profile }, 200, requestId);
  } catch (error) {
    if (
      error instanceof UserNotFoundError ||
      error instanceof ProfileNotFoundError ||
      error instanceof AccountStatusForbiddenError ||
      error instanceof DatabaseUnavailableError
    ) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    console.error(
      "[PATCH /api/auth/me] Unexpected failure:",
      redactSensitiveData({
        requestId,
        errorName: error instanceof Error ? error.name : "UnknownError",
      })
    );
    return errorResponse("INTERNAL_ERROR", "Unable to update profile.", 500, undefined, requestId);
  }
}

export async function DELETE(request: Request) {
  const requestId = generateRequestId();
  if (!isAllowedOrigin(request)) {
    return errorResponse("FORBIDDEN_ORIGIN", "Origin not allowed.", 403, undefined, requestId);
  }

  const clientIp = extractClientIp(request);
  const rateLimit = await checkRateLimitDistributed(`auth:me-delete:${sha256Hex(clientIp)}`, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return errorResponse("RATE_LIMITED", "Too many deletion requests.", 429, undefined, requestId);
  }

  const session = await getVerifiedSession(request);

  if (!session) {
    return errorResponse(
      "UNAUTHENTICATED",
      "Authentication is required.",
      401,
      undefined,
      requestId
    );
  }

  if (session.user.accountStatus === "DELETED") {
    return errorResponse(
      "ACCOUNT_DELETED",
      "Account has already been deleted.",
      403,
      undefined,
      requestId
    );
  }

  try {
    const user = await requestToolkitAccountDeletion(session.user.id);
    return okResponse(
      {
        user,
        message: "Account deletion request has been recorded.",
      },
      200,
      requestId
    );
  } catch (error) {
    if (error instanceof UserNotFoundError || error instanceof DatabaseUnavailableError) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    console.error(
      "[DELETE /api/auth/me] Unexpected failure:",
      redactSensitiveData({
        requestId,
        errorName: error instanceof Error ? error.name : "UnknownError",
      })
    );
    return errorResponse(
      "INTERNAL_ERROR",
      "Unable to process account deletion request.",
      500,
      undefined,
      requestId
    );
  }
}
