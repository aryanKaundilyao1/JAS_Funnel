import { count, eq } from "drizzle-orm";
import { getDb, type DatabaseClient } from "@/lib/database/client";
import { businessRequirements, networkInterests, toolEvents } from "@/lib/database/schema";
import { requireOperatorContext, type OperatorContext } from "@/lib/internal/authorization";

export const SMALL_SAMPLE_THRESHOLD = 5;

export interface SuppressedSampleValue {
  suppressed: boolean;
  count: number | null;
  status: "AVAILABLE" | "SUPPRESSED_SMALL_SAMPLE";
}

/**
 * Suppresses aggregate counts below SMALL_SAMPLE_THRESHOLD (default 5)
 * to prevent small-sample inference or misleading metrics.
 */
export function suppressSmallSample(
  value: number,
  threshold: number = SMALL_SAMPLE_THRESHOLD
): SuppressedSampleValue {
  if (!Number.isFinite(value) || value < threshold) {
    return {
      suppressed: true,
      count: null,
      status: "SUPPRESSED_SMALL_SAMPLE",
    };
  }
  return {
    suppressed: false,
    count: Math.trunc(value),
    status: "AVAILABLE",
  };
}

export type AnalyticsUnavailableReason = "DATABASE_UNAVAILABLE" | "INSUFFICIENT_SAMPLE";

export interface UnavailableAnalyticsResult {
  status: "UNAVAILABLE";
  reason: AnalyticsUnavailableReason;
  threshold: number;
}

export interface ToolAnalyticsSummaryResult {
  status: "AVAILABLE";
  toolId?: string;
  totalEvents: number;
  byEventName: Record<string, SuppressedSampleValue>;
}

export interface CommercialDemandSummaryResult {
  status: "AVAILABLE";
  totalRequirements: number;
  byStatus: Record<string, SuppressedSampleValue>;
  byCategory: Record<string, SuppressedSampleValue>;
}

export interface NetworkGrowthSummaryResult {
  status: "AVAILABLE";
  totalRegistrations: number;
  byInterestType: Record<string, SuppressedSampleValue>;
  byStatus: Record<string, SuppressedSampleValue>;
}

/**
 * Aggregate tool usage summary (zero PII, zero raw calculator financials).
 * Returns UNAVAILABLE if DB is unconfigured or total sample < SMALL_SAMPLE_THRESHOLD.
 */
export async function getInternalToolAnalyticsSummary(
  operator: OperatorContext | null | undefined,
  options: { toolId?: string } = {},
  dbClient?: DatabaseClient | null
): Promise<ToolAnalyticsSummaryResult | UnavailableAnalyticsResult> {
  requireOperatorContext(operator);

  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    return {
      status: "UNAVAILABLE",
      reason: "DATABASE_UNAVAILABLE",
      threshold: SMALL_SAMPLE_THRESHOLD,
    };
  }

  const baseQuery = db
    .select({
      eventName: toolEvents.eventName,
      total: count(),
    })
    .from(toolEvents);

  const rows = options.toolId
    ? await baseQuery.where(eq(toolEvents.toolId, options.toolId)).groupBy(toolEvents.eventName)
    : await baseQuery.groupBy(toolEvents.eventName);

  const totalEvents = rows.reduce((sum, row) => sum + Number(row.total ?? 0), 0);
  if (totalEvents < SMALL_SAMPLE_THRESHOLD) {
    return {
      status: "UNAVAILABLE",
      reason: "INSUFFICIENT_SAMPLE",
      threshold: SMALL_SAMPLE_THRESHOLD,
    };
  }

  const byEventName: Record<string, SuppressedSampleValue> = {};
  for (const row of rows) {
    byEventName[row.eventName] = suppressSmallSample(Number(row.total ?? 0));
  }

  return {
    status: "AVAILABLE",
    toolId: options.toolId,
    totalEvents,
    byEventName,
  };
}

/**
 * Aggregate commercial requirement demand summary by status and category.
 * Returns UNAVAILABLE if DB is unconfigured or total sample < SMALL_SAMPLE_THRESHOLD.
 */
export async function getCommercialDemandSummary(
  operator: OperatorContext | null | undefined,
  dbClient?: DatabaseClient | null
): Promise<CommercialDemandSummaryResult | UnavailableAnalyticsResult> {
  requireOperatorContext(operator);

  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    return {
      status: "UNAVAILABLE",
      reason: "DATABASE_UNAVAILABLE",
      threshold: SMALL_SAMPLE_THRESHOLD,
    };
  }

  const [statusRows, categoryRows] = await Promise.all([
    db
      .select({ status: businessRequirements.status, total: count() })
      .from(businessRequirements)
      .groupBy(businessRequirements.status),
    db
      .select({ category: businessRequirements.category, total: count() })
      .from(businessRequirements)
      .groupBy(businessRequirements.category),
  ]);

  const totalRequirements = statusRows.reduce((sum, row) => sum + Number(row.total ?? 0), 0);
  if (totalRequirements < SMALL_SAMPLE_THRESHOLD) {
    return {
      status: "UNAVAILABLE",
      reason: "INSUFFICIENT_SAMPLE",
      threshold: SMALL_SAMPLE_THRESHOLD,
    };
  }

  const byStatus: Record<string, SuppressedSampleValue> = {};
  for (const row of statusRows) {
    byStatus[row.status] = suppressSmallSample(Number(row.total ?? 0));
  }

  const byCategory: Record<string, SuppressedSampleValue> = {};
  for (const row of categoryRows) {
    byCategory[row.category] = suppressSmallSample(Number(row.total ?? 0));
  }

  return {
    status: "AVAILABLE",
    totalRequirements,
    byStatus,
    byCategory,
  };
}

/**
 * Aggregate network growth summary by interest type and review status.
 * Returns UNAVAILABLE if DB is unconfigured or total sample < SMALL_SAMPLE_THRESHOLD.
 */
export async function getNetworkGrowthSummary(
  operator: OperatorContext | null | undefined,
  dbClient?: DatabaseClient | null
): Promise<NetworkGrowthSummaryResult | UnavailableAnalyticsResult> {
  requireOperatorContext(operator);

  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    return {
      status: "UNAVAILABLE",
      reason: "DATABASE_UNAVAILABLE",
      threshold: SMALL_SAMPLE_THRESHOLD,
    };
  }

  const [typeRows, statusRows] = await Promise.all([
    db
      .select({ interestType: networkInterests.interestType, total: count() })
      .from(networkInterests)
      .groupBy(networkInterests.interestType),
    db
      .select({ status: networkInterests.status, total: count() })
      .from(networkInterests)
      .groupBy(networkInterests.status),
  ]);

  const totalRegistrations = typeRows.reduce((sum, row) => sum + Number(row.total ?? 0), 0);
  if (totalRegistrations < SMALL_SAMPLE_THRESHOLD) {
    return {
      status: "UNAVAILABLE",
      reason: "INSUFFICIENT_SAMPLE",
      threshold: SMALL_SAMPLE_THRESHOLD,
    };
  }

  const byInterestType: Record<string, SuppressedSampleValue> = {};
  for (const row of typeRows) {
    byInterestType[row.interestType] = suppressSmallSample(Number(row.total ?? 0));
  }

  const byStatus: Record<string, SuppressedSampleValue> = {};
  for (const row of statusRows) {
    byStatus[row.status] = suppressSmallSample(Number(row.total ?? 0));
  }

  return {
    status: "AVAILABLE",
    totalRegistrations,
    byInterestType,
    byStatus,
  };
}
