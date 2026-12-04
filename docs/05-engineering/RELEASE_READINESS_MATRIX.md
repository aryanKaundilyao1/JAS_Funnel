# Release Readiness Matrix — JAS Funnel

## 1. Purpose

Provide an independent Phase 6 release-readiness classification across all 21 `JAS-TOOL-001` features and the 12 mandatory release gates before production deployment to `tools.jasconnect.co.in`.

Related: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) | [PRODUCTION_SECURITY_REVIEW.md](PRODUCTION_SECURITY_REVIEW.md) | [LAUNCH_CHECKLIST.md](../06-launch/LAUNCH_CHECKLIST.md)

> **Overall Release Verdict:** `BLOCKED — NOT READY FOR PRODUCTION LAUNCH`
>
> Core calculation, API, security hardening, PostgreSQL-backed distributed rate limiting (`0003_phase6_rate_limit_buckets.sql`, `src/lib/security/rate-limit-pg.ts`), internal management CLI, SEO foundations, standalone build (`next build`), and live local PostgreSQL 17.12 (`jas_funnel_dev`) verification are complete. All 5 PostgreSQL integration test suites (`11` integration tests) and the live HTTP smoke test (`node scripts/smoke-test.mjs --base-url http://localhost:3100 --with-write`) passed against `jas_funnel_dev`. Production launch remains blocked on:
>
> 1. Owner-approved Google Stitch UI (`STITCH-01` – `STITCH-06`) and brand hex tokens (`FRONTEND_DESIGN_PENDING`), plus browser E2E/responsive/a11y checks.
> 2. GCP Cloud Run / Cloud SQL / Secret Manager / Cloud Armor / Turnstile / DNS configuration (`PRODUCTION_CONFIGURATION_PENDING`), and container runtime verification (`docker` and `gcloud` CLIs are not installed locally).
> 3. Owner/legal approval for `/privacy`, `/terms`, and data retention windows (`PENDING_LEGAL_POLICY`).
> 4. Internal staff SSO (`WorkOS` / JAS SSO) integration (`UNVERIFIED`) for any future `/api/admin/*` routes.

---

## 2. Classification Legend

| Status Label                       | Meaning                                                                                     |
| :--------------------------------- | :------------------------------------------------------------------------------------------ |
| `IMPLEMENTED_AND_VERIFIED`         | Implemented and verified end-to-end against real runtime/build/infrastructure targets.      |
| `IMPLEMENTED_UNIT_VERIFIED`        | Implemented and verified by automated unit tests (with mocked DB/`fetch` where applicable). |
| `DATABASE_VERIFICATION_PENDING`    | Implemented and unit-verified, but live PostgreSQL migration/integration tests not yet run. |
| `FRONTEND_DESIGN_PENDING`          | Blocked awaiting owner-approved Google Stitch designs (`STITCH-01` – `STITCH-06`) & tokens. |
| `FRONTEND_INTEGRATION_PENDING`     | Backend/hooks/clients ready; public React page wiring pending Stitch UI implementation.     |
| `PRODUCTION_CONFIGURATION_PENDING` | Code/Dockerfile/runbooks ready; awaiting GCP project, Secret Manager, Cloud SQL, DNS, etc.  |
| `BLOCKED`                          | Cannot proceed due to missing external dependency, owner decision, or upstream gate.        |
| `DEFERRED`                         | Intentionally excluded from MVP scope (`P2` / post-MVP).                                    |

---

## 3. Feature Readiness Matrix (All 21 Features)

