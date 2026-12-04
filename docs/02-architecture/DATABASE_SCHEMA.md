# Database Schema — JAS Funnel

## 1. Purpose

Define the proposed PostgreSQL logical schema, entity relationships, indexes, retention notes, and transaction boundaries (`JF-DATA-001`, `JF-REQ-001`).

Related: [API_CONTRACTS.md](API_CONTRACTS.md) | [PRIVACY_AND_CONSENT.md](../04-data/PRIVACY_AND_CONSENT.md) | [JAS_INTEGRATION.md](../04-data/JAS_INTEGRATION.md)

> **Phase 4 Backend Status:**
>
> - **Implemented & Unit-Verified:** Drizzle ORM schema (`src/lib/database/schema.ts`), client (`src/lib/database/client.ts`), initial migration (`database/migrations/0001_initial_schema.sql`), Phase 3A additive migration (`database/migrations/0002_phase3a_idempotency_and_indexes.sql`), and migration/check scripts (`scripts/db-check.mjs`, `scripts/db-migrate.mjs` with `--strict` and `--status` modes, verified by `src/tests/unit/db-scripts-and-schema.test.ts`).
> - **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):** Migration execution (`pnpm db:migrate`), status (`pnpm db:status`), `pnpm db:check:strict` (exits `1` when `DATABASE_URL` is unset), and live DB integration tests (`src/tests/integration/{requirements,network,research,analytics}-db.test.ts` — 4 files / 9 tests skipped when `DATABASE_URL` is unset) remain `UNVERIFIED` until a live PostgreSQL `DATABASE_URL` is provisioned.
> - **Local macOS Homebrew Setup:**
>   1. `brew install postgresql@17`
>   2. `brew services start postgresql@17`
>   3. `createdb jas_funnel_dev`
>   4. Set `DATABASE_URL="postgresql://localhost:5432/jas_funnel_dev"` in `.env.local`, then run `pnpm db:check:strict && pnpm db:migrate && pnpm test`.
> - **Blocked / Deferred:** Existing JAS production tables (`organizations`, `contacts`, `opportunities`, `evidence`) remain `UNVERIFIED` and must be inspected before enabling live integration sync.

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    tool_registry ||--o{ tool_events : "tracks"
    tool_registry ||--o{ business_requirements : "originates"
    tool_registry ||--o{ research_contributions : "collects"
    business_contacts ||--o{ business_requirements : "submits"
    business_contacts ||--o{ network_interests : "registers"
    business_contacts ||--o{ consent_records : "grants"
    business_requirements ||--o{ consent_records : "scoped_to"
    business_requirements ||--o{ requirement_reviews : "reviewed_by"
```

## 3. Core Entities

### 3.1 `tool_registry`

- **Purpose:** Catalog of JAS Tools (`JAS-TOOL-001`, upcoming tools).
- **Columns:** `id` (PK, `varchar(32)` e.g. `JAS-TOOL-001`), `slug` (`varchar(64)`, unique), `name` (`varchar(120)`), `version` (`varchar(24)`), `status` (`LIVE` | `COMING_SOON` | `ARCHIVED`), `created_at` (`timestamptz`).

### 3.2 `business_contacts`

- **Purpose:** Identifiable contact records for requirement submitters and network registrants.
- **Columns:** `id` (PK, `uuid`), `full_name` (`varchar(160)`, not null), `email` (`varchar(255)`, not null, indexed), `company_name` (`varchar(200)`, not null), `designation` (`varchar(120)`), `phone` (`varchar(40)`), `company_website` (`varchar(255)`), `industry` (`varchar(100)`), `country` (`varchar(100)`), `company_size` (`varchar(64)`), `created_at` (`timestamptz`), `updated_at` (`timestamptz`).
- **Access:** Restricted; no public read endpoints.

### 3.3 `business_requirements` (Highest Priority)

- **Purpose:** First-party commercial requirements submitted via `/requirements` or embedded tool CTAs.
- **Columns:**
  - `id` (PK, `uuid`)
  - `reference_code` (`varchar(32)`, unique, not null — e.g. `REQ-2026-XXXXXX`)
  - `contact_id` (FK -> `business_contacts.id`, not null)
  - `source_tool_id` (FK -> `tool_registry.id`, not null)
  - `tool_version` (`varchar(24)`, not null)
  - `category` (`varchar(64)`, not null — 12 allowed categories)
  - `description` (`text`, not null)
  - `products_services` (`text`), `target_customers` (`text`), `target_markets` (`text`)
  - `budget_range` (`varchar(64)`), `budget_currency` (`varchar(10)`), `purchase_timeline` (`varchar(64)`), `desired_outcome` (`text`)
  - `diagnostic_summary` (`jsonb`, nullable — populated **only** when separately authorized)
  - `campaign_attribution` (`jsonb`, nullable), `partner_referral` (`varchar(120)`, nullable)
  - `submission_hash` (`varchar(64)`, indexed — for duplicate submission protection)
  - `status` (`varchar(32)`, not null, default `PENDING_VERIFICATION`)
  - `created_at` (`timestamptz`, not null), `updated_at` (`timestamptz`, not null)

### 3.4 `network_interests`

- **Purpose:** Separate interest registrations for Contributor Network and Service-Provider Network (`JF-NET-002`).
- **Columns:** `id` (PK, `uuid`), `contact_id` (FK -> `business_contacts.id`, not null), `interest_type` (`CONTRIBUTOR` | `SERVICE_PROVIDER`), `linkedin_url` (`varchar(255)`), `expertise_industries` (`jsonb`), `geographic_coverage` (`jsonb`), `opportunity_categories` (`jsonb`), `capabilities_summary` (`text`), `min_engagement_value` (`varchar(64)`), `commercial_preferences` (`text`), `status` (`varchar(32)`, default `REGISTERED`), `created_at` (`timestamptz`).

### 3.5 `consent_records`

- **Purpose:** Immutable audit log of explicit, non-preselected permissions (`JF-DATA-001`).
- **Columns:** `id` (PK, `uuid`), `contact_id` (FK -> `business_contacts.id`, not null), `requirement_id` (FK -> `business_requirements.id`, nullable), `purpose` (`REQUIREMENT_CONTACT` | `DIAGNOSTIC_ATTACHMENT` | `COMMUNITY_INTEREST` | `CONTRIBUTOR_INTEREST` | `PROVIDER_INTEREST` | `MARKETING_OPT_IN` | `THIRD_PARTY_INTRO`), `granted` (`boolean`, not null), `notice_version` (`varchar(32)`, not null), `granted_at` (`timestamptz`, not null), `withdrawn_at` (`timestamptz`, nullable).

### 3.6 `tool_events`

- **Purpose:** Privacy-aware usage analytics (`JF-DATA-002`).
- **Columns:** `id` (PK, `uuid`), `tool_id` (FK -> `tool_registry.id`), `event_name` (`varchar(64)`, not null), `session_nonce` (`varchar(64)` — ephemeral, non-fingerprinting), `attribution` (`jsonb`), `metadata` (`jsonb` — strictly allowlisted, zero PII/financials), `created_at` (`timestamptz`).

### 3.7 `research_contributions`

- **Purpose:** Optional categorized, banded market intelligence (`JF-DATA-003`).
- **Columns:** `id` (PK, `uuid`), `tool_id` (FK -> `tool_registry.id`), `industry` (`varchar(100)`), `company_size_band` (`varchar(32)`), `market` (`varchar(100)`), `deal_value_band` (`varchar(32)`), `revenue_gap_band` (`varchar(32)`), `qualification_rate_band` (`varchar(32)`), `win_rate_band` (`varchar(32)`), `sales_team_size_band` (`varchar(32)`), `primary_bottleneck` (`varchar(64)`), `notice_version` (`varchar(32)`), `created_at` (`timestamptz`).
- **Privacy Constraint:** No `contact_id` or `requirement_id` foreign key—never linked to identifiable enquiries.

### 3.8 `requirement_reviews`

- **Purpose:** Internal verification & outcome tracking (used by future admin/JAS workflow).
- **Columns:** `id` (PK, `uuid`), `requirement_id` (FK -> `business_requirements.id`, not null), `reviewer_ref` (`varchar(120)`), `previous_status` (`varchar(32)`), `new_status` (`varchar(32)`), `notes` (`text`), `created_at` (`timestamptz`).

## 4. Transaction Boundaries

- `POST /api/requirements` **must** execute inside a single PostgreSQL transaction:
  1. Check duplicate submission window (`submission_hash` within cooldown).
  2. Upsert/insert `business_contacts`.
  3. Insert `business_requirements` (`PENDING_VERIFICATION`) and generate unique `reference_code`.
  4. Insert one `consent_records` row per granted permission.
  5. Commit. If any step fails, roll back completely and return HTTP `500` (never show `/thank-you`).
