# Development Status — JAS Funnel

## 1. Purpose

Live tracking of project phases, deliverables, verification status, and blockers.

Related: [IMPLEMENTATION_PLAN.md](../05-engineering/IMPLEMENTATION_PLAN.md) | [OWNER_DECISIONS.md](OWNER_DECISIONS.md)

## 2. Current Phase Summary

- **Active Phase:** Release-Candidate Preparation — Public Stitch UI Implemented Locally; Awaiting Brand Assets, Legal Approval, Browser E2E & Cloud Provisioning
- **Status:** `RELEASE CANDIDATE LOCAL — BLOCKED ON BRAND ASSETS, LEGAL SIGN-OFF, E2E RUN & GCP DEPLOYMENT`
- **Application Foundation:** Next.js (`15.5.29`), React (`^19.1.0`), TypeScript (`^5.8.3`), Tailwind CSS (`^4.1.8`), Zod (`^3.25.46`), Drizzle ORM (`0.45.4`, patched `GHSA-gpj5-g38j-94v9`) + `pg` (`^8.16.0`), Vitest (`3.2.7`).
- **Implemented & Verified (Unit + Live Local PostgreSQL 17.12):**
  - Pure-TS calculation engine (`src/lib/calculator/`, `src/lib/requirements/category-suggestions.ts`, `src/lib/requirements/diagnostic-summary.ts`, `src/lib/research/normalization.ts`).
  - All 6 public API routes (`POST /api/requirements`, `POST /api/network/interests`, `POST /api/research`, `POST /api/events`, `GET /api/tools`, `GET /api/health`), normalization, SHA-256 deduplication, `Idempotency-Key` handling, 7-purpose consent recording (`src/lib/consent/service.ts`).
  - Phase 3B design-independent browser clients (`src/lib/client/{api,requirements,network,research,analytics,report-export,a11y}.ts`), React hooks (`src/hooks/{use-calculator,use-scenarios,use-submission,use-requirement-form,use-network-form,use-research-contribution}.ts`), and [COMPONENT_INVENTORY.md](../03-design/COMPONENT_INVENTORY.md).
  - Phase 3C owner-authorized visualization data/hook layers (`src/types/visualization.ts`, `src/lib/visualization/`, `src/hooks/use-visualization.ts`), and [VISUALIZATION_SPECIFICATION.md](../03-design/VISUALIZATION_SPECIFICATION.md).
  - Phase 4 backend & internal management foundations: operator authorization (`src/lib/internal/authorization.ts`, `INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"`), requirement review/qualification/routing (`src/lib/requirements/{review,qualification,routing}.ts`), network management (`src/lib/network/management.ts`), internal aggregate analytics & bounded CSV/JSON exports (`src/lib/internal/{analytics,exports}.ts`), consent withdrawal & retention lock (`src/lib/consent/{withdrawal,retention}.ts`), JAS v1 transfer contract (`src/lib/integrations/jas-adapter.ts`), operator CLI (`scripts/internal-management/cli.mjs` — `list-pending` verified against live `jas_funnel_dev`), and [INTERNAL_MANAGEMENT_SPECIFICATION.md](../03-design/INTERNAL_MANAGEMENT_SPECIFICATION.md).
  - Phase 5 & Phase 6 hardening, distributed rate limiting, SEO & release readiness: `Dockerfile` (`PORT=8080`, `output: "standalone"` in `next.config.ts`), `.dockerignore`, CSP/HSTS/security headers, `isAllowedOrigin` & `verifyTurnstileToken` (`src/lib/security/origin.ts`), `TRUSTED_PROXY_HOPS` & PostgreSQL-backed `checkRateLimitDistributed` (`src/lib/security/{rate-limit,rate-limit-pg}.ts`, `0003_phase6_rate_limit_buckets.sql`), structured logging (`src/lib/monitoring/logger.ts`), `robots.ts` / `sitemap.ts` / `src/lib/seo/metadata.ts`, neutral `error.tsx` / `not-found.tsx` boundaries, schema readiness probe in `GET /api/health`, [INFRASTRUCTURE_CONFIGURATION.md](../06-launch/INFRASTRUCTURE_CONFIGURATION.md), and `scripts/smoke-test.mjs`.
  - **Live Local PostgreSQL 17.12 (`jas_funnel_dev` via gitignored `.env.local`):** Migrations `0001`, `0002`, `0003` applied cleanly; all `5` PostgreSQL integration test suites (`analytics-db`, `network-db`, `rate-limit-db`, `requirements-db`, `research-db` — `11` integration tests) passed; live HTTP smoke test (`node scripts/smoke-test.mjs --base-url http://localhost:3100 --with-write`) passed (`GET /api/health` -> `200`, `POST /api/requirements` -> `201 REQ-2026-09A51A`, `CLI list-pending` verified, synthetic row cleaned up). `pnpm build`: standalone output `.next/standalone/server.js` verified.
  - **Public Stitch UI & E2E Specs (`src/app/`, `src/components/`, `src/tests/e2e/`):** All 7 public/legal routes (`/`, `/funnel`, `/requirements`, `/about`, `/privacy`, `/terms`, `/thank-you`) plus `/sales-funnel-calculator` redirect implemented; Playwright specs (`calculator.spec.ts`, `requirements-and-privacy.spec.ts`, `visual-motion-a11y.spec.ts`) added; `tsc --noEmit` and `27` unit test files (`208` tests) verified passing.
  - **Release Operations & Governance Docs:** [OWNER_RELEASE_SIGN_OFF_CHECKLIST.md](../06-launch/OWNER_RELEASE_SIGN_OFF_CHECKLIST.md) created (brand, 12-item legal, daily ops SOP, `JAS-TOOL-002` readiness); [RELEASE_READINESS_MATRIX.md](../05-engineering/RELEASE_READINESS_MATRIX.md) updated to Section 24 gate taxonomy.
