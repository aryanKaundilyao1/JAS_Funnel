# Development Status — JAS Funnel

## 1. Purpose

Live tracking of project phases, deliverables, verification status, and blockers.

Related: [IMPLEMENTATION_PLAN.md](../05-engineering/IMPLEMENTATION_PLAN.md) | [OWNER_DECISIONS.md](OWNER_DECISIONS.md)

## 2. Current Phase Summary

- **Active Phase:** Phase 3C — Owner-Authorized Visualization Data, Compatibility, Accessibility, Export & Hook Layer
- **Status:** `PHASE 3C COMPLETE (UNIT-VERIFIED) — PUBLIC UI PAGES NOT IMPLEMENTED (AWAITING STITCH) — LIVE POSTGRESQL UNVERIFIED`
- **Application Foundation:** Initialized with Next.js 15.5.29, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5, Zod 3.25.76, Drizzle ORM 0.44.7 + `pg` 8.23.1, Vitest 3.2.7 (`pnpm` 12.23.0, Node `v24.13.1`).
- **Implemented & Unit-Verified:**
  - Pure-TS calculation engine (`src/lib/calculator/`, `src/lib/requirements/category-suggestions.ts`, `src/lib/requirements/diagnostic-summary.ts`, `src/lib/research/normalization.ts`).
  - All 6 API routes (`POST /api/requirements`, `POST /api/network/interests`, `POST /api/research`, `POST /api/events`, `GET /api/tools`, `GET /api/health`), normalization, SHA-256 deduplication, `Idempotency-Key` handling, 7-purpose consent recording (`src/lib/consent/service.ts`), and `jas-adapter.ts` boundary stub.
  - Phase 3B design-independent browser clients (`src/lib/client/{api,requirements,network,research,analytics,report-export,a11y}.ts`), React hooks (`src/hooks/{use-calculator,use-scenarios,use-submission,use-requirement-form,use-network-form,use-research-contribution}.ts`), and [COMPONENT_INVENTORY.md](../03-design/COMPONENT_INVENTORY.md).
  - Phase 3C owner-authorized visualization data/hook layers (`src/types/visualization.ts`, `src/lib/visualization/{index,registry,compatibility,funnel-data,comparison-data,revenue-data,pictorial-data,scenario-data,sensitivity-data,accessibility,export}.ts`, `src/hooks/use-visualization.ts`), visualization analytics allowlist updates (`visualization_changed`, `scenario_comparison_viewed`, `chart_exported`), and [VISUALIZATION_SPECIFICATION.md](../03-design/VISUALIZATION_SPECIFICATION.md).
  - `pnpm test`: **19 unit test files / 144 unit tests passing** (with mocked DB / mocked `fetch`; 1 live-DB integration test skipped when `DATABASE_URL` is unset).
- **Not Implemented (Pending Owner Stitch):**
  - Public UI pages (`/`, `/funnel`, `/requirements`, `/network`, `/about`, `/privacy`, `/terms`, `/thank-you`, `/sales-funnel-calculator` redirect) and visual components.
- **Implemented & Unverified (Live PostgreSQL):**
  - `database/migrations/0001_initial_schema.sql` & `0002_phase3a_idempotency_and_indexes.sql`, `pnpm db:check`, `pnpm db:migrate`, and `src/tests/integration/requirements-db.test.ts` (skipped when `DATABASE_URL` is unset).
- **Deferred / Blocked:**
  - Owner-approved Google Stitch UI (`STITCH-01` – `STITCH-06`) & brand hex tokens.
  - Main JAS Connect production sync (`jas-adapter.ts` deferred until main schemas are verified).

## 3. Milestone Tracker

| Phase        | Description                                                                                                                   | Status                                           |
| :----------- | :---------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------- |
| **Phase 1**  | Complete Project Documentation + Technical Foundation (`src/`, DDL, `GET /api/health`, Vitest unit tests)                     | `COMPLETED (DB CONNECTIVITY UNVERIFIED)`         |
| **Phase 2**  | Pure TS calculation engine, diagnostics, scenarios, privacy-safe summary/research helpers & unit tests                        | `COMPLETED (UNIT-VERIFIED)`                      |
| **Phase 3A** | Backend APIs (`/api/requirements`, `/api/network/interests`, `/api/research`, `/api/events`, `/api/tools`), DDL 0002          | `COMPLETED (UNIT-VERIFIED / LIVE DB UNVERIFIED)` |
| **Phase 3B** | Design-independent browser clients (`src/lib/client/`), React hooks (`src/hooks/`), `COMPONENT_INVENTORY.md` & client tests   | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)` |
| **Phase 3C** | Owner-authorized visualization builders (`src/lib/visualization/`), `useVisualization`, `VISUALIZATION_SPECIFICATION.md` & QA | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)` |
| **Phase 4**  | Owner-approved Google Stitch UI (`STITCH-01` – `STITCH-06`), brand tokens & interactive calculator/intake frontend            | `NOT IMPLEMENTED (PENDING OWNER STITCH)`         |
| **Phase 5**  | Supporting pages, SEO, privacy controls & live PostgreSQL verification                                                        | `NOT STARTED`                                    |
| **Phase 6**  | Security/privacy audit, E2E verification, production build & GCP deployment prep                                              | `NOT STARTED`                                    |

## 4. Active Blockers / Dependencies

- Awaiting owner review of Phase 1 documentation and Stitch UI designs (`STITCH_PROMPTS.md`).
- JAS brand tokens, PostgreSQL connection details, and GCP deployment config remain `UNVERIFIED`.
