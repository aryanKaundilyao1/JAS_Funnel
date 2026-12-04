# Development Status — JAS Funnel

## 1. Purpose

Live tracking of project phases, deliverables, verification status, and blockers.

Related: [IMPLEMENTATION_PLAN.md](../05-engineering/IMPLEMENTATION_PLAN.md) | [OWNER_DECISIONS.md](OWNER_DECISIONS.md)

## 2. Current Phase Summary

- **Active Phase:** Phase 5 — Production Hardening, QA & Release Readiness (Backend/Infra Prep Complete) / Public Stitch UI Pending
- **Status:** `PHASE 5 HARDENING & RELEASE DOCS COMPLETE (UNIT & BUILD-VERIFIED) — PUBLIC STITCH UI NOT IMPLEMENTED — LIVE POSTGRESQL UNVERIFIED`
- **Application Foundation:** Next.js (`15.5.29`), React (`^19.1.0`), TypeScript (`^5.8.3`), Tailwind CSS (`^4.1.8`), Zod (`^3.25.46`), Drizzle ORM (`0.45.4`, patched `GHSA-gpj5-g38j-94v9`) + `pg` (`^8.16.0`), Vitest (`3.2.7`).
- **Implemented & Unit-Verified:**
  - Pure-TS calculation engine (`src/lib/calculator/`, `src/lib/requirements/category-suggestions.ts`, `src/lib/requirements/diagnostic-summary.ts`, `src/lib/research/normalization.ts`).
  - All 6 public API routes (`POST /api/requirements`, `POST /api/network/interests`, `POST /api/research`, `POST /api/events`, `GET /api/tools`, `GET /api/health`), normalization, SHA-256 deduplication, `Idempotency-Key` handling, 7-purpose consent recording (`src/lib/consent/service.ts`).
  - Phase 3B design-independent browser clients (`src/lib/client/{api,requirements,network,research,analytics,report-export,a11y}.ts`), React hooks (`src/hooks/{use-calculator,use-scenarios,use-submission,use-requirement-form,use-network-form,use-research-contribution}.ts`), and [COMPONENT_INVENTORY.md](../03-design/COMPONENT_INVENTORY.md).
  - Phase 3C owner-authorized visualization data/hook layers (`src/types/visualization.ts`, `src/lib/visualization/`, `src/hooks/use-visualization.ts`), and [VISUALIZATION_SPECIFICATION.md](../03-design/VISUALIZATION_SPECIFICATION.md).
  - Phase 4 backend & internal management foundations: operator authorization (`src/lib/internal/authorization.ts`, `INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"`), requirement review/qualification/routing (`src/lib/requirements/{review,qualification,routing}.ts`), network management (`src/lib/network/management.ts`), internal aggregate analytics & bounded CSV/JSON exports (`src/lib/internal/{analytics,exports}.ts`), consent withdrawal & retention lock (`src/lib/consent/{withdrawal,retention}.ts`), JAS v1 transfer contract (`src/lib/integrations/jas-adapter.ts`), operator CLI (`scripts/internal-management/cli.mjs`), and [INTERNAL_MANAGEMENT_SPECIFICATION.md](../03-design/INTERNAL_MANAGEMENT_SPECIFICATION.md).
  - Phase 5 production hardening, SEO & release readiness: `Dockerfile` (`PORT=8080`, `output: "standalone"` in `next.config.ts`), `.dockerignore`, CSP/HSTS/security headers, `isAllowedOrigin` & `verifyTurnstileToken` (`src/lib/security/origin.ts`), `TRUSTED_PROXY_HOPS` (`src/lib/security/rate-limit.ts`), structured logging (`src/lib/monitoring/logger.ts`), `robots.ts` / `sitemap.ts` / `src/lib/seo/metadata.ts` (`NEXT_PUBLIC_ALLOW_INDEXING`), neutral `error.tsx` / `not-found.tsx` boundaries, schema readiness probe in `GET /api/health`, and Phase 5 release/QA/security/runbook documentation ([RELEASE_READINESS_MATRIX.md](../05-engineering/RELEASE_READINESS_MATRIX.md), [FINAL_QA_REPORT.md](../05-engineering/FINAL_QA_REPORT.md), [PRODUCTION_SECURITY_REVIEW.md](../05-engineering/PRODUCTION_SECURITY_REVIEW.md)).
  - `pnpm test`: **26 unit test files / 203 unit tests passing** (with mocked DB / mocked `fetch`; 4 integration test files / 9 tests skipped when `DATABASE_URL` is unset). `pnpm build`: standalone output `.next/standalone/server.js` verified.
