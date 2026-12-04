export const NETWORK_INTEREST_TYPES = ["COMMUNITY", "CONTRIBUTOR", "SERVICE_PROVIDER"] as const;

export type NetworkInterestType = (typeof NETWORK_INTEREST_TYPES)[number];

export const NETWORK_INTEREST_STATUSES = [
  "REGISTERED",
  "REVIEWED",
  "APPROVED",
  "ARCHIVED",
] as const;

export type NetworkInterestStatus = (typeof NETWORK_INTEREST_STATUSES)[number];

export interface NetworkInterest {
  id: string;
  referenceCode: string;
  contactId: string;
  interestType: NetworkInterestType;
  linkedinUrl?: string | null;
  expertiseIndustries: string[];
  geographicCoverage: string[];
  opportunityCategories: string[];
  capabilitiesSummary?: string | null;
  contributionPreferences?: string | null;
  preferredCustomerTypes?: string | null;
  targetMarkets?: string | null;
  minEngagementValue?: string | null;
  commercialPreferences?: string | null;
  status: NetworkInterestStatus;
  createdAt: string;
}
