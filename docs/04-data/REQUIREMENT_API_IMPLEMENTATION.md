# Requirement API Implementation — JAS Funnel (`JAS-TOOL-001`)

> **Status:** Implemented & Unit-Verified (Mocked DB) | **Database-Verified:** `UNVERIFIED` (`DATABASE_URL` unset in local/CI environment)

---

## 1. Architecture Overview

The Phase 3A Requirement Intake & Persistence pipeline is layered to preserve strict separation between browser-safe pure helpers, Zod request validation, domain normalization, transactional PostgreSQL persistence, and Next.js App Router HTTP handlers.

| Layer                       | File                                           | Responsibility                                                                                                                                      | Environment      |
| :-------------------------- | :--------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------- |
| **Pure Browser Helpers**    | `src/lib/requirements/category-suggestions.ts` | Maps `SalesDiagnostic[]` to advisory `RequirementCategorySuggestion[]`                                                                              | Browser & Server |
| **Pure Browser Helpers**    | `src/lib/requirements/diagnostic-summary.ts`   | Generates banded `SafeDiagnosticSummary` (no raw financials/PII)                                                                                    | Browser & Server |
| **Validation Contract**     | `src/lib/validation/requirements.ts`           | Strict Zod schemas (`requirementSubmissionSchema`, `safeDiagnosticSummarySchema`, `requirementConsentsSchema`)                                      | Browser & Server |
| **HTTP Route Handler**      | `src/app/api/requirements/route.ts`            | Content-Type, 64 KB limit, rate limiting, honeypot check, `Idempotency-Key` validation, HTTP status mapping                                         | Server Only      |
| **Service Orchestrator**    | `src/lib/requirements/service.ts`              | Source tool validation (`getToolById`), normalization, SHA-256 hash computation, DB availability check                                              | Server Only      |
| **Normalization & Hashing** | `src/lib/requirements/normalization.ts`        | Trimming, lowercase email, domain extraction, `SELF_REPORTED` provenance tagging, deterministic SHA-256 `submissionHash`                            | Server Only      |
| **Consent Service**         | `src/lib/consent/service.ts`                   | Builds 7 independent `consent_records` rows (`buildRequirementConsentRecords`) + withdrawal stub (`PENDING_OPERATIONAL_POLICY`)                     | Server Only      |
| **Repository & Tx**         | `src/lib/requirements/repository.ts`           | Single-transaction persistence (`business_contacts`, `business_requirements`, `consent_records`, `requirement_reviews`), idempotency, deduplication | Server Only      |

---

## 2. Database Migration (`0002_phase3a_idempotency_and_indexes.sql`)

Additive migration `database/migrations/0002_phase3a_idempotency_and_indexes.sql` extends `0001_initial_schema.sql` with:

- `business_requirements.idempotency_key` (`VARCHAR(128)`) + partial unique index `idx_business_requirements_idempotency_key` (`WHERE idempotency_key IS NOT NULL`)
- `network_interests.reference_code` (`VARCHAR(32)`) + partial unique index `idx_network_interests_reference_code`
- `network_interests.contribution_preferences`, `preferred_customer_types`, `target_markets`, `submission_hash` + `idx_network_interests_submission_hash`
- `consent_records.source_tool_id` (`VARCHAR(32)`)
- `research_contributions.tool_version`, `currency`, `meeting_volume_band`

---

## 3. Transaction Boundaries (`createRequirementSubmission`)

`createRequirementSubmission` in `src/lib/requirements/repository.ts` executes inside a single `db.transaction(async (tx) => ...)` block:

1. **Idempotency Check:** If `idempotencyKey` is provided, queries `business_requirements` by `idempotency_key`:
   - Existing row with matching `submissionHash` → returns `{ referenceCode, status, idempotentReplay: true }` (mapped to `200 OK`).
   - Existing row with different `submissionHash` → throws `IdempotencyConflictError` (`409 IDEMPOTENCY_CONFLICT`).
2. **Cooldown Deduplication Check:** Queries `business_requirements` for matching `submission_hash` created within `DUPLICATE_COOLDOWN_MS` (15 minutes). If found, throws `DuplicateSubmissionError` (`409 DUPLICATE_SUBMISSION`).
3. **Contact Resolution:** Looks up `business_contacts` by normalized lowercase email. Inserts a new contact if absent; **never overwrites existing contact identity fields** on repeat submissions.
4. **Requirement Insert:** Generates `REQ-{YYYY}-{6-HEX}` reference code (`generateRequirementReferenceCode`) and inserts into `business_requirements` with initial status `PENDING_VERIFICATION`.
5. **Immutable Consent Records:** Calls `buildRequirementConsentRecords(...)` and inserts 7 rows into `consent_records` (one per `ConsentPurpose`: `REQUIREMENT_CONTACT`, `DIAGNOSTIC_ATTACHMENT`, `COMMUNITY_INTEREST`, `CONTRIBUTOR_INTEREST`, `PROVIDER_INTEREST`, `MARKETING_OPT_IN`, `THIRD_PARTY_INTRO`), recording explicit `true`/`false` choices, `noticeVersion`, and `sourceToolId`.
6. **Status Transition Audit (`recordRequirementStatusTransition`):** Internal review transitions validate against `ALLOWED_STATUS_TRANSITIONS` and append an audit row to `requirement_reviews` inside a transaction.

---

## 4. Verification Status

- **Implemented & Unit-Verified:**
  - `src/tests/unit/requirements-api.test.ts` (20 tests with mocked repository/DB)
  - `src/tests/unit/network-research-analytics-api.test.ts` (19 tests with mocked repository/DB)
  - `src/tests/unit/privacy-and-normalization.test.ts` (3 tests)
  - `src/tests/unit/validation-contracts.test.ts` (11 tests)
  - `src/tests/unit/requirement-review.test.ts` (8 tests) & `src/tests/unit/qualification-and-routing.test.ts` (7 tests)
  - `src/tests/unit/db-scripts-and-schema.test.ts` (5 tests)
- **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):**
  - `src/tests/integration/requirements-db.test.ts` (3 tests skipped when `DATABASE_URL` is unset)
  - `scripts/db-check.mjs` (`pnpm db:check` exits `0` skipping when unset; `pnpm db:check:strict` exits `1` when `DATABASE_URL` is unset) and `scripts/db-migrate.mjs` (`pnpm db:migrate`, `pnpm db:status`).
  - **Local macOS Homebrew setup:** `brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, set `DATABASE_URL="postgresql://localhost:5432/jas_funnel_dev"` in `.env.local`, then run `pnpm db:check:strict && pnpm db:migrate && pnpm test`.
- **Blocked / Deferred:**
  - Public `<RequirementIntakeForm />` UI (awaiting owner-approved Google Stitch designs) and `/api/admin/*` HTTP routes (awaiting verified staff auth).