- **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):**
  - `database/migrations/0001_initial_schema.sql` & `0002_phase3a_idempotency_and_indexes.sql`, `pnpm db:check` (exits `0` skipping when unset), `pnpm db:check:strict` (exits `1` when `DATABASE_URL` is unset), `pnpm db:migrate`, `pnpm db:status`, and `src/tests/integration/{requirements,network,research,analytics}-db.test.ts` (4 files / 9 tests skipped when `DATABASE_URL` is unset).
  - **Local macOS Homebrew setup:** `brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, set `DATABASE_URL="postgresql://localhost:5432/jas_funnel_dev"` in `.env.local`.
- **Blocked / Deferred:**
  - Public UI pages (`/`, `/funnel`, `/requirements`, `/network`, `/about`, `/privacy`, `/terms`, `/thank-you`, `/sales-funnel-calculator` redirect) and browser E2E/a11y/responsive checks (`PENDING_STITCH_UI` — awaiting owner-approved `STITCH-01` – `STITCH-06` & brand hex tokens).
  - WorkOS / JAS staff SSO authentication (`UNVERIFIED`), `/api/admin/*` HTTP routes (zero public admin routes exist), legal retention policy (`PENDING_LEGAL_POLICY`), GCP Cloud Run/Cloud SQL/Cloud Armor/DNS setup, and main JAS Connect production sync (`jas-adapter.ts`).

## 3. Milestone Tracker

| Phase        | Description                                                                                                                                   | Status                                                            |
| :----------- | :-------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| **Phase 1**  | Complete Project Documentation + Technical Foundation (`src/`, DDL, `GET /api/health`, Vitest unit tests)                                     | `COMPLETED (DB CONNECTIVITY UNVERIFIED)`                          |
| **Phase 2**  | Pure TS calculation engine, diagnostics, scenarios, privacy-safe summary/research helpers & unit tests                                        | `COMPLETED (UNIT-VERIFIED)`                                       |
| **Phase 3A** | Backend APIs (`/api/requirements`, `/api/network/interests`, `/api/research`, `/api/events`, `/api/tools`), DDL 0002                          | `COMPLETED (UNIT-VERIFIED / LIVE DB UNVERIFIED)`                  |
| **Phase 3B** | Design-independent browser clients (`src/lib/client/`), React hooks (`src/hooks/`), `COMPONENT_INVENTORY.md` & client tests                   | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)`                  |
| **Phase 3C** | Owner-authorized visualization builders (`src/lib/visualization/`), `useVisualization`, `VISUALIZATION_SPECIFICATION.md` & QA                 | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)`                  |
| **Phase 4**  | Backend internal management, qualification/routing, exports & doc sync (`DONE (UNIT-VERIFIED)`); Public Stitch UI (`STITCH-01` – `STITCH-06`) | `BACKEND DONE / PUBLIC UI NOT IMPLEMENTED (PENDING OWNER STITCH)` |
| **Phase 5**  | Production hardening (`Dockerfile`, security headers, origin/Turnstile, SEO, logging), QA report, release matrix & launch runbooks            | `COMPLETED (UNIT & BUILD-VERIFIED / DB & STITCH UI PENDING)`      |
| **Phase 6**  | Live PostgreSQL integration, Stitch UI E2E/a11y/responsive verification & GCP Cloud Run deployment                                            | `BLOCKED (PENDING STITCH UI, LIVE DB & GCP CONFIG)`               |

## 4. Active Blockers / Dependencies

- Awaiting owner review of Phase 1 documentation and Stitch UI designs (`STITCH_PROMPTS.md`).
- JAS brand tokens, PostgreSQL connection details, and GCP deployment config remain `UNVERIFIED`.
