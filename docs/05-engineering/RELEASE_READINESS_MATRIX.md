# Release Readiness Matrix — JAS Funnel

## 1. Purpose

Provide an independent Phase 5 release-readiness classification across all 21 `JAS-TOOL-001` features and the 12 mandatory release gates before production deployment to `tools.jasconnect.co.in`.

Related: [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md) | [PRODUCTION_SECURITY_REVIEW.md](PRODUCTION_SECURITY_REVIEW.md) | [LAUNCH_CHECKLIST.md](../06-launch/LAUNCH_CHECKLIST.md)

> **Overall Release Verdict:** `BLOCKED — NOT READY FOR PRODUCTION LAUNCH`
>
> Core calculation, API, security hardening, internal management services, SEO foundations, and standalone build (`next build`) are implemented and unit-verified (`26` unit test files / `203` unit tests passing). Production launch remains blocked on:
>
> 1. Live PostgreSQL verification (`DATABASE_URL` unset; `4` integration test files / `9` tests skipped; `pnpm db:check:strict` exits `1`).
> 2. Owner-approved Google Stitch UI (`STITCH-01` – `STITCH-06`) and brand hex tokens (`PENDING_STITCH_UI`).
> 3. GCP Cloud Run / Cloud SQL / Secret Manager / Cloud Armor / DNS configuration (`PRODUCTION_CONFIGURATION_PENDING`).
> 4. Owner/legal approval for `/privacy`, `/terms`, and data retention windows (`PENDING_LEGAL_POLICY`).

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

