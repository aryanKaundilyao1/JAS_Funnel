import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/api";

export function okResponse<T>(
  data: T,
  status = 200,
  requestId?: string
): NextResponse<ApiSuccessResponse<T>> {
  const body: ApiSuccessResponse<T> = {
    ok: true,
    data,
    ...(requestId ? { requestId } : {}),
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(body, { status });
}

export function errorResponse(
  code: string,
  message: string,
  status = 500,
  details?: Record<string, string[]>,
  requestId?: string
): NextResponse<ApiErrorResponse> {
  const body: ApiErrorResponse = {
    ok: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    ...(requestId ? { requestId } : {}),
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(body, { status });
}

export function validationErrorResponse(
  error: ZodError,
  requestId?: string
): NextResponse<ApiErrorResponse> {
  const flattened = error.flatten().fieldErrors;
  const details: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(flattened)) {
    if (Array.isArray(messages) && messages.length > 0) {
      details[key] = messages;
    }
  }
  return errorResponse("VALIDATION_ERROR", "Request validation failed.", 400, details, requestId);
}
