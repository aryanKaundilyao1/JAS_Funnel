import type { DatabaseClient } from "@/lib/database/client";
import { networkInterestSchema, type NetworkInterestInput } from "@/lib/validation/network";
import {
  DatabaseUnavailableError,
  DuplicateSubmissionError,
  persistNetworkInterest,
  type NetworkInterestRegistrationResult,
} from "./repository";

export { DatabaseUnavailableError, DuplicateSubmissionError };
export type { NetworkInterestRegistrationResult };

/**
 * Validates and registers a COMMUNITY, CONTRIBUTOR, or SERVICE_PROVIDER interest.
 */
export async function registerNetworkInterest(
  rawInput: NetworkInterestInput,
  dbClient?: DatabaseClient | null
): Promise<NetworkInterestRegistrationResult> {
  const validated = networkInterestSchema.parse(rawInput);
  return persistNetworkInterest(validated, dbClient);
}
