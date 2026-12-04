# Requirement Generation Specification — JAS Funnel

## 1. Purpose

Define the universal, tool-agnostic business requirement intake mechanism (`JF-REQ-001` – `JF-REQ-003`), which is the **highest commercial priority** of JAS Tools.

Related: [API_CONTRACTS.md](../02-architecture/API_CONTRACTS.md) | [DATABASE_SCHEMA.md](../02-architecture/DATABASE_SCHEMA.md) | [JAS_INTEGRATION.md](JAS_INTEGRATION.md)

## 2. Reusable Intake Design

`<RequirementIntakeForm />` accepts `sourceToolId` (e.g., `JAS-TOOL-001`), `toolVersion`, optional `diagnosticPreview`, and campaign attribution so every future JAS Tool shares the exact same validated pipeline.

> **Phase 4 Backend Implementation Status:**
>
> - **Implemented & Unit-Verified:** `generateSafeDiagnosticSummary()` and `suggestRequirementCategories()` (`src/lib/requirements/`), `POST /api/requirements`, Zod contract (`src/lib/validation/requirements.ts`), normalization & SHA-256 deduplication (`src/lib/requirements/normalization.ts`), transactional repository (`src/lib/requirements/repository.ts`) with `Idempotency-Key` support (`200 OK` replay / `409 IDEMPOTENCY_CONFLICT`), 7-purpose consent recording (`src/lib/consent/service.ts`), and internal review/qualification/routing services (`src/lib/requirements/{review,qualification,routing}.ts` — qualification marked `PROPOSED — NOT PRODUCTION ACTIVATED`, routing triggers zero automatic outreach or CRM writes). See [REQUIREMENT_API_IMPLEMENTATION.md](REQUIREMENT_API_IMPLEMENTATION.md) and [INTERNAL_MANAGEMENT_SPECIFICATION.md](../03-design/INTERNAL_MANAGEMENT_SPECIFICATION.md).
> - **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):** Live DB persistence and `src/tests/integration/requirements-db.test.ts` pending `DATABASE_URL` provisioning (e.g., macOS Homebrew `brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, `.env.local` `DATABASE_URL`).
> - **Blocked / Deferred:** `<RequirementIntakeForm />` UI and `/thank-you` route (gated on real server `referenceCode` and owner-approved Google Stitch designs); live JAS Connect sync (`src/lib/integrations/jas-adapter.ts`).

## 3. Requirement Lifecycle & Status Transitions

```mermaid
stateDiagram-v2
    [*] --> PENDING_VERIFICATION: POST /api/requirements (201)
    PENDING_VERIFICATION --> NEEDS_INFORMATION: Reviewer requests clarity
    NEEDS_INFORMATION --> PENDING_VERIFICATION: Info received
    PENDING_VERIFICATION --> VERIFIED: Business & need verified
    PENDING_VERIFICATION --> DUPLICATE: Duplicate detected
    PENDING_VERIFICATION --> REJECTED: Invalid / spam
    VERIFIED --> QUALIFIED: Commercial fit confirmed
    QUALIFIED --> MATCHING_APPROVED: Authorized for provider intro
    MATCHING_APPROVED --> INTRODUCTION_MADE: Intro sent
    QUALIFIED --> CONVERTED: Won by JAS / Partner
    INTRODUCTION_MADE --> CONVERTED: Commercial outcome
    PENDING_VERIFICATION --> WITHDRAWN: Submitter withdraws
    CONVERTED --> CLOSED
    REJECTED --> CLOSED
    WITHDRAWN --> CLOSED
```

## 4. Governance & Provenance Rules

- Every new submission enters as `PENDING_VERIFICATION`.
- Self-reported requirements retain their `source_tool_id` and `PENDING_VERIFICATION` provenance—never represent unverified submissions as verified commercial demand.
- Status transitions beyond `PENDING_VERIFICATION` require internal authorized JAS review (`requirement_reviews`).
- Do not automatically distribute submitted requirements to paying JAS customers.