- **Blocked / Deferred:**
  - Official JAS brand assets (`public/brand/` does not exist: `jas-logo.svg`, `jas-wordmark.svg`, `jas-icon.svg`, `favicon.ico`, `og-image.png` missing), verified Pantone hexes, and owner visual sign-off (`GATE 01`).
  - Browser E2E execution (`pnpm test:e2e`) and responsive/WCAG 2.1 AA/print-PDF sign-off (`GATE 02`).
  - Container image build/runtime verification & live GCP provisioning (`docker` and `gcloud` CLIs are not installed locally; Cloud Run/Cloud SQL/Secret Manager/Cloud Armor/Turnstile/DNS remain `UNVERIFIED`).
  - Legal retention policy (`PENDING_LEGAL_POLICY`), `/privacy` & `/terms` 12-item legal sign-off (`GATE 08`), WorkOS / JAS staff SSO authentication (`UNVERIFIED`), `/api/admin/*` HTTP routes (zero public admin routes exist), and main JAS Connect production sync (`jas-adapter.ts`).

## 3. Milestone Tracker

| Phase             | Description                                                                                                                                   | Status                                                            |
| :---------------- | :-------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| **Phase 1**       | Complete Project Documentation + Technical Foundation (`src/`, DDL, `GET /api/health`, Vitest unit tests)                                     | `COMPLETED (DB CONNECTIVITY UNVERIFIED)`                          |
| **Phase 2**       | Pure TS calculation engine, diagnostics, scenarios, privacy-safe summary/research helpers & unit tests                                        | `COMPLETED (UNIT-VERIFIED)`                                       |
| **Phase 3A**      | Backend APIs (`/api/requirements`, `/api/network/interests`, `/api/research`, `/api/events`, `/api/tools`), DDL 0002                          | `COMPLETED (UNIT-VERIFIED / LIVE DB UNVERIFIED)`                  |
| **Phase 3B**      | Design-independent browser clients (`src/lib/client/`), React hooks (`src/hooks/`), `COMPONENT_INVENTORY.md` & client tests                   | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)`                  |
| **Phase 3C**      | Owner-authorized visualization builders (`src/lib/visualization/`), `useVisualization`, `VISUALIZATION_SPECIFICATION.md` & QA                 | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)`                  |
| **Phase 4**       | Backend internal management, qualification/routing, exports & doc sync (`DONE (UNIT-VERIFIED)`); Public Stitch UI (`STITCH-01` – `STITCH-06`) | `BACKEND DONE / PUBLIC UI NOT IMPLEMENTED (PENDING OWNER STITCH)` |
| **Phase 5**       | Production hardening (`Dockerfile`, security headers, origin/Turnstile, SEO, logging), QA report, release matrix & launch runbooks            | `COMPLETED (UNIT & BUILD-VERIFIED / DB & STITCH UI PENDING)`      |
| **Phase 6**       | Local PostgreSQL 17.12 verification, PG rate limiting (`0003`), HTTP smoke test; container & GCP Cloud Run deployment pending                 | `LOCAL DB & SMOKE VERIFIED / DOCKER & GCP PENDING`                |
| **Stitch Import** | Imported & audited 7-page Stitch export (`14` HTML files, `design-system.md`), `MANIFEST.md`, component mapping & implementation plan         | `COMPLETED`                                                       |
| **RC Prep**       | Public Stitch UI routes, Playwright E2E specs, `OWNER_RELEASE_SIGN_OFF_CHECKLIST.md`, Section 24 `RELEASE_READINESS_MATRIX.md`                | `LOCAL RC READY / BRAND, LEGAL, E2E RUN & GCP DEPLOYMENT BLOCKED` |

## 4. Active Blockers / Dependencies

- Official JAS brand assets in `public/brand/` and verified Pantone hexes (`OWNER_RELEASE_SIGN_OFF_CHECKLIST.md` Section 2).
- 12-item legal & privacy sign-off for `/privacy`, `/terms`, and `RETENTION_POLICY_STATUS` (`OWNER_RELEASE_SIGN_OFF_CHECKLIST.md` Section 3).
- Playwright browser E2E run (`pnpm test:e2e`), `docker` container build/runtime test, and GCP Cloud Run/Cloud SQL/Cloud Armor/Turnstile/DNS provisioning.
