# Launch Checklist — JAS Funnel

## 1. Purpose

Mandatory pre-launch verification gates before deploying `tools.jasconnect.co.in` to production.

Related: [TEST_PLAN.md](../05-engineering/TEST_PLAN.md) | [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md) | [RELEASE_READINESS_MATRIX.md](../05-engineering/RELEASE_READINESS_MATRIX.md) | [PRODUCTION_ENVIRONMENT_CHECKLIST.md](PRODUCTION_ENVIRONMENT_CHECKLIST.md) | [OWNER_RELEASE_SIGN_OFF_CHECKLIST.md](OWNER_RELEASE_SIGN_OFF_CHECKLIST.md)

## 2. Pre-Launch Gates

### Product & Design

- [ ] Stitch UI routes implemented locally (`/`, `/funnel`, `/requirements`, `/about`, `/privacy`, `/terms`, `/thank-you`, `/sales-funnel-calculator`); awaiting explicit Product Owner visual sign-off (`GATE 01`).
- [ ] Official JAS brand assets added to `public/brand/` (`jas-logo.svg`, `jas-wordmark.svg`, `jas-icon.svg`, `favicon.ico`, `og-image.png`) and Pantone hexes verified (`OWNER_RELEASE_SIGN_OFF_CHECKLIST.md` §2).
- [ ] `/privacy` and `/terms` 12-item legal checklist signed off by owner/legal and `RETENTION_POLICY_STATUS` updated from `PENDING_LEGAL_POLICY` (`OWNER_RELEASE_SIGN_OFF_CHECKLIST.md` §3).

### Engineering & Quality

- [x] `pnpm typecheck` (`tsc --noEmit`) and `27` unit test files (`208` tests) verified passing locally; `pnpm format:check`, `pnpm lint`, `5` PostgreSQL integration suites (`11` tests against `jas_funnel_dev`), and `pnpm build` (`.next/standalone/server.js`) verified in Phase 6 (re-run full suite with `DATABASE_URL` set before tagging RC).
- [x] Section 16 reference calculation test case (`JF-TEST-001`) verified passing.
- [x] Zero private calculator inputs transmitted in analytics, URLs, or structured logs (`JF-TEST-005`).
- [x] Live local HTTP smoke test (`node scripts/smoke-test.mjs --base-url http://localhost:3100 --with-write`) passed (`GET /api/health` -> `200`, `POST /api/requirements` -> `201 REQ-2026-09A51A`, `CLI list-pending` verified, synthetic row cleaned up).
- [ ] No preselected optional consent checkboxes (`ConsentCheckboxes.tsx` & hook logic unit-verified; browser E2E `requirements-and-privacy.spec.ts` run pending).
- [ ] `/thank-you` triggers only after genuine `201 Created` DB persistence (hook/component logic verified; browser E2E `requirements-and-privacy.spec.ts` run pending).
- [ ] Browser E2E (`pnpm test:e2e`), `375px`/`1280px+` responsive, WCAG 2.1 AA visual accessibility, and print/PDF checks executed and passing (`GATE 02`).

### Infrastructure & Security

- [x] Local PostgreSQL 17.12 (`jas_funnel_dev`) migrations (`0001`–`0003`) and `5` DB integration test suites (`11` tests) verified.
- [ ] Container runtime smoke test (`docker` not installed locally) and staging/production Cloud SQL migrations (`gcloud` not installed locally) verified.
- [ ] Secrets stored in GCP Secret Manager; zero secrets in Git or client bundles.
- [ ] GCP Cloud Armor / edge rate limiting configured for multi-instance Cloud Run and `TRUSTED_PROXY_HOPS` verified (PG-backed `rate_limit_buckets` verified locally).
- [ ] `NEXT_PUBLIC_ALLOW_INDEXING=false` verified in Staging; set `true` in Production only after owner release approval.
- [ ] HTTPS verified on `https://tools.jasconnect.co.in`.
- [ ] `GET /api/health` returns `200 OK` (`database: "connected"`, `schemaReady: true`, `submissionsOperational: true`).
- [ ] Live requirement submission tested end-to-end and confirmed in `PENDING_VERIFICATION`.
- [ ] Owner final release approval obtained.
