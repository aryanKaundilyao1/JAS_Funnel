# JAS Connect Integration Architecture

## 1. Purpose

Define the boundary between the standalone **JAS Tools** application (`tools.jasconnect.co.in`) and the main **JAS Connect** platform (`https://www.jasconnect.co.in`) (`JF-INT-001`).

Related: [SYSTEM_ARCHITECTURE.md](../02-architecture/SYSTEM_ARCHITECTURE.md) | [REQUIREMENT_GENERATION.md](REQUIREMENT_GENERATION.md)

## 2. Isolation & Integration Principles

- **Independent Deployment:** JAS Tools runs independently on `tools.jasconnect.co.in` so rapid tool releases never risk the main JAS production app.
- **No Direct Main-DB Coupling in MVP:** Because main JAS schemas (`organizations`, `contacts`, `opportunities`, `evidence`) are `UNVERIFIED`, JAS Tools writes to its own PostgreSQL schema first.
- **Shared Navigation & Links:** Navbar/footer link cleanly to `https://www.jasconnect.co.in` and `https://www.jasconnect.co.in/community`.

## 3. Future Controlled Sync Adapter (`DEFERRED` — Post-Verification)

> **Phase 4 Backend Status:**
>
> - **Implemented & Unit-Verified:** `src/lib/integrations/jas-adapter.ts` (`SYNC_ELIGIBLE_STATUSES`, `isEligibleForJasSync`, `DeferredJasConnectAdapter`, `JAS_TRANSFER_SCHEMA_VERSION_V1 = "1.0.0"`, `buildJasRequirementTransferV1()`, `UNVERIFIED_TARGET_MAPPING_NOTE`), verified by `src/tests/unit/retention-and-jas-adapter.test.ts`. Performs zero network calls.
> - **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):** Live DB eligibility queries depend on `DATABASE_URL` provisioning (macOS Homebrew: `brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, `.env.local` `DATABASE_URL`).
> - **Blocked / Deferred:** All live network/DB sync to main JAS Connect remains **BLOCKED / DEFERRED** until main JAS Connect schemas (`organizations`, `contacts`, `opportunities`, `evidence`) and internal staff auth (`INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"`) are inspected and owner-approved.

Once main JAS schemas and internal auth are inspected and approved:

1. Only requirements in `VERIFIED` or `QUALIFIED` status (with verified `consent_records`) are eligible for sync.
2. An internal adapter maps `business_contacts` -> JAS Contacts, `company_name` -> JAS Organizations, `business_requirements` -> JAS Opportunities, and `diagnostic_summary` / `requirement_reviews` -> JAS Evidence, preserving `source_tool_id` and `reference_code`.
3. Never auto-sync `PENDING_VERIFICATION` records into paying customer feeds.
