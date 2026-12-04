import { getDb, type DatabaseClient } from "@/lib/database/client";
import { toolEvents } from "@/lib/database/schema";
import { DatabaseUnavailableError } from "@/lib/network/repository";
import { getToolById } from "@/lib/tools/registry";
import { analyticsEventSchema, type AnalyticsEventInput } from "@/lib/validation/analytics";
import type { AnalyticsEventName } from "@/types/analytics";
import { containsForbiddenAnalyticsData, isAllowedAnalyticsEvent } from "./event-allowlist";

export { DatabaseUnavailableError };

export class InvalidToolError extends Error {
  constructor(toolId: string) {
    super(`Unknown or unregistered toolId: ${toolId}`);
    this.name = "InvalidToolError";
  }
}

export class AnalyticsPrivacyViolationError extends Error {
  constructor(message = "Analytics events must not contain PII or raw calculator financials.") {
    super(message);
    this.name = "AnalyticsPrivacyViolationError";
  }
}

export interface AnalyticsEventRecordResult {
  id: string;
  toolId: string;
  eventName: AnalyticsEventName;
  status: "RECORDED";
  createdAt: string;
}

/**
 * Validates an allowlisted analytics event, verifies tool registration,
 * rejects any PII or raw calculator inputs, and persists to `tool_events`.
 */
export async function recordAnalyticsEvent(
  rawInput: AnalyticsEventInput,
  dbClient?: DatabaseClient | null
): Promise<AnalyticsEventRecordResult> {
  const validated = analyticsEventSchema.parse(rawInput);

  if (!isAllowedAnalyticsEvent(validated.eventName)) {
    throw new AnalyticsPrivacyViolationError(`Unsupported analytics event: ${validated.eventName}`);
  }

  if (containsForbiddenAnalyticsData(validated)) {
    throw new AnalyticsPrivacyViolationError();
  }

  const tool = getToolById(validated.toolId);
  if (!tool) {
    throw new InvalidToolError(validated.toolId);
  }

  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const inserted = await db
    .insert(toolEvents)
    .values({
      toolId: validated.toolId,
      eventName: validated.eventName,
      sessionNonce: validated.sessionNonce ?? null,
      attribution: validated.attribution ?? null,
      metadata: validated.metadata ?? null,
    })
    .returning({
      id: toolEvents.id,
      toolId: toolEvents.toolId,
      eventName: toolEvents.eventName,
      createdAt: toolEvents.createdAt,
    });

  const record = inserted[0];
  if (!record) {
    throw new Error("Failed to persist analytics event.");
  }

  return {
    id: record.id,
    toolId: record.toolId,
    eventName: record.eventName as AnalyticsEventName,
    status: "RECORDED",
    createdAt:
      record.createdAt instanceof Date ? record.createdAt.toISOString() : String(record.createdAt),
  };
}
