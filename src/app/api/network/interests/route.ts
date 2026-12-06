import { errorResponse, okResponse, validationErrorResponse } from "@/lib/api/response";
import { getVerifiedSession } from "@/lib/auth/session";
import {
  DatabaseUnavailableError,
  DuplicateSubmissionError,
  registerNetworkInterest,
} from "@/lib/network/service";
import {
  generateRequestId,
  HONEYPOT_FIELD_NAME,
  isContentLengthWithinLimit,
  MAX_JSON_PAYLOAD_BYTES,
  RATE_LIMITS,
} from "@/lib/security";
import { checkRateLimitDistributed, extractClientIp, sha256Hex } from "@/lib/security/rate-limit";
import { checkActiveSession } from "@/lib/users/service";
import { networkInterestSchema } from "@/lib/validation/network";

export const dynamic = "force-dynamic";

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

  const lengthCheck = isContentLengthWithinLimit(request, MAX_JSON_PAYLOAD_BYTES);
  if (!lengthCheck.ok) {
    return errorResponse(
      "PAYLOAD_TOO_LARGE",
      `Request payload exceeds ${MAX_JSON_PAYLOAD_BYTES} bytes.`,
      413,
      undefined,
      requestId
    );
  }

  const clientIp = extractClientIp(request);
  const rateLimit = await checkRateLimitDistributed(
    `network:${sha256Hex(clientIp)}`,
    RATE_LIMITS.NETWORK_INTERESTS_POST
  );
  if (!rateLimit.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many registration requests. Please try again later.",
      429,
      undefined,
      requestId
    );
  }

  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    return errorResponse(
      "INVALID_REQUEST_BODY",
      "Unable to read request body.",
      400,
      undefined,
      requestId
    );
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > MAX_JSON_PAYLOAD_BYTES) {
    return errorResponse(
      "PAYLOAD_TOO_LARGE",
      `Request payload exceeds ${MAX_JSON_PAYLOAD_BYTES} bytes.`,
      413,
      undefined,
      requestId
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBodyText);
  } catch {
    return errorResponse("INVALID_JSON", "Malformed JSON request body.", 400, undefined, requestId);
  }

  if (
    parsedJson &&
    typeof parsedJson === "object" &&
    !Array.isArray(parsedJson) &&
    typeof (parsedJson as Record<string, unknown>)[HONEYPOT_FIELD_NAME] === "string" &&
    ((parsedJson as Record<string, unknown>)[HONEYPOT_FIELD_NAME] as string).length > 0
  ) {
    return errorResponse("INVALID_SUBMISSION", "Invalid submission.", 400, undefined, requestId);
  }

  const parsed = networkInterestSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error, requestId);
  }

  try {
    const result = await registerNetworkInterest(parsed.data);
    return okResponse(result, 201, requestId);
  } catch (error) {
    if (error instanceof DuplicateSubmissionError) {
      return errorResponse("DUPLICATE_SUBMISSION", error.message, 409, undefined, requestId);
    }
    if (error instanceof DatabaseUnavailableError) {
      return errorResponse("DATABASE_UNAVAILABLE", error.message, 503, undefined, requestId);
    }
    console.error("[api/network/interests] Unexpected error", {
      requestId,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return errorResponse(
      "INTERNAL_ERROR",
      "Unable to process network interest registration.",
      500,
      undefined,
      requestId
    );
  }
}
