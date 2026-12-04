export const REQUIREMENT_CATEGORIES = [
  "Customer acquisition",
  "Lead generation",
  "Qualified meeting generation",
  "Marketing services",
  "CRM and sales software",
  "Software development",
  "Recruitment",
  "Suppliers and procurement",
  "Business partnerships",
  "Business consulting",
  "Funding connections",
  "Other commercial requirements",
] as const;

export type RequirementCategory = (typeof REQUIREMENT_CATEGORIES)[number];

export const REQUIREMENT_STATUSES = [
  "PENDING_VERIFICATION",
  "NEEDS_INFORMATION",
  "VERIFIED",
  "DUPLICATE",
  "REJECTED",
  "QUALIFIED",
  "MATCHING_APPROVED",
  "INTRODUCTION_MADE",
  "CONVERTED",
  "WITHDRAWN",
  "CLOSED",
] as const;

export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number];

export interface BusinessContact {
  id: string;
  fullName: string;
  email: string;
  companyName: string;
  designation?: string | null;
  phone?: string | null;
  companyWebsite?: string | null;
  industry?: string | null;
  country?: string | null;
  companySize?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessRequirement {
  id: string;
  referenceCode: string;
  contactId: string;
  sourceToolId: string;
  toolVersion: string;
  category: RequirementCategory;
  description: string;
  productsServices?: string | null;
  targetCustomers?: string | null;
  targetMarkets?: string | null;
  budgetRange?: string | null;
  budgetCurrency?: string | null;
  purchaseTimeline?: string | null;
  desiredOutcome?: string | null;
  diagnosticSummary?: Record<string, unknown> | null;
  campaignAttribution?: Record<string, unknown> | null;
  partnerReferral?: string | null;
  submissionHash?: string | null;
  status: RequirementStatus;
  createdAt: string;
  updatedAt: string;
}
