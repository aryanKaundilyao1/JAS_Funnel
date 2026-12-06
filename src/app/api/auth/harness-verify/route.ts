import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, okResponse, validationErrorResponse } from "@/lib/api/response";
import { sanitizeReturnTo, upsertToolkitUser } from "@/lib/auth/session";
import {
  LOCAL_SESSION_COOKIE_NAME,
  createLocalSessionToken,
  getLocalSessionCookieOptions,
} from "@/lib/auth/workos";
import { isLocalAuthHarnessEnabled } from "@/lib/env";
import { logApiError, logApiEvent } from "@/lib/monitoring/logger";
import {
  generateRequestId,
  isContentLengthWithinLimit,
  MAX_JSON_PAYLOAD_BYTES,
} from "@/lib/security";
import { isAllowedOrigin } from "@/lib/security/origin";
import { checkRateLimitDistributed, extractClientIp, sha256Hex } from "@/lib/security/rate-limit";

const HARNESS_RATE_LIMIT = {
  maxRequests: 10,
  windowMs: 15 * 60 * 1000,
} as const;

const harnessVerifySchema = z.object({
  email: z.string().trim().email("A valid email address is required.").max(255),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "A valid 6-digit verification code is required."),
  returnTo: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const requestId = generateRequestId();

  if (!isLocalAuthHarnessEnabled()) {
    return errorResponse(
      "NOT_FOUND",
      "Local authentication harness is not enabled.",
      404,
      undefined,
      requestId
    );
  }

  if (!isAllowedOrigin(request)) {
    return errorResponse("FORBIDDEN_ORIGIN", "Origin not allowed.", 403, undefined, requestId);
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

  const sizeCheck = isContentLengthWithinLimit(request, MAX_JSON_PAYLOAD_BYTES);
  if (!sizeCheck.ok) {
    return errorResponse(
      "PAYLOAD_TOO_LARGE",
      "Request payload too large.",
      413,
      undefined,
      requestId
    );
  }

  const clientIp = extractClientIp(request);
  const rateLimit = await checkRateLimitDistributed(
    `auth:harness-verify:${sha256Hex(clientIp)}`,
    HARNESS_RATE_LIMIT
  );
  if (!rateLimit.allowed) {
    logApiEvent({
      level: "warn",
      event: "auth.harness_verify.rate_limited",
      route: "/api/auth/harness-verify",
      status: 429,
      requestId,
    });
    return errorResponse(
      "RATE_LIMITED",
      "Too many verification attempts. Please try again later.",
      429,
      undefined,
      requestId
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return errorResponse("INVALID_BODY", "Unable to read request body.", 400, undefined, requestId);
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_JSON_PAYLOAD_BYTES) {
    return errorResponse(
      "PAYLOAD_TOO_LARGE",
      "Request payload too large.",
      413,
      undefined,
      requestId
    );
  }

  let rawBody: unknown;
  try {
    rawBody = JSON.parse(rawText);
  } catch {
    return errorResponse(
      "INVALID_JSON",
      "Request body must be valid JSON.",
      400,
      undefined,
      requestId
    );
  }

  const parsed = harnessVerifySchema.safeParse(rawBody);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error, requestId);
  }

  try {
    const normalizedEmail = parsed.data.email.toLowerCase();
    const providerUserId = sha256Hex(normalizedEmail);

    const upsertedUser = await upsertToolkitUser({
      authProvider: "local_test_harness",
      providerUserId,
      email: normalizedEmail,
      emailVerified: true,
    });

    if (!upsertedUser) {
      return errorResponse(
        "DATABASE_UNAVAILABLE",
        "Database is unavailable for authentication.",
        503,
        undefined,
        requestId
      );
    }

    if (upsertedUser.accountStatus === "RESTRICTED" || upsertedUser.accountStatus === "DELETED") {
      return errorResponse("FORBIDDEN", "Account is not active.", 403, undefined, requestId);
    }

    const token = await createLocalSessionToken({
      userId: upsertedUser.id,
      email: upsertedUser.email,
      providerUserId: upsertedUser.providerUserId,
    });

    const safeReturnTo = sanitizeReturnTo(parsed.data.returnTo);
    const isActive = upsertedUser.profileCompleted && upsertedUser.accountStatus === "ACTIVE";
    const nextUrl = isActive
      ? safeReturnTo
      : `/onboarding?returnTo=${encodeURIComponent(safeReturnTo)}`;

    const response = okResponse(
      {
        nextUrl,
        profileCompleted: upsertedUser.profileCompleted,
      },
      200,
      requestId
    );

    response.cookies.set(LOCAL_SESSION_COOKIE_NAME, token, getLocalSessionCookieOptions());

    logApiEvent({
      event: "auth.harness_verify.success",
      route: "/api/auth/harness-verify",
      status: 200,
      requestId,
      meta: {
        profileCompleted: upsertedUser.profileCompleted,
      },
    });

    return response;
  } catch (error) {
    logApiError({
      event: "auth.harness_verify.error",
      route: "/api/auth/harness-verify",
      status: 500,
      error,
      requestId,
    });
    return errorResponse(
      "INTERNAL_ERROR",
      "Authentication verification failed.",
      500,
      undefined,
      requestId
    );
  }
}