| #   | Feature ID    | Feature Name                                                                      | Primary Implementation & Evidence                                                                                     | Classification                             |
| :-- | :------------ | :-------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- | :----------------------------------------- |
| 1   | `JF-CALC-001` | Core reverse-funnel math (Total Target & Incremental Gap)                         | `src/lib/calculator/`, `calculator-core.test.ts`, `calculator-engine.test.ts`                                         | `IMPLEMENTED_UNIT_VERIFIED`                |
| 2   | `JF-CALC-002` | Edge-case handling (0 target, 0 deal value, 0/missing %)                          | `src/lib/calculator/`, `calculator-core.test.ts` (zero/impossible states, no `NaN`/`Infinity`)                        | `IMPLEMENTED_UNIT_VERIFIED`                |
| 3   | `JF-CALC-003` | Interactive conversion sliders & scenario comparison                              | `src/hooks/use-calculator.ts`, `use-scenarios.ts`, `src/lib/visualization/`, `scenarios.test.ts`                      | `FRONTEND_INTEGRATION_PENDING`             |
| 4   | `JF-CALC-004` | Deterministic rule-based diagnostics & action plan                                | `src/lib/calculator/`, `diagnostics-and-action-plan.test.ts`                                                          | `IMPLEMENTED_UNIT_VERIFIED`                |
| 5   | `JF-CALC-005` | Report export (Copy, Print, Browser Save as PDF)                                  | `src/lib/client/report-export.ts`, `src/lib/visualization/export.ts`, `visualization-export.test.ts`                  | `FRONTEND_INTEGRATION_PENDING`             |
| 6   | `JF-CALC-006` | Optional browser-only (`localStorage`) persistence & reset                        | `src/hooks/use-calculator.ts`, `client-integration.test.ts`                                                           | `FRONTEND_INTEGRATION_PENDING`             |
| 7   | `JF-CALC-007` | Extended 9-stage funnel & CAC / gross margin modeling                             | Excluded from MVP (`PRD.md` Section 4, `MVP_SCOPE.md`)                                                                | `DEFERRED`                                 |
| 8   | `JF-REQ-001`  | Reusable universal business requirement intake form & API                         | `src/app/api/requirements/route.ts`, `src/lib/requirements/service.ts`, `requirements-api.test.ts`                    | `DATABASE_VERIFICATION_PENDING`            |
| 9   | `JF-REQ-002`  | Optional, previewed diagnostic attachment & consent                               | `src/lib/requirements/diagnostic-summary.ts`, `src/hooks/use-requirement-form.ts`, `use-submission.ts`                | `FRONTEND_INTEGRATION_PENDING`             |
| 10  | `JF-REQ-003`  | Unique submission reference (`REQ-...`) & `/thank-you`                            | `src/lib/requirements/service.ts`, `src/lib/seo/metadata.ts` (`noIndex` on `/thank-you`); UI pending                  | `FRONTEND_INTEGRATION_PENDING`             |
| 11  | `JF-NET-001`  | JAS Community links (`jasconnect.co.in/community`)                                | `src/lib/env.ts` (`NEXT_PUBLIC_JAS_COMMUNITY_URL`), `src/hooks/use-network-form.ts`; UI pending                       | `FRONTEND_DESIGN_PENDING`                  |
| 12  | `JF-NET-002`  | Contributor & service-provider interest forms & API                               | `src/app/api/network/interests/route.ts`, `network-research-analytics-api.test.ts`                                    | `DATABASE_VERIFICATION_PENDING`            |
| 13  | `JF-DATA-001` | 6-layer data separation & non-preselected consent records                         | `database/migrations/0001_initial_schema.sql`, `0002_*`, `src/lib/consent/service.ts`                                 | `DATABASE_VERIFICATION_PENDING`            |
| 14  | `JF-DATA-002` | Privacy-aware analytics (no PII, no calculator inputs)                            | `src/app/api/events/route.ts`, `src/lib/client/analytics.ts`, `privacy-and-normalization.test.ts`                     | `DATABASE_VERIFICATION_PENDING`            |
| 15  | `JF-DATA-003` | Optional categorized research contribution (banded)                               | `src/app/api/research/route.ts`, `src/lib/research/normalization.ts`, `src/hooks/use-research-contribution.ts`        | `DATABASE_VERIFICATION_PENDING`            |
| 16  | `JF-UI-001`   | Shared navbar, footer, tool registry, homepage (`/`)                              | `src/config/tools.ts`, `src/app/api/tools/route.ts`, `src/app/page.tsx` (neutral shell only)                          | `FRONTEND_DESIGN_PENDING`                  |
| 17  | `JF-UI-002`   | Owner-approved Stitch UI for all public & legal routes                            | `src/app/error.tsx`, `not-found.tsx`, `robots.ts`, `sitemap.ts` ready; Stitch pages not built                         | `FRONTEND_DESIGN_PENDING`                  |
| 18  | `JF-SEC-001`  | Zod validation, rate limiting, duplicate hash, origin/Turnstile/headers/redaction | `src/lib/security/{index,origin,rate-limit}.ts`, `next.config.ts`, `security-hardening.test.ts`                       | `IMPLEMENTED_UNIT_VERIFIED`                |
| 19  | `JF-INT-001`  | Subdomain `tools.jasconnect.co.in` & JAS verification                             | `src/lib/seo/metadata.ts` (`DEFAULT_APP_URL`), `src/lib/integrations/jas-adapter.ts` (`UNVERIFIED`)                   | `PRODUCTION_CONFIGURATION_PENDING`         |
| 20  | `JF-INT-002`  | Internal management, qualification/routing, exports & CLI                         | `src/lib/internal/*`, `src/lib/requirements/{review,qualification,routing}.ts`, `scripts/internal-management/cli.mjs` | `BLOCKED` (Staff SSO & live DB unverified) |
| 21  | `JF-DEP-001`  | GCP Cloud Run, Cloud SQL, Secret Manager, health, rollback                        | `Dockerfile`, `.dockerignore`, `next.config.ts` (`output: "standalone"`), `src/app/api/health/route.ts`               | `PRODUCTION_CONFIGURATION_PENDING`         |

---

## 4. Mandatory Release Gates (`GATE 01` – `GATE 12`)

