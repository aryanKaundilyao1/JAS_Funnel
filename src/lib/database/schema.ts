import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * 3.1 tool_registry — Catalog of JAS Tools (JAS-TOOL-001, upcoming tools)
 */
export const toolRegistry = pgTable("tool_registry", {
  id: varchar("id", { length: 32 }).primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  version: varchar("version", { length: 24 }).notNull(),
  status: varchar("status", { length: 24 }).notNull(), // LIVE | COMING_SOON | ARCHIVED
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 3.2 business_contacts — Identifiable contact records (restricted; no public read endpoints)
 */
export const businessContacts = pgTable(
  "business_contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    companyName: varchar("company_name", { length: 200 }).notNull(),
    designation: varchar("designation", { length: 120 }),
    phone: varchar("phone", { length: 40 }),
    companyWebsite: varchar("company_website", { length: 255 }),
    industry: varchar("industry", { length: 100 }),
    country: varchar("country", { length: 100 }),
    companySize: varchar("company_size", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_business_contacts_email").on(table.email)]
);

/**
 * 3.3 business_requirements — First-party commercial requirements (Highest Priority)
 */
export const businessRequirements = pgTable(
  "business_requirements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: varchar("reference_code", { length: 32 }).notNull().unique(),
    contactId: uuid("contact_id")
      .notNull()
      .references(() => businessContacts.id, { onDelete: "restrict" }),
    userId: uuid("user_id").references(() => toolkitUsers.id, { onDelete: "set null" }),
    sourceToolId: varchar("source_tool_id", { length: 32 })
      .notNull()
      .references(() => toolRegistry.id, { onDelete: "restrict" }),
    toolVersion: varchar("tool_version", { length: 24 }).notNull(),
    submissionEntryPoint: varchar("submission_entry_point", { length: 32 }),
    category: varchar("category", { length: 64 }).notNull(),
    description: text("description").notNull(),
    productsServices: text("products_services"),
    targetCustomers: text("target_customers"),
    targetMarkets: text("target_markets"),
    budgetRange: varchar("budget_range", { length: 64 }),
    budgetCurrency: varchar("budget_currency", { length: 10 }),
    purchaseTimeline: varchar("purchase_timeline", { length: 64 }),
    desiredOutcome: text("desired_outcome"),
    diagnosticSummary: jsonb("diagnostic_summary").$type<Record<string, unknown> | null>(),
    campaignAttribution: jsonb("campaign_attribution").$type<Record<string, unknown> | null>(),
    partnerReferral: varchar("partner_referral", { length: 120 }),
    idempotencyKey: varchar("idempotency_key", { length: 128 }),
    submissionHash: varchar("submission_hash", { length: 64 }),
    status: varchar("status", { length: 32 }).notNull().default("PENDING_VERIFICATION"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_business_requirements_contact_id").on(table.contactId),
    index("idx_business_requirements_user_id").on(table.userId),
    index("idx_business_requirements_status").on(table.status),
    index("idx_business_requirements_entry_point").on(table.submissionEntryPoint),
    index("idx_business_requirements_submission_hash").on(table.submissionHash),
    index("idx_business_requirements_created_at").on(table.createdAt),
  ]
);

/**
 * 3.4 network_interests — Contributor & Service-Provider Network registrations
 */
export const networkInterests = pgTable(
  "network_interests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: varchar("reference_code", { length: 32 }).unique(),
    contactId: uuid("contact_id")
      .notNull()
      .references(() => businessContacts.id, { onDelete: "restrict" }),
    interestType: varchar("interest_type", { length: 32 }).notNull(), // COMMUNITY | CONTRIBUTOR | SERVICE_PROVIDER
    linkedinUrl: varchar("linkedin_url", { length: 255 }),
    expertiseIndustries: jsonb("expertise_industries").$type<string[]>().default([]).notNull(),
    geographicCoverage: jsonb("geographic_coverage").$type<string[]>().default([]).notNull(),
    opportunityCategories: jsonb("opportunity_categories").$type<string[]>().default([]).notNull(),
    capabilitiesSummary: text("capabilities_summary"),
    contributionPreferences: text("contribution_preferences"),
    preferredCustomerTypes: text("preferred_customer_types"),
    targetMarkets: text("target_markets"),
    minEngagementValue: varchar("min_engagement_value", { length: 64 }),
    commercialPreferences: text("commercial_preferences"),
    submissionHash: varchar("submission_hash", { length: 64 }),
    status: varchar("status", { length: 32 }).notNull().default("REGISTERED"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_network_interests_contact_id").on(table.contactId),
    index("idx_network_interests_type").on(table.interestType),
    index("idx_network_interests_submission_hash").on(table.submissionHash),
  ]
);

/**
 * 3.5 consent_records — Immutable audit log of explicit, non-preselected permissions
 */
export const consentRecords = pgTable(
  "consent_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contactId: uuid("contact_id").references(() => businessContacts.id, { onDelete: "restrict" }),
    userId: uuid("user_id").references(() => toolkitUsers.id, { onDelete: "set null" }),
    requirementId: uuid("requirement_id").references(() => businessRequirements.id, {
      onDelete: "set null",
    }),
    purpose: varchar("purpose", { length: 64 }).notNull(),
    granted: boolean("granted").notNull(),
    noticeVersion: varchar("notice_version", { length: 32 }).notNull(),
    sourceToolId: varchar("source_tool_id", { length: 32 }),
    grantedAt: timestamp("granted_at", { withTimezone: true }).defaultNow().notNull(),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
  },
  (table) => [
    index("idx_consent_records_contact_id").on(table.contactId),
    index("idx_consent_records_user_id").on(table.userId),
    index("idx_consent_records_requirement_id").on(table.requirementId),
  ]
);

/**
 * 3.6 tool_events — Privacy-aware usage analytics (zero PII / raw calculator financials)
 */
export const toolEvents = pgTable(
  "tool_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    toolId: varchar("tool_id", { length: 32 })
      .notNull()
      .references(() => toolRegistry.id, { onDelete: "restrict" }),
    eventName: varchar("event_name", { length: 64 }).notNull(),
    sessionNonce: varchar("session_nonce", { length: 64 }),
    attribution: jsonb("attribution").$type<Record<string, unknown> | null>(),
    metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_tool_events_tool_id_event_name").on(table.toolId, table.eventName),
    index("idx_tool_events_created_at").on(table.createdAt),
  ]
);

/**
 * 3.7 research_contributions — Optional categorized, banded market intelligence
 * Privacy constraint: No contact_id or requirement_id foreign key.
 */
export const researchContributions = pgTable(
  "research_contributions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    toolId: varchar("tool_id", { length: 32 })
      .notNull()
      .references(() => toolRegistry.id, { onDelete: "restrict" }),
    toolVersion: varchar("tool_version", { length: 24 }),
    currency: varchar("currency", { length: 10 }),
    industry: varchar("industry", { length: 100 }),
    companySizeBand: varchar("company_size_band", { length: 32 }),
    market: varchar("market", { length: 100 }),
    dealValueBand: varchar("deal_value_band", { length: 32 }),
    revenueGapBand: varchar("revenue_gap_band", { length: 32 }),
    meetingVolumeBand: varchar("meeting_volume_band", { length: 32 }),
    qualificationRateBand: varchar("qualification_rate_band", { length: 32 }),
    winRateBand: varchar("win_rate_band", { length: 32 }),
    salesTeamSizeBand: varchar("sales_team_size_band", { length: 32 }),
    primaryBottleneck: varchar("primary_bottleneck", { length: 64 }),
    noticeVersion: varchar("notice_version", { length: 32 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_research_contributions_tool_id").on(table.toolId)]
);

/**
 * 3.8 requirement_reviews — Internal verification & outcome tracking
 */
export const requirementReviews = pgTable(
  "requirement_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requirementId: uuid("requirement_id")
      .notNull()
      .references(() => businessRequirements.id, { onDelete: "cascade" }),
    reviewerRef: varchar("reviewer_ref", { length: 120 }).notNull(),
    previousStatus: varchar("previous_status", { length: 32 }).notNull(),
    newStatus: varchar("new_status", { length: 32 }).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_requirement_reviews_requirement_id").on(table.requirementId)]
);

/**
 * 3.9 rate_limit_buckets — Distributed PostgreSQL rate-limiting buckets
 */
export const rateLimitBuckets = pgTable(
  "rate_limit_buckets",
  {
    bucketKey: varchar("bucket_key", { length: 128 }).primaryKey(),
    requestCount: integer("request_count").notNull(),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_rate_limit_buckets_reset_at").on(table.resetAt)]
);

/**
 * 3.10 toolkit_users — Shared JAS Tools visitor accounts (provider-linked)
 */
export const toolkitUsers = pgTable(
  "toolkit_users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authProvider: varchar("auth_provider", { length: 32 }).notNull(),
    providerUserId: varchar("provider_user_id", { length: 128 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    accountStatus: varchar("account_status", { length: 32 })
      .default("PROFILE_INCOMPLETE")
      .notNull(),
    profileCompleted: boolean("profile_completed").default(false).notNull(),
    staffRole: varchar("staff_role", { length: 32 }).default("NONE").notNull(),
    lastAuthenticatedAt: timestamp("last_authenticated_at", { withTimezone: true }),
    lastActiveAt: timestamp("last_active_at", { withTimezone: true }),
    deletionRequestedAt: timestamp("deletion_requested_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_toolkit_users_provider_id").on(table.authProvider, table.providerUserId),
    index("idx_toolkit_users_email").on(table.email),
    index("idx_toolkit_users_status").on(table.accountStatus),
    index("idx_toolkit_users_created_at").on(table.createdAt),
  ]
);

/**
 * 3.11 toolkit_user_profiles — Professional onboarding profile for registered visitors
 */
export const toolkitUserProfiles = pgTable("toolkit_user_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => toolkitUsers.id, { onDelete: "cascade" }),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  companyName: varchar("company_name", { length: 200 }).notNull(),
  designation: varchar("designation", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 40 }),
  country: varchar("country", { length: 100 }),
  industry: varchar("industry", { length: 100 }),
  termsAcceptedVersion: varchar("terms_accepted_version", { length: 32 }).notNull(),
  termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }).notNull(),
  privacyAcknowledgedVersion: varchar("privacy_acknowledged_version", { length: 32 }).notNull(),
  privacyAcknowledgedAt: timestamp("privacy_acknowledged_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 3.12 toolkit_user_activities — Limited, disclosed authenticated activity records
 */
export const toolkitUserActivities = pgTable(
  "toolkit_user_activities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => toolkitUsers.id, { onDelete: "cascade" }),
    toolId: varchar("tool_id", { length: 32 })
      .notNull()
      .references(() => toolRegistry.id, { onDelete: "restrict" }),
    activityType: varchar("activity_type", { length: 48 }).notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_toolkit_user_activities_user_created").on(table.userId, table.createdAt),
    index("idx_toolkit_user_activities_tool_type").on(table.toolId, table.activityType),
  ]
);
