# Rollback Runbook — JAS Funnel

## 1. Purpose

Provide fast, deterministic rollback procedures for **JAS Funnel** (`JAS-TOOL-001`) on Google Cloud Run and Cloud SQL for PostgreSQL.

Related: [PRODUCTION_DEPLOYMENT_RUNBOOK.md](PRODUCTION_DEPLOYMENT_RUNBOOK.md) | [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md)

---

## 2. Trigger Criteria

Initiate rollback immediately if any of the following occur after a Cloud Run traffic shift:

- `GET /api/health` returns `503 Service Unavailable` or `"submissionsOperational": false`.
- Elevated `5xx` error rate on `POST /api/requirements` or `POST /api/network/interests`.
- Unexpected `403 Forbidden` / origin rejection blocking valid same-origin submissions.
- Security regression, privacy leakage in logs, or broken critical user flow.

---

## 3. Cloud Run Traffic Rollback (Zero-Downtime)

1. List recent Cloud Run revisions to identify the last known-good revision:
   ```bash
   gcloud run revisions list \
     --service="<CLOUD_RUN_SERVICE>" \
     --project="<GCP_PROJECT_ID>" \
     --region="<GCP_REGION>" \
     --limit=5
   ```
2. Route `100%` of traffic back to `<PREVIOUS_HEALTHY_REVISION>`:
   ```bash
   gcloud run services update-traffic "<CLOUD_RUN_SERVICE>" \
     --project="<GCP_PROJECT_ID>" \
     --region="<GCP_REGION>" \
     --to-revisions="<PREVIOUS_HEALTHY_REVISION>=100"
   ```
3. Verify recovery:
   - `GET https://tools.jasconnect.co.in/api/health` returns `200 OK` with `"database": "connected"` and `"submissionsOperational": true`.
   - Run `node scripts/smoke-test.mjs --base-url https://tools.jasconnect.co.in` to confirm read/health checks pass with zero leakage.
   - Cloud Logging error rate returns to baseline.

---

## 4. Backward-Compatible Migration Safety Rules

Because Cloud Run application rollbacks revert code **without** automatically reverting PostgreSQL schema changes, all database migrations in `database/migrations/` (such as `0001_initial_schema.sql`, `0002_phase3a_idempotency_and_indexes.sql`, and `0003_phase6_rate_limit_buckets.sql`) **MUST** follow strict additive compatibility:

1. **Additive-Only Changes in Release Migrations:**
   - New tables, nullable columns, columns with safe defaults, and concurrent/non-blocking indexes are safe to leave in place if the application rolls back to the previous revision.
2. **Prohibited in Same-Release Rollouts:**
   - Never drop columns, rename columns, tighten `NOT NULL` constraints on existing columns, or drop enum values in the same release that removes application references to them.
   - Use a two-phase expand-and-contract pattern across separate releases if a column/table must eventually be retired.
3. **Emergency Database Restore (Last Resort Only):**
   - Only restore the pre-deploy Cloud SQL backup (`gcloud sql backups restore`) if a migration caused data corruption and cannot be mitigated by rolling back Cloud Run traffic. Obtain Product Owner confirmation before restoring, as point-in-time/backup restores may discard submissions written after the backup timestamp.
