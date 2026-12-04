import type { NetworkInterestInput } from "@/lib/validation/network";
import type { NetworkInterestStatus, NetworkInterestType } from "@/types/network";
import { postJson } from "./api";

export interface NetworkInterestSubmissionResponse {
  referenceCode: string;
  interestType: NetworkInterestType;
  status: NetworkInterestStatus | string;
  message: string;
}

/**
 * Registers a COMMUNITY, CONTRIBUTOR, or SERVICE_PROVIDER interest via
 * `POST /api/network/interests`.
 */
export async function submitNetworkInterest(
  payload: NetworkInterestInput,
  signal?: AbortSignal
): Promise<NetworkInterestSubmissionResponse> {
  return postJson<NetworkInterestInput, NetworkInterestSubmissionResponse>(
    "/api/network/interests",
    payload,
    { signal }
  );
}
