# Development Status — JAS Funnel

## 1. Purpose

Live tracking of project phases, deliverables, verification status, and blockers.

Related: [IMPLEMENTATION_PLAN.md](../05-engineering/IMPLEMENTATION_PLAN.md) | [OWNER_DECISIONS.md](OWNER_DECISIONS.md)

## 2. Current Phase Summary

- **Active Phase:** Phase 4 — Internal Management & Operational Foundations (Backend Complete) / Public Stitch UI Pending
- **Status:** `PHASE 4 BACKEND & DOCS COMPLETE (UNIT-VERIFIED) — PUBLIC STITCH UI NOT IMPLEMENTED — LIVE POSTGRESQL UNVERIFIED`
- **Application Foundation:** Initialized with Next.js (`^15.3.3`), React (`^19.1.0`), TypeScript (`^5.8.3`), Tailwind CSS (`^4.1.8`), Zod (`^3.25.46`), Drizzle ORM (`^0.44.2`) + `pg` (`^8.16.0`), Vitest (`^3.1.4`).
- **Implemented & Unit-Verified:**
  - Pure-TS calculation engine (`src/lib/calculator/`, `src/lib/requirements/category-suggestions.ts`, `src/lib/requirements/diagnostic-summary.ts`, `src/lib/research/normalization.ts`).
  - All 6 public API routes (`POST /api/requirements`, `POST /api/network/interests`, `POST /api/research`, `POST /api/events`, `GET /api/tools`, `GET /api/health`), normalization, SHA-256 deduplication, `Idempotency-Key` handling, 7-purpose consent recording (`src/lib/consent/service.ts`).
  - Phase 3B design-independent browser clients (`src/lib/client/{api,requirements,network,research,analytics,report-export,a11y}.ts`), React hooks (`src/hooks/{use-calculator,use-scenarios,use-submission,use-requirement-form,use-network-form,use-research-contribution}.ts`), and [COMPONENT_INVENTORY.md](../03-design/COMPONENT_INVENTORY.md).
  - Phase 3C owner-authorized visualization data/hook layers (`src/types/visualization.ts`, `src/lib/visualization/`, `src/hooks/use-visualization.ts`), and [VISUALIZATION_SPECIFICATION.md](../03-design/VISUALIZATION_SPECIFICATION.md).
  - Phase 4 backend & internal management foundations: operator authorization (`src/lib/internal/authorization.ts`, `INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"`), requirement review/qualification/routing (`src/lib/requirements/{review,qualification,routing}.ts`), network management (`src/lib/network/management.ts`), internal aggregate analytics & bounded CSV/JSON exports (`src/lib/internal/{analytics,exports}.ts`), consent withdrawal & retention lock (`src/lib/consent/{withdrawal,retention}.ts`), JAS v1 transfer contract (`src/lib/integrations/jas-adapter.ts`), operator CLI (`scripts/internal-management/cli.mjs`), and [INTERNAL_MANAGEMENT_SPECIFICATION.md](../03-design/INTERNAL_MANAGEMENT_SPECIFICATION.md).
  - `pnpm test`: **24 unit test files / 177 unit tests passing** (with mocked DB / mocked `fetch`; 4 integration test files / 9 tests skipped when `DATABASE_URL` is unset).
- **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):**
  - `database/migrations/0001_initial_schema.sql` & `0002_phase3a_idempotency_and_indexes.sql`, `pnpm db:check` (exits `0` skipping when unset), `pnpm db:check:strict` (exits `1` when `DATABASE_URL` is unset), `pnpm db:migrate`, `pnpm db:status`, and `src/tests/integration/{requirements,network,research,analytics}-db.test.ts` (4 files / 9 tests skipped when `DATABASE_URL` is unset).
  - **Local macOS Homebrew setup:** `brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, set `DATABASE_URL="postgresql://localhost:5432/jas_funnel_dev"` in `.env.local`.
- **Blocked / Deferred:**
  - Public UI pages (`/`, `/funnel`, `/requirements`, `/network`, `/about`, `/privacy`, `/terms`, `/thank-you`, `/sales-funnel-calculator` redirect) awaiting owner-approved Google Stitch UI (`STITCH-01` – `STITCH-06`) & brand hex tokens.
  - WorkOS / JAS staff SSO authentication (`UNVERIFIED`), `/api/admin/*` HTTP routes (zero public admin routes exist), legal retention policy (`PENDING_LEGAL_POLICY`), and main JAS Connect production sync (`jas-adapter.ts`).

## 3. Milestone Tracker

| Phase        | Description                                                                                                                                   | Status                                                            |
| :----------- | :-------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| **Phase 1**  | Complete Project Documentation + Technical Foundation (`src/`, DDL, `GET /api/health`, Vitest unit tests)                                     | `COMPLETED (DB CONNECTIVITY UNVERIFIED)`                          |
| **Phase 2**  | Pure TS calculation engine, diagnostics, scenarios, privacy-safe summary/research helpers & unit tests                                        | `COMPLETED (UNIT-VERIFIED)`                                       |
| **Phase 3A** | Backend APIs (`/api/requirements`, `/api/network/interests`, `/api/research`, `/api/events`, `/api/tools`), DDL 0002                          | `COMPLETED (UNIT-VERIFIED / LIVE DB UNVERIFIED)`                  |
| **Phase 3B** | Design-independent browser clients (`src/lib/client/`), React hooks (`src/hooks/`), `COMPONENT_INVENTORY.md` & client tests                   | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)`                  |
| **Phase 3C** | Owner-authorized visualization builders (`src/lib/visualization/`), `useVisualization`, `VISUALIZATION_SPECIFICATION.md` & QA                 | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)`                  |
| **Phase 4**  | Backend internal management, qualification/routing, exports & doc sync (`DONE (UNIT-VERIFIED)`); Public Stitch UI (`STITCH-01` – `STITCH-06`) | `BACKEND DONE / PUBLIC UI NOT IMPLEMENTED (PENDING OWNER STITCH)` |
| **Phase 5**  | Supporting pages, SEO, privacy controls & live PostgreSQL verification                                                                        | `NOT STARTED`                                                     |
| **Phase 6**  | Security/privacy audit, E2E verification, production build & GCP deployment prep                                                              | `NOT STARTED`                                                     |

## 4. Active Blockers / Dependencies

- Awaiting owner review of Phase 1 documentation and Stitch UI designs (`STITCH_PROMPTS.md`).
- JAS brand tokens, PostgreSQL connection details, and GCP deployment config remain `UNVERIFIED`.