| #   | Feature ID    | Feature Name                                                                      | Primary Implementation & Evidence                                                                                     | Classification                                                                     |
| :-- | :------------ | :-------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| 1   | `JF-CALC-001` | Core reverse-funnel math (Total Target & Incremental Gap)                         | `src/lib/calculator/`, `calculator-core.test.ts`, `calculator-engine.test.ts`                                         | `IMPLEMENTED_UNIT_VERIFIED`                                                        |
| 2   | `JF-CALC-002` | Edge-case handling (0 target, 0 deal value, 0/missing %)                          | `src/lib/calculator/`, `calculator-core.test.ts` (zero/impossible states, no `NaN`/`Infinity`)                        | `IMPLEMENTED_UNIT_VERIFIED`                                                        |
| 3   | `JF-CALC-003` | Interactive conversion sliders & scenario comparison                              | `src/hooks/use-calculator.ts`, `use-scenarios.ts`, `src/lib/visualization/`, `scenarios.test.ts`                      | `FRONTEND_INTEGRATION_PENDING`                                                     |
| 4   | `JF-CALC-004` | Deterministic rule-based diagnostics & action plan                                | `src/lib/calculator/`, `diagnostics-and-action-plan.test.ts`                                                          | `IMPLEMENTED_UNIT_VERIFIED`                                                        |
| 5   | `JF-CALC-005` | Report export (Copy, Print, Browser Save as PDF)                                  | `src/lib/client/report-export.ts`, `src/lib/visualization/export.ts`, `visualization-export.test.ts`                  | `FRONTEND_INTEGRATION_PENDING`                                                     |
| 6   | `JF-CALC-006` | Optional browser-only (`localStorage`) persistence & reset                        | `src/hooks/use-calculator.ts`, `client-integration.test.ts`                                                           | `FRONTEND_INTEGRATION_PENDING`                                                     |
| 7   | `JF-CALC-007` | Extended 9-stage funnel & CAC / gross margin modeling                             | Excluded from MVP (`PRD.md` Section 4, `MVP_SCOPE.md`)                                                                | `DEFERRED`                                                                         |
| 8   | `JF-REQ-001`  | Reusable universal business requirement intake form & API                         | `src/app/api/requirements/route.ts`, `requirements-api.test.ts`, `requirements-db.test.ts`, live HTTP smoke test      | `IMPLEMENTED_AND_VERIFIED` (Backend & live local PG; UI `FRONTEND_DESIGN_PENDING`) |
| 9   | `JF-REQ-002`  | Optional, previewed diagnostic attachment & consent                               | `src/lib/requirements/diagnostic-summary.ts`, `src/hooks/use-requirement-form.ts`, `use-submission.ts`                | `FRONTEND_INTEGRATION_PENDING`                                                     |
| 10  | `JF-REQ-003`  | Unique submission reference (`REQ-...`) & `/thank-you`                            | `src/lib/requirements/service.ts`, `src/lib/seo/metadata.ts` (`noIndex` on `/thank-you`); UI pending                  | `FRONTEND_INTEGRATION_PENDING`                                                     |
| 11  | `JF-NET-001`  | JAS Community links (`jasconnect.co.in/community`)                                | `src/lib/env.ts` (`NEXT_PUBLIC_JAS_COMMUNITY_URL`), `src/hooks/use-network-form.ts`; UI pending                       | `FRONTEND_DESIGN_PENDING`                                                          |
| 12  | `JF-NET-002`  | Contributor & service-provider interest forms & API                               | `src/app/api/network/interests/route.ts`, `network-research-analytics-api.test.ts`, `network-db.test.ts`              | `IMPLEMENTED_AND_VERIFIED` (Backend & live local PG; UI `FRONTEND_DESIGN_PENDING`) |
| 13  | `JF-DATA-001` | 6-layer data separation & non-preselected consent records                         | `database/migrations/0001`–`0003`, `src/lib/consent/service.ts`, `requirements-db.test.ts`                            | `IMPLEMENTED_AND_VERIFIED` (Technical PG persistence; UI & legal policy pending)   |
| 14  | `JF-DATA-002` | Privacy-aware analytics (no PII, no calculator inputs)                            | `src/app/api/events/route.ts`, `src/lib/client/analytics.ts`, `analytics-db.test.ts`                                  | `IMPLEMENTED_AND_VERIFIED` (Backend & live local PG; UI `FRONTEND_DESIGN_PENDING`) |
| 15  | `JF-DATA-003` | Optional categorized research contribution (banded)                               | `src/app/api/research/route.ts`, `src/lib/research/normalization.ts`, `research-db.test.ts`                           | `IMPLEMENTED_AND_VERIFIED` (Backend & live local PG; UI `FRONTEND_DESIGN_PENDING`) |
| 16  | `JF-UI-001`   | Shared navbar, footer, tool registry, homepage (`/`)                              | `src/config/tools.ts`, `src/app/api/tools/route.ts`, `src/app/page.tsx` (neutral shell only)                          | `FRONTEND_DESIGN_PENDING`                                                          |
| 17  | `JF-UI-002`   | Owner-approved Stitch UI for all public & legal routes                            | `src/app/error.tsx`, `not-found.tsx`, `robots.ts`, `sitemap.ts` ready; Stitch pages not built                         | `FRONTEND_DESIGN_PENDING`                                                          |
| 18  | `JF-SEC-001`  | Zod validation, rate limiting, duplicate hash, origin/Turnstile/headers/redaction | `src/lib/security/{index,origin,rate-limit,rate-limit-pg}.ts`, `0003_*`, `rate-limit-db.test.ts`, `next.config.ts`    | `IMPLEMENTED_AND_VERIFIED` (PG rate limit verified; Cloud Armor/Turnstile pending) |
| 19  | `JF-INT-001`  | Subdomain `tools.jasconnect.co.in` & JAS verification                             | `src/lib/seo/metadata.ts` (`DEFAULT_APP_URL`), `src/lib/integrations/jas-adapter.ts` (`UNVERIFIED`)                   | `PRODUCTION_CONFIGURATION_PENDING`                                                 |
| 20  | `JF-INT-002`  | Internal management, qualification/routing, exports & CLI                         | `src/lib/internal/*`, `src/lib/requirements/{review,qualification,routing}.ts`, `scripts/internal-management/cli.mjs` | `IMPLEMENTED_UNIT_VERIFIED` (CLI verified on local DB; Staff SSO `UNVERIFIED`)     |
| 21  | `JF-DEP-001`  | GCP Cloud Run, Cloud SQL, Secret Manager, health, rollback                        | `Dockerfile`, `.dockerignore`, `next.config.ts`, `src/app/api/health/route.ts`, `scripts/smoke-test.mjs`              | `PRODUCTION_CONFIGURATION_PENDING` (`docker`/`gcloud` not installed locally)       |

