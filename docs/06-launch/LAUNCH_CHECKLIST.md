# Launch Checklist — JAS Funnel

## 1. Purpose

Mandatory pre-launch verification gates before deploying `tools.jasconnect.co.in` to production.

Related: [TEST_PLAN.md](../05-engineering/TEST_PLAN.md) | [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md)

## 2. Pre-Launch Gates

### Product & Design

- [ ] Product Owner approved Google Stitch designs for all routes.
- [ ] Verified JAS brand colors, typography, and logo assets applied.
- [ ] `/privacy` and `/terms` reviewed by owner/legal (or notice version clearly marked).

### Engineering & Quality

- [ ] `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build` pass.
- [ ] Section 16 reference calculation test case verified passing.
- [ ] Zero private calculator inputs transmitted in analytics, URLs, or logs.
- [ ] No preselected optional consent checkboxes.
- [ ] `/thank-you` triggers only after genuine `201 Created` DB persistence.

### Infrastructure & Security

- [ ] PostgreSQL migrations applied cleanly; backup verified.
- [ ] Secrets stored in GCP Secret Manager; zero secrets in Git or client bundles.
- [ ] HTTPS verified on `https://tools.jasconnect.co.in`.
- [ ] `GET /api/health` returns `200 OK` (`database: "connected"`).
- [ ] Live requirement submission tested end-to-end and confirmed in `PENDING_VERIFICATION`.
- [ ] Owner final release approval obtained.
