import { errorResponse, okResponse, validationErrorResponse } from "@/lib/api/response";
import { getVerifiedSession } from "@/lib/auth/session";
import { DatabaseUnavailableError, UnknownSourceToolError } from "@/lib/requirements/service";
import {
  generateRequestId,
  isContentLengthWithinLimit,
  MAX_JSON_PAYLOAD_BYTES,
  redactSensitiveData,
} from "@/lib/security";
import { isAllowedOrigin } from "@/lib/security/origin";
import { checkRateLimitDistributed, extractClientIp, sha256Hex } from "@/lib/security/rate-limit";
import { InvalidActivityTypeError } from "@/lib/users/repository";
import { checkActiveSession, logToolkitUserActivity } from "@/lib/users/service";
import { activityRecordSchema } from "@/lib/validation/profile";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = generateRequestId();
  if (!isAllowedOrigin(request)) {
    return errorResponse("FORBIDDEN_ORIGIN", "Origin not allowed.", 403, undefined, requestId);
  }

  const clientIp = extractClientIp(request);
  const rateLimit = await checkRateLimitDistributed(`auth:activity:${sha256Hex(clientIp)}`, {
    maxRequests: 60,
    windowMs: 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many activity requests. Please slow down.",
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

  const parsed = activityRecordSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error, requestId);
  }

  try {
    const activity = await logToolkitUserActivity({
      userId: gate.session.user.id,
      toolId: parsed.data.toolId,
      activityType: parsed.data.activityType,
      metadata: parsed.data.metadata,
    });
    return okResponse(activity, 201, requestId);
  } catch (error) {
    if (
      error instanceof UnknownSourceToolError ||
      error instanceof InvalidActivityTypeError ||
      error instanceof DatabaseUnavailableError
    ) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    console.error(
      "[POST /api/auth/activity] Unexpected failure:",
      redactSensitiveData({
        requestId,
        errorName: error instanceof Error ? error.name : "UnknownError",
      })
    );
    return errorResponse("INTERNAL_ERROR", "Unable to record activity.", 500, undefined, requestId);
  }
}
