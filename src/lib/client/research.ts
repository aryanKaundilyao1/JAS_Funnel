import type { ResearchSubmissionInput } from "@/lib/validation/research";
import { postJson } from "./api";

export interface ResearchSubmissionResponse {
  id: string;
  toolId: string;
  status: "RECORDED";
  createdAt: string;
}

/**
 * Submits a voluntary, banded, non-identifying research contribution to
 * `POST /api/research`.
 */
export async function submitResearchContribution(
  payload: ResearchSubmissionInput,
  signal?: AbortSignal
): Promise<ResearchSubmissionResponse> {
  return postJson<ResearchSubmissionInput, ResearchSubmissionResponse>("/api/research", payload, {
    signal,
  });
}
