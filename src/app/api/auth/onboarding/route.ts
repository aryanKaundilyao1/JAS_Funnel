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
import { AccountStatusForbiddenError, UserNotFoundError } from "@/lib/users/repository";
import { onboardToolkitUser } from "@/lib/users/service";
import { profileOnboardingSchema } from "@/lib/validation/profile";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = generateRequestId();
  if (!isAllowedOrigin(request)) {
    return errorResponse("FORBIDDEN_ORIGIN", "Origin not allowed.", 403, undefined, requestId);
  }

  const clientIp = extractClientIp(request);
  const rateLimit = await checkRateLimitDistributed(`auth:onboarding:${sha256Hex(clientIp)}`, {
    maxRequests: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many onboarding attempts. Please try again later.",
      429,
      undefined,
      requestId
    );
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

  if (
    session.user.accountStatus === "RESTRICTED" ||
    session.user.accountStatus === "DELETED" ||
    session.user.accountStatus === "DELETION_REQUESTED"
  ) {
    return errorResponse(
      "ACCOUNT_RESTRICTED",
      `Account is currently ${session.user.accountStatus} and cannot complete onboarding.`,
      403,
      undefined,
      requestId
    );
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

  const parsed = profileOnboardingSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error, requestId);
  }

  try {
    const result = await onboardToolkitUser(session.user.id, parsed.data);
    return okResponse(result, 200, requestId);
  } catch (error) {
    if (
      error instanceof UserNotFoundError ||
      error instanceof AccountStatusForbiddenError ||
      error instanceof DatabaseUnavailableError
    ) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    console.error(
      "[POST /api/auth/onboarding] Unexpected failure:",
      redactSensitiveData({
        requestId,
        errorName: error instanceof Error ? error.name : "UnknownError",
      })
    );
    return errorResponse(
      "INTERNAL_ERROR",
      "Unable to complete onboarding.",
      500,
      undefined,
      requestId
    );
  }
}
