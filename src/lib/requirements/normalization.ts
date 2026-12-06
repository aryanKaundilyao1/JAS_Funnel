import { sha256Hex } from "@/lib/security/rate-limit";
import type { RequirementSubmissionInput } from "@/lib/validation/requirements";
import type { RequirementCategory } from "@/types/requirements";

export const DATA_PROVENANCE_LEVELS = [
  "SELF_REPORTED",
  "INTERNALLY_REVIEWED",
  "INDEPENDENTLY_VERIFIED",
] as const;

export type DataProvenance = (typeof DATA_PROVENANCE_LEVELS)[number];

export interface NormalizedContactFields {
  fullName: string;
  email: string;
  companyName: string;
  companyDomain: string | null;
  designation: string | null;
  phone: string | null;
  companyWebsite: string | null;
  industry: string | null;
  country: string | null;
  companySize: string | null;
}

export interface NormalizedRequirementFields {
  sourceToolId: string;
  toolVersion: string;
  submissionEntryPoint: "detailed_form" | "quick_enquiry";
  category: RequirementCategory;
  description: string;
  productsServices: string | null;
  targetCustomers: string | null;
  targetMarkets: string | null;
  budgetRange: string | null;
  budgetCurrency: string | null;
  purchaseTimeline: string | null;
  desiredOutcome: string | null;
  diagnosticSummary: Record<string, unknown> | null;
  campaignAttribution: Record<string, unknown> | null;
  partnerReferral: string | null;
}

export interface RequirementProvenance {
  contact: DataProvenance;
  requirement: DataProvenance;
  diagnosticSummary: DataProvenance | null;
  verificationStatus: DataProvenance;
}

export interface NormalizedRequirementRecord {
  userId: string | null;
  contact: NormalizedContactFields;
  requirement: NormalizedRequirementFields;
  provenance: RequirementProvenance;
  consents: RequirementSubmissionInput["consents"];
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizeOptionalText(value?: string | null): string | null {
  if (!value) {
    return null;
  }
  const normalized = normalizeWhitespace(value);
  return normalized.length > 0 ? normalized : null;
}

export function normalizeCompanyName(companyName: string): string {
  return normalizeWhitespace(companyName);
}

export function normalizeWebsiteUrl(website?: string | null): string | null {
  if (!website) {
    return null;
  }
  const trimmed = website.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function extractWebsiteDomain(website?: string | null): string | null {
  if (!website) {
    return null;
  }
  const trimmed = website.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    return hostname.startsWith("www.") ? hostname.slice(4) : hostname;
  } catch {
    return null;
  }
}

export function normalizePhone(phone?: string | null): string | null {
  if (!phone) {
    return null;
  }
  const cleaned = phone.trim().replace(/\s+/g, " ");
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeCountry(country?: string | null): string | null {
  return normalizeOptionalText(country);
}

export function normalizeIndustry(industry?: string | null): string | null {
  return normalizeOptionalText(industry);
}

/**
 * Normalizes a validated public requirement submission and explicitly tags
 * all submitted fields with `SELF_REPORTED` provenance.
 */
export function normalizeRequirementSubmission(
  input: RequirementSubmissionInput,
  options: { userId?: string | null } = {}
): NormalizedRequirementRecord {
  const normalizedWebsite = normalizeWebsiteUrl(input.companyWebsite);
  const hasDiagnosticSummary = Boolean(
    input.diagnosticSummary && input.consents.diagnosticAttachment
  );

  return {
    userId: options.userId ?? null,
    contact: {
      fullName: normalizeWhitespace(input.fullName),
      email: normalizeEmail(input.email),
      companyName: normalizeCompanyName(input.companyName),
      companyDomain: extractWebsiteDomain(normalizedWebsite),
      designation: normalizeOptionalText(input.designation),
      phone: normalizePhone(input.phone),
      companyWebsite: normalizedWebsite,
      industry: normalizeIndustry(input.industry),
      country: normalizeCountry(input.country),
      companySize: normalizeOptionalText(input.companySize),
    },
    requirement: {
      sourceToolId: input.sourceToolId.trim(),
      toolVersion: input.toolVersion.trim(),
      submissionEntryPoint: input.submissionEntryPoint ?? "detailed_form",
      category: input.requirementCategory,
      description: input.requirementDescription.trim(),
      productsServices: normalizeOptionalText(input.productsServices),
      targetCustomers: normalizeOptionalText(input.targetCustomers),
      targetMarkets: normalizeOptionalText(input.targetMarkets),
      budgetRange: normalizeOptionalText(input.budgetRange),
      budgetCurrency: input.budgetCurrency ?? null,
      purchaseTimeline: normalizeOptionalText(input.purchaseTimeline),
      desiredOutcome: normalizeOptionalText(input.desiredOutcome),
      diagnosticSummary: hasDiagnosticSummary
        ? (input.diagnosticSummary as unknown as Record<string, unknown>)
        : null,
      campaignAttribution: input.campaignAttribution
        ? (input.campaignAttribution as unknown as Record<string, unknown>)
        : null,
      partnerReferral: normalizeOptionalText(input.partnerReferral),
    },
    provenance: {
      contact: "SELF_REPORTED",
      requirement: "SELF_REPORTED",
      diagnosticSummary: hasDiagnosticSummary ? "SELF_REPORTED" : null,
      verificationStatus: "SELF_REPORTED",
    },
    consents: input.consents,
  };
}

/**
 * Computes a deterministic SHA-256 hash for duplicate-submission cooldown
 * and idempotency payload-conflict detection.
 */
export function computeSubmissionHash(normalized: NormalizedRequirementRecord): string {
  const canonicalPayload = {
    email: normalized.contact.email,
    companyName: normalized.contact.companyName.toLowerCase(),
    sourceToolId: normalized.requirement.sourceToolId,
    category: normalized.requirement.category,
    description: normalized.requirement.description.toLowerCase(),
    budgetRange: normalized.requirement.budgetRange ?? null,
    budgetCurrency: normalized.requirement.budgetCurrency ?? null,
    purchaseTimeline: normalized.requirement.purchaseTimeline ?? null,
    diagnosticSummary: normalized.requirement.diagnosticSummary ?? null,
  };
  return sha256Hex(JSON.stringify(canonicalPayload));
}
