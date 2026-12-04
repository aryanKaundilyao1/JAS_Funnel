import { getDb, type DatabaseClient } from "@/lib/database/client";
import { researchContributions } from "@/lib/database/schema";
import { DatabaseUnavailableError } from "@/lib/network/repository";
import { getToolById } from "@/lib/tools/registry";
import { researchSubmissionSchema, type ResearchSubmissionInput } from "@/lib/validation/research";

export { DatabaseUnavailableError };

export class InvalidToolError extends Error {
  constructor(toolId: string) {
    super(`Unknown or unregistered toolId: ${toolId}`);
    this.name = "InvalidToolError";
  }
}

export class ResearchPrivacyViolationError extends Error {
  constructor(message = "Research contributions must not contain PII or raw financial values.") {
    super(message);
    this.name = "ResearchPrivacyViolationError";
  }
}

export interface ResearchContributionResult {
  id: string;
  toolId: string;
  status: "RECORDED";
  createdAt: string;
}

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

function assertNoEmbeddedEmail(input: ResearchSubmissionInput): void {
  const stringValues = [
    input.industry,
    input.companySizeBand,
    input.market,
    input.dealValueBand,
    input.revenueGapBand,
    input.meetingVolumeBand,
    input.qualificationRateBand,
    input.winRateBand,
    input.salesTeamSizeBand,
    input.primaryBottleneck,
  ];

  for (const value of stringValues) {
    if (value && EMAIL_PATTERN.test(value)) {
      throw new ResearchPrivacyViolationError();
    }
  }
}

/**
 * Validates and persists a voluntary, banded research contribution.
 * Privacy invariant: never stores contactId, requirementId, PII, or raw financials.
 */
export async function submitResearchContribution(
  rawInput: ResearchSubmissionInput,
  dbClient?: DatabaseClient | null
): Promise<ResearchContributionResult> {
  const validated = researchSubmissionSchema.parse(rawInput);

  assertNoEmbeddedEmail(validated);

  const tool = getToolById(validated.toolId);
  if (!tool) {
    throw new InvalidToolError(validated.toolId);
  }

  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const inserted = await db
    .insert(researchContributions)
    .values({
      toolId: validated.toolId,
      toolVersion: validated.toolVersion ?? tool.version,
      currency: validated.currency ?? null,
      industry: validated.industry ?? null,
      companySizeBand: validated.companySizeBand ?? null,
      market: validated.market ?? null,
      dealValueBand: validated.dealValueBand ?? null,
      revenueGapBand: validated.revenueGapBand ?? null,
      meetingVolumeBand: validated.meetingVolumeBand ?? null,
      qualificationRateBand: validated.qualificationRateBand ?? null,
      winRateBand: validated.winRateBand ?? null,
      salesTeamSizeBand: validated.salesTeamSizeBand ?? null,
      primaryBottleneck: validated.primaryBottleneck ?? null,
      noticeVersion: validated.noticeVersion,
    })
    .returning({
      id: researchContributions.id,
      toolId: researchContributions.toolId,
      createdAt: researchContributions.createdAt,
    });

  const record = inserted[0];
  if (!record) {
    throw new Error("Failed to persist research contribution.");
  }

  return {
    id: record.id,
    toolId: record.toolId,
    status: "RECORDED",
    createdAt:
      record.createdAt instanceof Date ? record.createdAt.toISOString() : String(record.createdAt),
  };
}
