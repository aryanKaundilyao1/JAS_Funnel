# Internal Management Specification — JAS Tools Intelligence (`JAS-TOOL-001`)

> **Status:** `NOT IMPLEMENTED — DEFERRED` (Specification Only; Backend Service Foundations Implemented & Unit-Verified)  
> **UI / Admin Frontend:** **NOT IMPLEMENTED — DEFERRED** (No admin UI, no Stitch design, and no public `/api/admin/*` HTTP routes exist in this repository.)  
> **Staff Authentication:** `UNVERIFIED` — WorkOS / JAS staff SSO authentication has not been verified or connected (`INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"` in `src/lib/internal/authorization.ts`).

Related: [SECURITY_REQUIREMENTS.md](../05-engineering/SECURITY_REQUIREMENTS.md) | [API_CONTRACTS.md](../02-architecture/API_CONTRACTS.md) | [PRIVACY_AND_CONSENT.md](../04-data/PRIVACY_AND_CONSENT.md) | [JAS_INTEGRATION.md](../04-data/JAS_INTEGRATION.md) | [COMPONENT_INVENTORY.md](COMPONENT_INVENTORY.md)

---

## 1. Architectural & Security Boundaries

1. **Zero Public Admin Routes:** No HTTP routes exist under `src/app/api/admin/`. Until an owner-approved staff authentication provider (e.g., WorkOS / JAS staff SSO) is verified and wired into `OperatorContext`, internal operations run only via server-side services or the restricted CLI (`scripts/internal-management/cli.mjs`).
2. **Mandatory Operator Context:** Every internal service function calls `requireOperatorContext(operator, allowedRoles?)` (`src/lib/internal/authorization.ts`), validating a non-empty `operatorId`, a valid `authSource` (`"OPERATOR_CLI"` or `"VERIFIED_INTERNAL_AUTH"`), and a valid `role` (`"REVIEWER"`, `"ADMIN"`, or `"SYSTEM_CLI"`). Missing or invalid contexts throw `UnauthorizedOperatorError` (`401 UNAUTHENTICATED_OPERATOR` or `403 FORBIDDEN_OPERATOR`).
3. **Strict Client Isolation:** `src/lib/client/`, `src/hooks/`, `src/lib/calculator/`, and `src/lib/visualization/` must never import from `@/lib/internal`, `@/lib/database`, or `@/lib/consent`.
4. **Research Separation:** `research_contributions` contains zero identifiable contact fields, zero emails, zero company names, and zero requirement IDs, and is never joined back to `business_contacts` or `business_requirements`.
5. **No Automated Outreach or Auto-Rejection:** Proposed qualification (`src/lib/requirements/qualification.ts`, `QUALIFICATION_PROPOSAL_STATUS = "PROPOSED — NOT PRODUCTION ACTIVATED"`) and routing (`src/lib/requirements/routing.ts`) are strictly internal triage aids with `automaticOutreachTriggered: false` and `crmWritePerformed: false`.

---

## 2. JAS Tools Intelligence Workspace — 11 Functional Sections

### 2.1 Overview

