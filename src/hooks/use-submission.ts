"use client";

import { useCallback, useRef, useState } from "react";
import { ApiClientError } from "@/lib/client/api";

export type SubmissionStatus = "idle" | "submitting" | "success" | "error";

function generateIdempotencyKey(): string {
  if (typeof globalThis !== "undefined" && typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `jas-${timestamp}-${randomPart}`;
}

function serializePayloadForComparison(payload: unknown): string {
  try {
    return JSON.stringify(payload) ?? "";
  } catch {
    return String(Date.now());
  }
}

export type SubmissionExecutor<TReq, TRes> = (
  payload: TReq,
  idempotencyKey: string
) => Promise<TRes>;

/**
 * Generic submission state controller (`idle | submitting | success | error`)
 * with a stable `idempotencyKey` that is reused on retries of the same logical
 * payload and regenerated on `resetKey()`, `reset()`, or material payload changes.
 */
export function useSubmission<TReq, TRes>(executor: SubmissionExecutor<TReq, TRes>) {
  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [data, setData] = useState<TRes | null>(null);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());

  const lastPayloadSignatureRef = useRef<string | null>(null);
  const currentKeyRef = useRef<string>(idempotencyKey);
  currentKeyRef.current = idempotencyKey;

  const resetKey = useCallback(() => {
    const nextKey = generateIdempotencyKey();
    currentKeyRef.current = nextKey;
    lastPayloadSignatureRef.current = null;
    setIdempotencyKey(nextKey);
    return nextKey;
  }, []);

  const reset = useCallback(() => {
    setStatus("idle");
    setData(null);
    setError(null);
    resetKey();
  }, [resetKey]);

  const submit = useCallback(
    async (payload: TReq): Promise<TRes | null> => {
      const signature = serializePayloadForComparison(payload);
      let activeKey = currentKeyRef.current;

      // Regenerate key if the logical payload changed after a previous attempt.
      if (
        lastPayloadSignatureRef.current !== null &&
        lastPayloadSignatureRef.current !== signature
      ) {
        activeKey = generateIdempotencyKey();
        currentKeyRef.current = activeKey;
        setIdempotencyKey(activeKey);
      }

      lastPayloadSignatureRef.current = signature;
      setStatus("submitting");
      setError(null);

      try {
        const result = await executor(payload, activeKey);
        setData(result);
        setStatus("success");
        return result;
      } catch (err) {
        const clientError =
          err instanceof ApiClientError
            ? err
            : new ApiClientError({
                status: 0,
                code: "UNKNOWN_ERROR",
                message: err instanceof Error ? err.message : "Submission failed.",
              });
        setError(clientError);
        setStatus("error");
        return null;
      }
    },
    [executor]
  );

  return {
    status,
    data,
    error,
    idempotencyKey,
    isIdle: status === "idle",
    isSubmitting: status === "submitting",
    isSuccess: status === "success",
    isError: status === "error",
    submit,
    resetKey,
    reset,
  };
}
