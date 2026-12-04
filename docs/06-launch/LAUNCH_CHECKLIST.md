# Launch Checklist — JAS Funnel

## 1. Purpose

Mandatory pre-launch verification gates before deploying `tools.jasconnect.co.in` to production.

Related: [TEST_PLAN.md](../05-engineering/TEST_PLAN.md) | [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md) | [RELEASE_READINESS_MATRIX.md](../05-engineering/RELEASE_READINESS_MATRIX.md) | [PRODUCTION_ENVIRONMENT_CHECKLIST.md](PRODUCTION_ENVIRONMENT_CHECKLIST.md)

## 2. Pre-Launch Gates

### Product & Design

- [ ] Product Owner approved Google Stitch designs (`STITCH-01` – `STITCH-06`) for all routes (`PENDING_STITCH_UI`).
- [ ] Verified JAS brand colors, typography, and logo assets applied.
- [ ] `/privacy` and `/terms` reviewed by owner/legal (`RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY"`).

### Engineering & Quality

- [x] `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (unit tests + `5` PostgreSQL integration suites / `11` integration tests against `jas_funnel_dev`), and `pnpm build` (`.next/standalone/server.js`) pass.
- [x] Section 16 reference calculation test case (`JF-TEST-001`) verified passing.
- [x] Zero private calculator inputs transmitted in analytics, URLs, or structured logs (`JF-TEST-005`).
- [x] Live local HTTP smoke test (`node scripts/smoke-test.mjs --base-url http://localhost:3100 --with-write`) passed (`GET /api/health` -> `200`, `POST /api/requirements` -> `201 REQ-2026-09A51A`, `CLI list-pending` verified, synthetic row cleaned up).
- [ ] No preselected optional consent checkboxes (hook logic verified; public UI `PENDING_STITCH_UI`).
- [ ] `/thank-you` triggers only after genuine `201 Created` DB persistence (hook logic verified; public UI `PENDING_STITCH_UI`).
- [ ] Browser E2E, `375px`/`1280px+` responsive, WCAG 2.1 AA visual accessibility, and print/PDF checks (`PENDING_STITCH_UI`).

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