- **Purpose:** High-level operational health and queue volume summary across commercial requirements, network registrations, and aggregate tool usage.
- **Supported Data:** Aggregate counts by requirement status (`business_requirements.status`), requirement category (`business_requirements.category`), network interest type/status (`network_interests`), and tool event counts (`tool_events`) subject to small-sample suppression (`SMALL_SAMPLE_THRESHOLD = 5`).
- **Required Filters:** Optional `toolId` (for tool analytics slice) and date/status summary grouping.
- **Available Actions:** Read-only inspection of queue totals and availability status; navigation into Requirements, Verification Queue, Network, or Tool Analytics sections.
- **Authorization Requirements:** `requireOperatorContext(operator)` permitting `REVIEWER`, `ADMIN`, or `SYSTEM_CLI`; WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** When total counts are below `SMALL_SAMPLE_THRESHOLD` (`5`), returns `{ status: "UNAVAILABLE", reason: "INSUFFICIENT_SAMPLE", threshold: 5 }` rather than exposing small-sample counts.
- **Error States:** Returns `{ status: "UNAVAILABLE", reason: "DATABASE_UNAVAILABLE", threshold: 5 }` when `DATABASE_URL` is unset or DB is unreachable; throws `UnauthorizedOperatorError` (`401`/`403`) for invalid operator context.
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts` (`requireOperatorContext`)
  - `src/lib/internal/analytics.ts` (`getInternalToolAnalyticsSummary`, `getCommercialDemandSummary`, `getNetworkGrowthSummary`, `suppressSmallSample`)
  - `scripts/internal-management/cli.mjs` (`--command status`)

### 2.2 Requirements

- **Purpose:** Full lifecycle listing, inspection, qualification triage, routing triage, and status management for commercial requirements submitted via `/requirements`.
- **Supported Data:** `business_requirements` joined with `business_contacts` (reference code, category, description, products/services, target customers/markets, budget range/currency, purchase timeline, desired outcome, banded `diagnostic_summary`, `status`, audit trail in `requirement_status_history`).
- **Required Filters:** `status` (`RequirementStatus`), `sourceToolId`, `category`, bounded pagination `limit` (`1..100`, default `25`) and `offset` (`>= 0`, default `0`) normalized via `buildRequirementListFilters`.
- **Available Actions:**
  - List and inspect requirement details (`listAuthorizedRequirementsForReview`, `getAuthorizedRequirementForReview`).
  - Evaluate proposed 100-point qualification rubric (`evaluateCommercialQualification`, marked `PROPOSED — NOT PRODUCTION ACTIVATED`).
  - Generate routing suggestion (`suggestRequirementRouting` -> `JAS_SERVICE_ENQUIRY`, `OTHER_COMMERCIAL_REQUIREMENT`, `INSUFFICIENT_INFORMATION`, `INVALID_OR_UNSUITABLE`).
  - Execute status transitions (`executeAuthorizedRequirementReview`) and requirement withdrawal (`executeRequirementWithdrawal`).
  - Build v1.0.0 JAS Connect transfer preview (`buildJasRequirementTransferV1` in `src/lib/integrations/jas-adapter.ts`, zero network calls).
- **Authorization Requirements:**
  - Read/list: `requireOperatorContext(operator)` (`REVIEWER`, `ADMIN`, `SYSTEM_CLI`).
  - Transitions: Per-target-status role gates in `REVIEW_TRANSITION_RULES` (e.g., `VERIFIED`, `QUALIFIED`, `DUPLICATE`, `REJECTED`, `INTRODUCTION_MADE` require `REVIEWER` or `ADMIN`; `MATCHING_APPROVED` and `CONVERTED` require `ADMIN` only; `NEEDS_INFORMATION`, `WITHDRAWN`, `CLOSED` allow `REVIEWER`, `ADMIN`, or `SYSTEM_CLI`).
  - WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** Empty array `[]` when no requirements match active filters; qualification helper records missing inputs in `missingInputs[]` without fabricating values.
- **Error States:** `UnauthorizedOperatorError` (`401`/`403`), `InvalidStatusTransitionError` (`409`), `ReviewNotesRequiredError` (`400` when `requiresNotes` is true and notes are blank), `DatabaseUnavailableError` (`503`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/requirements/review.ts` (`REVIEW_TRANSITION_RULES`, `buildRequirementListFilters`, `validateReviewTransition`, `executeAuthorizedRequirementReview`, `listAuthorizedRequirementsForReview`, `getAuthorizedRequirementForReview`)
  - `src/lib/requirements/qualification.ts` (`evaluateCommercialQualification`)
  - `src/lib/requirements/routing.ts` (`suggestRequirementRouting`)
  - `src/lib/consent/withdrawal.ts` (`executeRequirementWithdrawal`)
  - `src/lib/integrations/jas-adapter.ts` (`buildJasRequirementTransferV1`, `isEligibleForJasSync`)

### 2.3 Business Contacts

- **Purpose:** Manage verified business contact records (`business_contacts`) while preserving immutable consent audit history (`consent_records`).
- **Supported Data:** Contact identity and company metadata (`fullName`, `email`, `companyName`, `designation`, `phone`, `companyWebsite`, `industry`, `country`, `companySize`, `createdAt`, `updatedAt`) and linked consent records.
- **Required Filters:** Lookup by `contactId`, `email` (normalized lowercase), or linked `requirementId` / `networkInterestId`.
- **Available Actions:**
  - Correct allowlisted contact fields (`executeContactCorrection`) without mutating `consent_records`.
  - Withdraw specific consent purposes (`executeConsentWithdrawal`).
  - Submit contact deletion request (`executeAuthorizedDeletionRequest`, queued pending owner-approved legal retention policy; never auto-deletes).