---

## 4. Mandatory Release Gates (`GATE 01` – `GATE 12`)

| Gate ID   | Gate Name                                             | Status               | Evidence & Exact Observation                                                                                                                                                                                                         |
| :-------- | :---------------------------------------------------- | :------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GATE 01` | Owner-Approved Google Stitch UI & Brand Tokens        | `BLOCKED`            | `STITCH-01` – `STITCH-06` designs and JAS brand hex tokens not yet provided; public routes (`/funnel`, `/requirements`, `/network`, `/about`, `/privacy`, `/terms`, `/thank-you`) not implemented (`FRONTEND_DESIGN_PENDING`).       |
| `GATE 02` | Browser E2E, Responsive & Visual Accessibility Checks | `BLOCKED`            | Cannot execute browser E2E, `375px`/`1280px` responsive, WCAG 2.1 AA visual contrast, or print/PDF checks while `GATE 01` is `PENDING_STITCH_UI`.                                                                                    |
| `GATE 03` | Live PostgreSQL Persistence & Migrations              | `PASS`               | **Local PostgreSQL 17.12 (`jas_funnel_dev`):** Migrations `0001_initial_schema.sql`, `0002_phase3a_idempotency_and_indexes.sql`, and `0003_phase6_rate_limit_buckets.sql` applied cleanly. Cloud SQL provisioning pending.           |
| `GATE 04` | Backend Requirement Submission & Persistence          | `PASS`               | **Local DB & HTTP verified:** `requirements-db.test.ts` passed; live `POST /api/requirements` returned `201 REQ-2026-09A51A` against `jas_funnel_dev` (synthetic row cleaned up).                                                    |
| `GATE 05` | Consent Persistence & Non-Preselected UI Controls     | `UNIT_VERIFIED_ONLY` | Technical `consent_records` persistence verified in live local PostgreSQL (`requirements-db.test.ts`); non-preselected UI checkboxes verified in hook unit tests only (`STITCH-01`–`STITCH-06` UI pending).                          |
| `GATE 06` | Internal Operator CLI & Management Services           | `PASS`               | `scripts/internal-management/cli.mjs` (`list-pending`) retrieved live `REQ-2026-09A51A` from `jas_funnel_dev` cleanly. Note: WorkOS / JAS staff SSO (`INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"`) and `/api/admin/*` deferred. |
| `GATE 07` | Edge Rate Limiting (Cloud Armor) & Turnstile          | `BLOCKED`            | PostgreSQL-backed `checkRateLimitDistributed` (`rate_limit_buckets`, `rate-limit-db.test.ts`) verified locally, but GCP Cloud Armor edge rules and Cloudflare Turnstile keys remain `UNVERIFIED` / pending cloud setup.              |
| `GATE 08` | Legal Copy & Data Retention Policy Approval           | `BLOCKED`            | `RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY"` in `src/lib/consent/retention.ts`; `/privacy` and `/terms` copy pending owner/legal sign-off.                                                                                     |
| `GATE 09` | Formatting, Lint, Typecheck, Tests & Standalone Build | `PASS`               | `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` (`.next/standalone/server.js`), all unit tests, and all `5` PostgreSQL integration test suites (`11` integration tests) passed against `jas_funnel_dev`.            |
| `GATE 10` | Deployment Config & Live HTTP Smoke Test              | `PASS`               | `Dockerfile` (`PORT=8080`), `.dockerignore`, [INFRASTRUCTURE_CONFIGURATION.md](../06-launch/INFRASTRUCTURE_CONFIGURATION.md), and `node scripts/smoke-test.mjs --base-url http://localhost:3100 --with-write` passed locally.        |
| `GATE 11` | Container Runtime (`docker`) & Cloud Security / GCP   | `BLOCKED`            | `docker` and `gcloud` CLIs are **not installed** locally; container image build/runtime smoke test, Cloud Run, Cloud SQL, Secret Manager, and `tools.jasconnect.co.in` DNS remain `BLOCKED` / `UNVERIFIED`.                          |
| `GATE 12` | Post-Deploy Health, Live Submission & Owner Sign-Off  | `BLOCKED`            | Post-deployment gate: requires live Cloud Run `GET https://tools.jasconnect.co.in/api/health` (`200 OK`, `submissionsOperational: true`), controlled production test row, and explicit owner release approval.                       |
