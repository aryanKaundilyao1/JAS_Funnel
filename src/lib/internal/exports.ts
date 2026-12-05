import { desc, eq } from "drizzle-orm";
import { getDb, type DatabaseClient } from "@/lib/database/client";
import {
  businessContacts,
  businessRequirements,
  networkInterests,
  researchContributions,
} from "@/lib/database/schema";
import { requireOperatorContext, type OperatorContext } from "@/lib/internal/authorization";
import { DatabaseUnavailableError } from "@/lib/requirements/service";

export type ExportFormat = "json" | "csv";

export interface ExportOptions {
  format?: ExportFormat;
  limit?: number;
  offset?: number;
}

const MAX_EXPORT_LIMIT = 500;
const DEFAULT_EXPORT_LIMIT = 100;

function normalizeExportBounds(options: ExportOptions = {}) {
  const rawLimit =
    typeof options.limit === "number" && Number.isFinite(options.limit)
      ? Math.trunc(options.limit)
      : DEFAULT_EXPORT_LIMIT;
  const rawOffset =
    typeof options.offset === "number" && Number.isFinite(options.offset)
      ? Math.trunc(options.offset)
      : 0;

  return {
    format: options.format ?? "json",
    limit: Math.min(Math.max(1, rawLimit), MAX_EXPORT_LIMIT),
    offset: Math.max(0, rawOffset),
  };
}

export const REQUIREMENT_EXPORT_ALLOWLIST = [
  "referenceCode",
  "sourceToolId",
  "toolVersion",
  "submissionEntryPoint",
  "category",
  "status",
  "description",
  "productsServices",
  "targetCustomers",
  "targetMarkets",
  "budgetRange",
  "budgetCurrency",
  "purchaseTimeline",
  "desiredOutcome",
  "companyName",
  "contactName",
  "contactEmail",
  "contactPhone",
  "industry",
  "country",
  "createdAt",
] as const;

export const NETWORK_EXPORT_ALLOWLIST = [
  "referenceCode",
  "interestType",
  "status",
  "linkedinUrl",
  "expertiseIndustries",
  "geographicCoverage",
  "opportunityCategories",
  "capabilitiesSummary",
  "targetMarkets",
  "minEngagementValue",
  "companyName",
  "contactName",
  "contactEmail",
  "createdAt",
] as const;

/**
 * Strictly separated research export allowlist: zero identifiable contact
 * fields, zero emails, zero company names, zero requirement IDs.
 */
export const RESEARCH_EXPORT_ALLOWLIST = [
  "id",
  "toolId",
  "toolVersion",
  "currency",
  "industry",
  "companySizeBand",
  "market",
  "dealValueBand",
  "revenueGapBand",
  "meetingVolumeBand",
  "qualificationRateBand",
  "winRateBand",
  "salesTeamSizeBand",
  "primaryBottleneck",
  "noticeVersion",
  "createdAt",
] as const;

const FORMULA_TRIGGER_CHARS = new Set(["=", "+", "-", "@", "\t", "\r"]);

function stringifyCellValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join("; ");
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

/**
 * Neutralizes spreadsheet formula injection by prefixing leading '=', '+', '-',
 * '@', '\t', or '\r' with a single quote, then applies RFC 4180 CSV quoting.
 */
export function sanitizeCsvCell(value: unknown): string {
  let str = stringifyCellValue(value);

  if (str.length > 0 && FORMULA_TRIGGER_CHARS.has(str[0]!)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serializes allowlisted rows to CSV using formula-injection neutralization.
 */
export function serializeRowsToCsv<T extends Record<string, unknown>>(
  headers: readonly string[],
  rows: readonly T[]
): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(",");
  const dataLines = rows.map((row) =>
    headers.map((header) => sanitizeCsvCell(row[header])).join(",")
  );
  return [headerLine, ...dataLines].join("\n");
}

function pickAllowlistedFields<T extends Record<string, unknown>>(
  row: T,
  allowlist: readonly string[]
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const key of allowlist) {
    const val = row[key];
    result[key] = val instanceof Date ? val.toISOString() : (val ?? null);
  }
  return result;
}

export interface ExportResult {
  format: ExportFormat;
  rowCount: number;
  limit: number;
  offset: number;
  fields: readonly string[];
  data: Record<string, unknown>[] | string;
}

/**
 * Authorized bounded export of business requirements with explicit field allowlist.
 */
