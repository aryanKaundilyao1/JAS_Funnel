import { errorResponse, okResponse, validationErrorResponse } from "@/lib/api/response";
import { getVerifiedSession } from "@/lib/auth/session";
import {
  DatabaseUnavailableError,
  InvalidToolError,
  ResearchPrivacyViolationError,
  submitResearchContribution,
} from "@/lib/research/service";
import {
  generateRequestId,
  isContentLengthWithinLimit,
  MAX_JSON_PAYLOAD_BYTES,
  RATE_LIMITS,
} from "@/lib/security";
import { checkRateLimitDistributed, extractClientIp, sha256Hex } from "@/lib/security/rate-limit";
import { checkActiveSession } from "@/lib/users/service";
import { researchSubmissionSchema } from "@/lib/validation/research";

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
    `research:${sha256Hex(clientIp)}`,
    RATE_LIMITS.RESEARCH_POST
  );
  if (!rateLimit.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many research submissions. Please try again later.",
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

  const parsed = researchSubmissionSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error, requestId);
  }

  try {
    const result = await submitResearchContribution(parsed.data);
    return okResponse(result, 201, requestId);
  } catch (error) {
    if (error instanceof InvalidToolError) {
      return errorResponse("INVALID_TOOL", error.message, 400, undefined, requestId);
    }
    if (error instanceof ResearchPrivacyViolationError) {
      return errorResponse("PRIVACY_VIOLATION", error.message, 400, undefined, requestId);
    }
    if (error instanceof DatabaseUnavailableError) {
      return errorResponse("DATABASE_UNAVAILABLE", error.message, 503, undefined, requestId);
    }
    console.error("[api/research] Unexpected error", {
      requestId,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return errorResponse(
      "INTERNAL_ERROR",
      "Unable to record research contribution.",
      500,
      undefined,
      requestId
    );
  }
}
