import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/api";

export interface ApiClientErrorInit {
  status: number;
  code: string;
  message: string;
  details?: Record<string, string[]>;
  requestId?: string;
}

/**
 * Typed error thrown by browser API clients for HTTP, validation, rate-limit,
 * network, or malformed-response failures.
 */
export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, string[]>;
  readonly requestId?: string;

  constructor(init: ApiClientErrorInit) {
    super(init.message);
    this.name = "ApiClientError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.requestId = init.requestId;
  }
}

export interface PostJsonOptions {
  idempotencyKey?: string;
  signal?: AbortSignal;
}

const STATUS_FALLBACKS: Record<number, { code: string; message: string }> = {
  400: {
    code: "BAD_REQUEST",
    message: "The request could not be processed. Please review your inputs.",
  },
  409: {
    code: "CONFLICT",
    message: "A conflicting or duplicate submission already exists.",
  },
  413: {
    code: "PAYLOAD_TOO_LARGE",
    message: "The request payload exceeds the maximum allowed size.",
  },
  415: {
    code: "UNSUPPORTED_MEDIA_TYPE",
    message: "Unsupported request format. Expected application/json.",
  },
  429: {
    code: "RATE_LIMITED",
    message: "Too many requests. Please wait a moment and try again.",
  },
  500: {
    code: "INTERNAL_ERROR",
    message: "An unexpected server error occurred. Please try again later.",
  },
  503: {
    code: "SERVICE_UNAVAILABLE",
    message: "The service is temporarily unavailable. Please try again shortly.",
  },
};

function getStatusFallback(status: number): { code: string; message: string } {
  return (
    STATUS_FALLBACKS[status] ?? {
      code: status >= 500 ? "INTERNAL_ERROR" : "REQUEST_FAILED",
      message: `Request failed with status ${status}.`,
    }
  );
}

function isApiErrorPayload(value: unknown): value is ApiErrorResponse {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ApiErrorResponse>;
  return (
    candidate.ok === false &&
    typeof candidate.error === "object" &&
    candidate.error !== null &&
    typeof candidate.error.code === "string" &&
    typeof candidate.error.message === "string"
  );
}

function isApiSuccessPayload<T>(value: unknown): value is ApiSuccessResponse<T> {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ApiSuccessResponse<T>>;
  return candidate.ok === true && "data" in candidate;
}

async function executeJsonRequest<TRes>(url: string, init: RequestInit): Promise<TRes> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    const isAbort =
      error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
    if (isAbort) {
      throw new ApiClientError({
        status: 0,
        code: "REQUEST_ABORTED",
        message: "The request was cancelled.",
      });
    }
    throw new ApiClientError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Unable to reach the server. Please check your connection and try again.",
    });
  }

  let rawText = "";
  try {
    rawText = await response.text();
  } catch {
    const fallback = getStatusFallback(response.status);
    throw new ApiClientError({
      status: response.status,
      code: fallback.code,
      message: fallback.message,
    });
  }

  let parsed: unknown = null;
  if (rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const fallback = getStatusFallback(response.status);
      throw new ApiClientError({
        status: response.status,
        code: response.ok ? "INVALID_RESPONSE" : fallback.code,
        message: response.ok ? "The server returned a non-JSON response." : fallback.message,
      });
    }
  }

  if (isApiErrorPayload(parsed)) {
    throw new ApiClientError({
      status: response.status,
      code: parsed.error.code,
      message: parsed.error.message,
      details: parsed.error.details,
      requestId: parsed.requestId,
    });
  }

  if (!response.ok) {
    const fallback = getStatusFallback(response.status);
    throw new ApiClientError({
      status: response.status,
      code: fallback.code,
      message: fallback.message,
    });
  }

  if (isApiSuccessPayload<TRes>(parsed)) {
    return parsed.data;
  }

  throw new ApiClientError({
    status: response.status,
    code: "INVALID_RESPONSE",
    message: "The server returned an unexpected response shape.",
  });
}

/**
 * Sends a JSON POST request and unwraps `ApiSuccessResponse<TRes>`.
 * Throws `ApiClientError` on network, non-JSON, or HTTP error responses.
 */
export async function postJson<TReq, TRes>(
  url: string,
  body: TReq,
  options?: PostJsonOptions
): Promise<TRes> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  if (options?.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }

  return executeJsonRequest<TRes>(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: options?.signal,
  });
}

/**
 * Sends a GET request expecting JSON (`ApiSuccessResponse<TRes>`).
 * Throws `ApiClientError` on network, non-JSON, or HTTP error responses.
 */
export async function getJson<TRes>(url: string, signal?: AbortSignal): Promise<TRes> {
  return executeJsonRequest<TRes>(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    signal,
  });
}
