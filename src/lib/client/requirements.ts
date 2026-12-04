import type { RequirementSubmissionInput } from "@/lib/validation/requirements";
import type { RequirementStatus } from "@/types/requirements";
import { postJson } from "./api";

export interface RequirementSubmissionResponse {
  referenceCode: string;
  status: RequirementStatus | string;
  message: string;
}

/**
 * Submits a commercial requirement to `POST /api/requirements` with an explicit
 * idempotency key to prevent duplicate submissions on retry.
 */
export async function submitRequirement(
  payload: RequirementSubmissionInput,
  idempotencyKey: string,
  signal?: AbortSignal
): Promise<RequirementSubmissionResponse> {
  return postJson<RequirementSubmissionInput, RequirementSubmissionResponse>(
    "/api/requirements",
    {
      ...payload,
      idempotencyKey,
    },
    { idempotencyKey, signal }
  );
}