| Gate ID   | Gate Name                                             | Status               | Evidence & Exact Observation                                                                                                                                                                                                                                                  |
| :-------- | :---------------------------------------------------- | :------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GATE 01` | Code Formatting, ESLint & TypeScript Typecheck        | `PASS`               | `pnpm format:check`, `pnpm lint` (`eslint .`), and `pnpm typecheck` (`tsc --noEmit`) all exited `0`.                                                                                                                                                                          |
| `GATE 02` | Automated Unit Test Suite & Reference Calculation     | `PASS`               | `pnpm test` (`vitest run`): **26 unit test files / 203 unit tests passed** (includes `JF-TEST-001`, `002`, `003`, `005`, security, SEO, monitoring).                                                                                                                          |
| `GATE 03` | Production Standalone Build & Container Definition    | `PASS`               | `pnpm build` (`next build` v15.5.29) exited `0`, generating `.next/standalone/server.js`; `Dockerfile` configured for `PORT=8080`.                                                                                                                                            |
| `GATE 04` | Live PostgreSQL Migration & DB Integration Tests      | `BLOCKED`            | `DATABASE_URL` is unset: `pnpm db:check` exited `0` (skipped), `pnpm db:check:strict` exited `1`, and `4` DB integration test files (`9` tests) were skipped.                                                                                                                 |
| `GATE 05` | Owner-Approved Google Stitch UI & Brand Tokens        | `BLOCKED`            | `STITCH-01` – `STITCH-06` designs and JAS brand hex tokens not yet provided; public routes (`/funnel`, `/requirements`, `/network`, `/about`, `/privacy`, `/terms`, `/thank-you`) not implemented.                                                                            |
| `GATE 06` | Browser E2E, Responsive & Visual Accessibility Checks | `NOT_YET_APPLICABLE` | Cannot execute browser E2E, `375px`/`1280px` responsive, WCAG 2.1 AA visual contrast, or print/PDF checks while `GATE 05` is `PENDING_STITCH_UI`.                                                                                                                             |
| `GATE 07` | Application Security Hardening & Dependency Audit     | `PASS`               | `isAllowedOrigin`, `verifyTurnstileToken`, `TRUSTED_PROXY_HOPS`, CSP/HSTS headers, Zod validation, `redactSensitiveData`, CSV formula neutralization, and zero public admin routes verified in unit tests. `drizzle-orm` upgraded to `0.45.4` (patche `GHSA-gpj5-g38j-94v9`). |
| `GATE 08` | Multi-Instance Rate Limiting / Edge Protection        | `BLOCKED`            | Built-in `inMemoryRateLimiterBackend` (`IN_MEMORY_SINGLE_INSTANCE`) is per-instance only; multi-instance Cloud Run requires GCP Cloud Armor / edge rate limiting or shared store (`PRODUCTION_CONFIGURATION_PENDING`).                                                        |
| `GATE 09` | Internal Staff Auth (WorkOS / JAS SSO) & Admin Routes | `BLOCKED`            | `INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"` in `src/lib/internal/authorization.ts`; zero `/api/admin/*` HTTP routes exist.                                                                                                                                              |
| `GATE 10` | Legal Copy & Data Retention Policy Approval           | `BLOCKED`            | `RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY"` in `src/lib/consent/retention.ts`; `/privacy` and `/terms` copy pending owner/legal sign-off.                                                                                                                              |
| `GATE 11` | GCP Cloud Run, Cloud SQL, Secret Manager & DNS Setup  | `BLOCKED`            | GCP project ID, Cloud Run service, Cloud SQL instance, Secret Manager bindings, and `tools.jasconnect.co.in` DNS records are `UNVERIFIED`.                                                                                                                                    |
| `GATE 12` | Post-Deploy Health, Live Submission & Owner Sign-Off  | `NOT_YET_APPLICABLE` | Post-deployment gate: requires `GET /api/health` returning `200 OK` (`submissionsOperational: true`), controlled `PENDING_VERIFICATION` test row, and explicit owner release approval.                                                                                        |