export async function exportRequirementsData(
  operator: OperatorContext | null | undefined,
  options: ExportOptions = {},
  dbClient?: DatabaseClient | null
): Promise<ExportResult> {
  requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"]);
  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const bounds = normalizeExportBounds(options);

  const rows = await db
    .select({
      referenceCode: businessRequirements.referenceCode,
      sourceToolId: businessRequirements.sourceToolId,
      toolVersion: businessRequirements.toolVersion,
      submissionEntryPoint: businessRequirements.submissionEntryPoint,
      category: businessRequirements.category,
      status: businessRequirements.status,
      description: businessRequirements.description,
      productsServices: businessRequirements.productsServices,
      targetCustomers: businessRequirements.targetCustomers,
      targetMarkets: businessRequirements.targetMarkets,
      budgetRange: businessRequirements.budgetRange,
      budgetCurrency: businessRequirements.budgetCurrency,
      purchaseTimeline: businessRequirements.purchaseTimeline,
      desiredOutcome: businessRequirements.desiredOutcome,
      companyName: businessContacts.companyName,
      contactName: businessContacts.fullName,
      contactEmail: businessContacts.email,
      contactPhone: businessContacts.phone,
      industry: businessContacts.industry,
      country: businessContacts.country,
      createdAt: businessRequirements.createdAt,
    })
    .from(businessRequirements)
    .innerJoin(businessContacts, eq(businessRequirements.contactId, businessContacts.id))
    .orderBy(desc(businessRequirements.createdAt))
    .limit(bounds.limit)
    .offset(bounds.offset);

  const sanitizedRows = rows.map((row) =>
    pickAllowlistedFields(row as Record<string, unknown>, REQUIREMENT_EXPORT_ALLOWLIST)
  );

  return {
    format: bounds.format,
    rowCount: sanitizedRows.length,
    limit: bounds.limit,
    offset: bounds.offset,
    fields: REQUIREMENT_EXPORT_ALLOWLIST,
    data:
      bounds.format === "csv"
        ? serializeRowsToCsv(REQUIREMENT_EXPORT_ALLOWLIST, sanitizedRows)
        : sanitizedRows,
  };
}

/**
 * Authorized bounded export of network interests with explicit field allowlist.
 */
export async function exportNetworkInterestsData(
  operator: OperatorContext | null | undefined,
  options: ExportOptions = {},
  dbClient?: DatabaseClient | null
): Promise<ExportResult> {
  requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"]);
  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const bounds = normalizeExportBounds(options);

  const rows = await db
    .select({
      referenceCode: networkInterests.referenceCode,
      interestType: networkInterests.interestType,
      status: networkInterests.status,
      linkedinUrl: networkInterests.linkedinUrl,
      expertiseIndustries: networkInterests.expertiseIndustries,
      geographicCoverage: networkInterests.geographicCoverage,
      opportunityCategories: networkInterests.opportunityCategories,
      capabilitiesSummary: networkInterests.capabilitiesSummary,
      targetMarkets: networkInterests.targetMarkets,
      minEngagementValue: networkInterests.minEngagementValue,
      companyName: businessContacts.companyName,
      contactName: businessContacts.fullName,
      contactEmail: businessContacts.email,
      createdAt: networkInterests.createdAt,
    })
    .from(networkInterests)
    .innerJoin(businessContacts, eq(networkInterests.contactId, businessContacts.id))
    .orderBy(desc(networkInterests.createdAt))
    .limit(bounds.limit)
    .offset(bounds.offset);

  const sanitizedRows = rows.map((row) =>
    pickAllowlistedFields(row as Record<string, unknown>, NETWORK_EXPORT_ALLOWLIST)
  );

  return {
    format: bounds.format,
    rowCount: sanitizedRows.length,
    limit: bounds.limit,
    offset: bounds.offset,
    fields: NETWORK_EXPORT_ALLOWLIST,
    data:
      bounds.format === "csv"
        ? serializeRowsToCsv(NETWORK_EXPORT_ALLOWLIST, sanitizedRows)
        : sanitizedRows,
  };
}

/**
 * Authorized bounded export of anonymized, banded research contributions.
 * Strictly separated from identifiable contacts and commercial requirements.
 */
export async function exportResearchData(
  operator: OperatorContext | null | undefined,
  options: ExportOptions = {},
  dbClient?: DatabaseClient | null
): Promise<ExportResult> {
  requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"]);
  const db = dbClient === undefined ? getDb() : dbClient;
  if (!db) {
    throw new DatabaseUnavailableError();
  }

  const bounds = normalizeExportBounds(options);

  const rows = await db
    .select({
      id: researchContributions.id,
      toolId: researchContributions.toolId,
      toolVersion: researchContributions.toolVersion,
      currency: researchContributions.currency,
      industry: researchContributions.industry,
      companySizeBand: researchContributions.companySizeBand,
      market: researchContributions.market,
      dealValueBand: researchContributions.dealValueBand,
      revenueGapBand: researchContributions.revenueGapBand,
      meetingVolumeBand: researchContributions.meetingVolumeBand,
      qualificationRateBand: researchContributions.qualificationRateBand,
      winRateBand: researchContributions.winRateBand,
      salesTeamSizeBand: researchContributions.salesTeamSizeBand,
      primaryBottleneck: researchContributions.primaryBottleneck,
      noticeVersion: researchContributions.noticeVersion,
      createdAt: researchContributions.createdAt,
    })
    .from(researchContributions)
    .orderBy(desc(researchContributions.createdAt))
    .limit(bounds.limit)
    .offset(bounds.offset);

  const sanitizedRows = rows.map((row) =>
    pickAllowlistedFields(row as Record<string, unknown>, RESEARCH_EXPORT_ALLOWLIST)
  );

  return {
    format: bounds.format,
    rowCount: sanitizedRows.length,
    limit: bounds.limit,
    offset: bounds.offset,
    fields: RESEARCH_EXPORT_ALLOWLIST,
    data:
      bounds.format === "csv"
        ? serializeRowsToCsv(RESEARCH_EXPORT_ALLOWLIST, sanitizedRows)
        : sanitizedRows,
  };
}