- **Authorization Requirements:**
  - `executeContactCorrection`: `requireOperatorContext(operator, ["REVIEWER", "ADMIN"])`.
  - `executeConsentWithdrawal`: `requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"])`.
  - `executeAuthorizedDeletionRequest`: `requireOperatorContext(operator, ["ADMIN"])`.
  - WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** Clear "No matching business contact found" state when query returns zero records.
- **Error States:** `ContactNotFoundError` (`404 CONTACT_NOT_FOUND`), `UnauthorizedOperatorError` (`401`/`403`), `DatabaseUnavailableError` (`503`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/consent/withdrawal.ts` (`executeContactCorrection`, `executeConsentWithdrawal`, `executeAuthorizedDeletionRequest`)
  - `src/lib/consent/retention.ts` (`evaluateRecordRetention`, `RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY"`)

### 2.4 Verification Queue

- **Purpose:** Dedicated triage queue for newly submitted requirements in `PENDING_VERIFICATION` or `NEEDS_INFORMATION` status before any qualification, matching, or JAS Connect eligibility.
- **Supported Data:** Pending `business_requirements` (`referenceCode`, `category`, `status`, `createdAt`, `description`, contact verification context, and proposed qualification/routing hints).
- **Required Filters:** Fixed or pre-filtered `status` (`PENDING_VERIFICATION`, `NEEDS_INFORMATION`), optional `category` and `sourceToolId`, bounded `limit` (`1..100`) and `offset`.
- **Available Actions:**
  - Inspect pending queue items (CLI `list-pending` omits contact PII from stdout).
  - Run proposed qualification & routing preview (`evaluateCommercialQualification`, `suggestRequirementRouting`).
  - Transition to `NEEDS_INFORMATION` (notes required), `VERIFIED`, `DUPLICATE` (notes required), or `REJECTED` (notes required) via `executeAuthorizedRequirementReview`.
- **Authorization Requirements:** `requireOperatorContext` with `REVIEWER` or `ADMIN` for `VERIFIED`, `DUPLICATE`, `REJECTED`; `REVIEWER`, `ADMIN`, or `SYSTEM_CLI` for `NEEDS_INFORMATION`. WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** "Verification queue clear" state when zero `PENDING_VERIFICATION` / `NEEDS_INFORMATION` items exist.
- **Error States:** `UnauthorizedOperatorError` (`401`/`403`), `InvalidStatusTransitionError` (`409`), `ReviewNotesRequiredError` (`400`), `DatabaseUnavailableError` (`503`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/requirements/review.ts` (`listAuthorizedRequirementsForReview`, `getAuthorizedRequirementForReview`, `executeAuthorizedRequirementReview`)
  - `src/lib/requirements/qualification.ts`
  - `src/lib/requirements/routing.ts`
  - `scripts/internal-management/cli.mjs` (`--command list-pending`)

### 2.5 Community Interests

- **Purpose:** Review and manage `COMMUNITY` network interest registrations submitted via `/network`.
- **Supported Data:** `network_interests` filtered to `interestType = "COMMUNITY"` (`id`, `referenceCode`, `contactId`, `expertiseIndustries`, `geographicCoverage`, `opportunityCategories`, `status`, `createdAt`).
- **Required Filters:** `interestType: "COMMUNITY"`, `status` (`REGISTERED`, `REVIEWED`, `APPROVED`, `ARCHIVED`), bounded pagination `limit` (`1..100`, default `25`) and `offset` (`>= 0`).
- **Available Actions:**
  - List community registrations (`listNetworkInterestsForInternalReview`).
  - Transition status along `ALLOWED_NETWORK_STATUS_TRANSITIONS` (`REGISTERED -> REVIEWED | APPROVED | ARCHIVED`, `REVIEWED -> APPROVED | ARCHIVED`, `APPROVED -> ARCHIVED`) via `transitionNetworkInterestStatus`.
  - Withdraw optional `COMMUNITY_INTEREST` consent (`executeConsentWithdrawal`) without erasing valid `business_requirements`.
- **Authorization Requirements:** `requireOperatorContext(operator)` for listing; `requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"])` for status transitions and consent withdrawal. WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** Empty list when no `COMMUNITY` registrations match the selected `status` filter.
- **Error States:** `NetworkInterestNotFoundError` (`404`), `InvalidNetworkStatusTransitionError` (`409`), `UnauthorizedOperatorError` (`401`/`403`), `DatabaseUnavailableError` (`503`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/network/management.ts` (`listNetworkInterestsForInternalReview`, `transitionNetworkInterestStatus`, `ALLOWED_NETWORK_STATUS_TRANSITIONS`)
  - `src/lib/consent/withdrawal.ts` (`executeConsentWithdrawal`)

### 2.6 Contributor Network

- **Purpose:** Review and manage `CONTRIBUTOR` network interest registrations (domain experts, ecosystem contributors).
- **Supported Data:** `network_interests` filtered to `interestType = "CONTRIBUTOR"` (`id`, `referenceCode`, `contactId`, `expertiseIndustries`, `geographicCoverage`, `opportunityCategories`, `status`, `createdAt`).
- **Required Filters:** `interestType: "CONTRIBUTOR"`, `status` (`REGISTERED`, `REVIEWED`, `APPROVED`, `ARCHIVED`), bounded `limit` (`1..100`) and `offset`.
- **Available Actions:**
  - List contributor registrations (`listNetworkInterestsForInternalReview`).
  - Transition review status (`transitionNetworkInterestStatus`).
  - Withdraw optional `CONTRIBUTOR_INTEREST` consent (`executeConsentWithdrawal`).
- **Authorization Requirements:** `requireOperatorContext(operator)` for listing; `["REVIEWER", "ADMIN", "SYSTEM_CLI"]` for transitions and consent withdrawal. WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** Empty list when no `CONTRIBUTOR` registrations match the selected filter.
- **Error States:** `NetworkInterestNotFoundError` (`404`), `InvalidNetworkStatusTransitionError` (`409`), `UnauthorizedOperatorError` (`401`/`403`), `DatabaseUnavailableError` (`503`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/network/management.ts`
  - `src/lib/consent/withdrawal.ts`

### 2.7 Service Providers

- **Purpose:** Review and manage `SERVICE_PROVIDER` network interest registrations (agencies, consultancies, software/service vendors).
- **Supported Data:** `network_interests` filtered to `interestType = "SERVICE_PROVIDER"` (`id`, `referenceCode`, `contactId`, `expertiseIndustries`, `geographicCoverage`, `opportunityCategories`, `status`, `createdAt`).
- **Required Filters:** `interestType: "SERVICE_PROVIDER"`, `status` (`REGISTERED`, `REVIEWED`, `APPROVED`, `ARCHIVED`), bounded `limit` (`1..100`) and `offset`.
- **Available Actions:**
  - List service provider registrations (`listNetworkInterestsForInternalReview`).
  - Transition review status (`transitionNetworkInterestStatus`).
  - Withdraw optional `PROVIDER_INTEREST` consent (`executeConsentWithdrawal`).
- **Authorization Requirements:** `requireOperatorContext(operator)` for listing; `["REVIEWER", "ADMIN", "SYSTEM_CLI"]` for transitions and consent withdrawal. WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** Empty list when no `SERVICE_PROVIDER` registrations match the selected filter.
- **Error States:** `NetworkInterestNotFoundError` (`404`), `InvalidNetworkStatusTransitionError` (`409`), `UnauthorizedOperatorError` (`401`/`403`), `DatabaseUnavailableError` (`503`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/network/management.ts`
  - `src/lib/consent/withdrawal.ts`

### 2.8 Research Intelligence

- **Purpose:** Inspect and export strictly anonymized, banded benchmark research contributions (`research_contributions`) for market intelligence without any contact or requirement linkage.
- **Supported Data:** Allowlisted research fields only (`RESEARCH_EXPORT_ALLOWLIST`: `id`, `toolId`, `toolVersion`, `currency`, `industry`, `companySizeBand`, `market`, `dealValueBand`, `revenueGapBand`, `meetingVolumeBand`, `qualificationRateBand`, `winRateBand`, `salesTeamSizeBand`, `primaryBottleneck`, `noticeVersion`, `createdAt`). Zero emails, zero company names, zero requirement IDs.
- **Required Filters:** Bounded export `limit` (`1..500`, default `100`), `offset` (`>= 0`), `format` (`"json"` | `"csv"`).
- **Available Actions:**
  - Bounded JSON or formula-safe CSV export via `exportResearchData`.
  - Evaluate retention posture via `evaluateRecordRetention({ recordClass: "RESEARCH_CONTRIBUTION", ... })`.
- **Authorization Requirements:** `requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"])`. WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** Export returns `rowCount: 0` with empty `data: []` (JSON) or header-only CSV string.
- **Error States:** `UnauthorizedOperatorError` (`401`/`403`), `DatabaseUnavailableError` (`503`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/internal/exports.ts` (`exportResearchData`, `RESEARCH_EXPORT_ALLOWLIST`, `sanitizeCsvCell`, `serializeRowsToCsv`)
  - `src/lib/consent/retention.ts` (`evaluateRecordRetention`)

### 2.9 Tool Analytics

- **Purpose:** Monitor aggregate tool usage, commercial demand distribution, and network growth trends with zero PII and zero raw calculator financials.
- **Supported Data:**
  - `ToolAnalyticsSummaryResult`: `totalEvents`, `byEventName` (suppressed if `< 5`).
  - `CommercialDemandSummaryResult`: `totalRequirements`, `byStatus`, `byCategory` (suppressed if `< 5`).
  - `NetworkGrowthSummaryResult`: `totalRegistrations`, `byInterestType`, `byStatus` (suppressed if `< 5`).
- **Required Filters:** Optional `toolId` filter on `getInternalToolAnalyticsSummary`.
- **Available Actions:** Read-only inspection of aggregate metrics and small-sample suppression status (`SUPPRESSED_SMALL_SAMPLE` vs `AVAILABLE`).
- **Authorization Requirements:** `requireOperatorContext(operator)` (`REVIEWER`, `ADMIN`, `SYSTEM_CLI`). WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** When total rows `< SMALL_SAMPLE_THRESHOLD` (`5`), returns `{ status: "UNAVAILABLE", reason: "INSUFFICIENT_SAMPLE", threshold: 5 }`. Individual buckets `< 5` return `{ suppressed: true, count: null, status: "SUPPRESSED_SMALL_SAMPLE" }`.
- **Error States:** Returns `{ status: "UNAVAILABLE", reason: "DATABASE_UNAVAILABLE", threshold: 5 }` when DB is unavailable; throws `UnauthorizedOperatorError` (`401`/`403`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/internal/analytics.ts` (`getInternalToolAnalyticsSummary`, `getCommercialDemandSummary`, `getNetworkGrowthSummary`, `suppressSmallSample`, `SMALL_SAMPLE_THRESHOLD`)

### 2.10 Export Controls

- **Purpose:** Govern bounded, allowlisted, formula-injection-safe internal exports across requirements, network interests, and anonymized research data.
- **Supported Data:**
  - Requirements (`REQUIREMENT_EXPORT_ALLOWLIST`, 19 explicit fields)
  - Network interests (`NETWORK_EXPORT_ALLOWLIST`, 14 explicit fields)
  - Research (`RESEARCH_EXPORT_ALLOWLIST`, 16 explicit fields, zero PII)
- **Required Filters:** `format` (`"json"` | `"csv"`), bounded `limit` (`1..500`, default `100`), `offset` (`>= 0`, default `0`).
- **Available Actions:**
  - Execute `exportRequirementsData`, `exportNetworkInterestsData`, or `exportResearchData`.
  - All CSV cells pass through `sanitizeCsvCell` (prefixes leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'` and applies RFC 4180 quoting).
- **Authorization Requirements:** `requireOperatorContext(operator, ["REVIEWER", "ADMIN", "SYSTEM_CLI"])`. WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** `rowCount: 0` with `data: []` (JSON) or CSV header line only.
- **Error States:** `UnauthorizedOperatorError` (`401`/`403`), `DatabaseUnavailableError` (`503`).
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/internal/exports.ts` (`exportRequirementsData`, `exportNetworkInterestsData`, `exportResearchData`, `sanitizeCsvCell`, `serializeRowsToCsv`)

### 2.11 Access & Audit Settings

- **Purpose:** Visibility into operator authorization posture, unverified staff SSO status, retention policy lock (`PENDING_LEGAL_POLICY`), and immutable audit guarantees.
- **Supported Data:**
  - `OPERATOR_ROLES` (`REVIEWER`, `ADMIN`, `SYSTEM_CLI`), `OPERATOR_AUTH_SOURCES` (`OPERATOR_CLI`, `VERIFIED_INTERNAL_AUTH`), `INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"`.
  - `RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY"`, `RETENTION_RECORD_CLASSES` (6 classes), `autoPurgePermitted: false`.
  - `REVIEW_TRANSITION_RULES` role matrix and `JAS_TRANSFER_SCHEMA_VERSION_V1` (`1.0.0`, `UNVERIFIED_TARGET_MAPPING_NOTE`).
- **Required Filters:** `recordClass` for retention evaluation (`evaluateRecordRetention`).
- **Available Actions:**
  - Read-only inspection of role/transition rules, retention policy evaluation (`evaluateRecordRetention`), and JAS Connect sync eligibility (`isEligibleForJasSync`).
  - No destructive purge or automated sync actions are enabled.
- **Authorization Requirements:** `requireOperatorContext(operator)` for viewing settings; `ADMIN` required for deletion requests (`executeAuthorizedDeletionRequest`). WorkOS / JAS staff SSO auth remains `UNVERIFIED`.
- **Empty States:** Static policy/rule metadata is always present; no empty state.
- **Error States:** `UnauthorizedOperatorError` (`401`/`403`) on missing/invalid operator context.
- **Backend Service Dependencies:**
  - `src/lib/internal/authorization.ts`
  - `src/lib/consent/retention.ts` (`evaluateRecordRetention`, `RETENTION_POLICY_STATUS`, `RETENTION_RECORD_CLASSES`)
  - `src/lib/consent/withdrawal.ts` (`executeAuthorizedDeletionRequest`, `OPTIONAL_CONSENT_PURPOSES`)
  - `src/lib/requirements/review.ts` (`REVIEW_TRANSITION_RULES`)
  - `src/lib/integrations/jas-adapter.ts` (`DeferredJasConnectAdapter`, `buildJasRequirementTransferV1`)

---

## 3. Future Frontend Component Inventory (`NOT IMPLEMENTED — DEFERRED`)

> **Important:** All components below are **NOT IMPLEMENTED — DEFERRED**. They must not be built until the Product Owner approves internal workspace designs and verifies WorkOS / JAS staff authentication (`INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"`).

| Workspace Section       | Planned Component                | Status                       | Backend Service Dependency                                          |
| :---------------------- | :------------------------------- | :--------------------------- | :------------------------------------------------------------------ |
| Global Shell            | `<InternalWorkspaceShell />`     | `NOT IMPLEMENTED — DEFERRED` | `src/lib/internal/authorization.ts` (`requireOperatorContext`)      |
| Overview                | `<IntelligenceOverviewPanel />`  | `NOT IMPLEMENTED — DEFERRED` | `src/lib/internal/analytics.ts`                                     |
| Requirements            | `<RequirementsReviewTable />`    | `NOT IMPLEMENTED — DEFERRED` | `src/lib/requirements/review.ts`                                    |
| Requirements            | `<RequirementDetailDrawer />`    | `NOT IMPLEMENTED — DEFERRED` | `src/lib/requirements/{review,qualification,routing}.ts`            |
| Business Contacts       | `<BusinessContactInspector />`   | `NOT IMPLEMENTED — DEFERRED` | `src/lib/consent/{withdrawal,retention}.ts`                         |
| Verification Queue      | `<VerificationQueueBoard />`     | `NOT IMPLEMENTED — DEFERRED` | `src/lib/requirements/{review,qualification,routing}.ts`            |
| Community Interests     | `<NetworkInterestsTable />`      | `NOT IMPLEMENTED — DEFERRED` | `src/lib/network/management.ts`                                     |
| Contributor Network     | `<ContributorNetworkTable />`    | `NOT IMPLEMENTED — DEFERRED` | `src/lib/network/management.ts`                                     |
| Service Providers       | `<ServiceProvidersTable />`      | `NOT IMPLEMENTED — DEFERRED` | `src/lib/network/management.ts`                                     |
| Research Intelligence   | `<ResearchIntelligenceView />`   | `NOT IMPLEMENTED — DEFERRED` | `src/lib/internal/exports.ts` (`exportResearchData`)                |
| Tool Analytics          | `<InternalToolAnalyticsView />`  | `NOT IMPLEMENTED — DEFERRED` | `src/lib/internal/analytics.ts`                                     |
| Export Controls         | `<AuthorizedExportControls />`   | `NOT IMPLEMENTED — DEFERRED` | `src/lib/internal/exports.ts`                                       |
| Access & Audit Settings | `<AccessAndRetentionSettings />` | `NOT IMPLEMENTED — DEFERRED` | `src/lib/internal/authorization.ts`, `src/lib/consent/retention.ts` |
