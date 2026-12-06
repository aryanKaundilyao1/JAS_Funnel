import { errorResponse, okResponse, validationErrorResponse } from "@/lib/api/response";
import { getVerifiedSession } from "@/lib/auth/session";
import { DuplicateSubmissionError, IdempotencyConflictError } from "@/lib/requirements/repository";
import {
  DatabaseUnavailableError,
  submitRequirement,
  UnknownSourceToolError,
} from "@/lib/requirements/service";
import {
  generateRequestId,
  HONEYPOT_FIELD_NAME,
  isContentLengthWithinLimit,
  MAX_JSON_PAYLOAD_BYTES,
  RATE_LIMITS,
  redactSensitiveData,
} from "@/lib/security";
import { checkRateLimitDistributed, extractClientIp } from "@/lib/security/rate-limit";
import { checkActiveSession } from "@/lib/users/service";
import { requirementSubmissionSchema } from "@/lib/validation/requirements";

export async function POST(request: Request) {
  const requestId = generateRequestId();
  const gate = checkActiveSession(await getVerifiedSession(request));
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

  const contentLengthCheck = isContentLengthWithinLimit(request, MAX_JSON_PAYLOAD_BYTES);
  if (!contentLengthCheck.ok) {
    return errorResponse(
      "PAYLOAD_TOO_LARGE",
      "Request payload exceeds maximum allowed size.",
      413,
      undefined,
      requestId
    );
  }

  const clientIp = extractClientIp(request);
  const rateLimit = await checkRateLimitDistributed(
    `requirements:${clientIp}`,
    RATE_LIMITS.REQUIREMENTS_POST
  );
  if (!rateLimit.allowed) {
    const retryAfterSeconds = Math.max(1, Math.ceil((rateLimit.resetAtMs - Date.now()) / 1000));
    const response = errorResponse(
      "RATE_LIMITED",
      "Too many requirement submissions. Please try again later.",
      429,
      undefined,
      requestId
    );
    response.headers.set("Retry-After", String(retryAfterSeconds));
    return response;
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

  if (parsedJson && typeof parsedJson === "object" && HONEYPOT_FIELD_NAME in parsedJson) {
    const hp = (parsedJson as Record<string, unknown>)[HONEYPOT_FIELD_NAME];
    if (hp !== undefined && hp !== "") {
      return errorResponse(
        "VALIDATION_ERROR",
        "Request validation failed.",
        400,
        { honeypot: ["Invalid submission"] },
        requestId
      );
    }
  }

  const headerIdempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (
    headerIdempotencyKey !== undefined &&
    headerIdempotencyKey.length > 0 &&
    (headerIdempotencyKey.length < 8 || headerIdempotencyKey.length > 128)
  ) {
    return errorResponse(
      "VALIDATION_ERROR",
      "Idempotency-Key header must be between 8 and 128 characters.",
      400,
      { idempotencyKey: ["Idempotency-Key must be between 8 and 128 characters."] },
      requestId
    );
  }

  const parsed = requirementSubmissionSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error, requestId);
  }

  try {
    const result = await submitRequirement(parsed.data, {
      idempotencyKey:
        headerIdempotencyKey && headerIdempotencyKey.length > 0
          ? headerIdempotencyKey
          : parsed.data.idempotencyKey,
      userId: gate.session.user.id,
    });

    const statusCode = result.idempotentReplay ? 200 : 201;
    const message = result.idempotentReplay
      ? "Requirement already recorded for this idempotency key."
      : "Your commercial requirement has been recorded and is pending verification.";

    return okResponse(
      {
        referenceCode: result.referenceCode,
        status: result.status,
        message,
      },
      statusCode,
      requestId
    );
  } catch (error) {
    if (error instanceof UnknownSourceToolError) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    if (error instanceof IdempotencyConflictError) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    if (error instanceof DuplicateSubmissionError) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }
    if (error instanceof DatabaseUnavailableError) {
      return errorResponse(error.code, error.message, error.statusCode, undefined, requestId);
    }

    const safeErrorName = error instanceof Error ? error.name : "UnknownError";
    console.error(
      "[POST /api/requirements] Unexpected persistence failure:",
      redactSensitiveData({ requestId, errorName: safeErrorName })
    );

    return errorResponse(
      "INTERNAL_ERROR",
      "Unable to process requirement submission at this time.",
      500,
      undefined,
      requestId
    );
  }
}
