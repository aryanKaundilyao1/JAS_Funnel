# Production Deployment Runbook — JAS Funnel

## 1. Purpose

Step-by-step procedure for deploying **JAS Funnel** (`JAS-TOOL-001`) to Google Cloud Run with Cloud SQL for PostgreSQL and GCP Secret Manager.

Related: [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md) | [PRODUCTION_ENVIRONMENT_CHECKLIST.md](PRODUCTION_ENVIRONMENT_CHECKLIST.md) | [ROLLBACK_RUNBOOK.md](ROLLBACK_RUNBOOK.md)

> **Status:** `PROPOSED — PENDING OWNER APPROVAL`. All `<GCP_*>` placeholders below represent unverified infrastructure identifiers that must be confirmed by the Product Owner / infrastructure owner prior to execution.

---

## 2. Container & Runtime Architecture

- **Dockerfile:** Multi-stage `node:24-alpine` build (`deps` -> `builder` -> `runner`).
- **Next.js Output Mode:** `output: "standalone"` in `next.config.ts`.
- **Listening Port & Host:** `PORT=8080`, `HOSTNAME=0.0.0.0`, non-root user `nextjs` (`UID 1001`), entrypoint `CMD ["node", "server.js"]`.
- **Database:** Cloud SQL for PostgreSQL (PostgreSQL 17 recommended), connected via Cloud SQL Auth Proxy / Unix socket or private VPC `DATABASE_URL` injected from Secret Manager.
- **Edge Rate Limiting:** GCP Cloud Armor policy attached to the external HTTPS Load Balancer (mandatory for multi-instance Cloud Run deployments because `src/lib/security/rate-limit.ts` uses `IN_MEMORY_SINGLE_INSTANCE`).

---

## 3. Pre-Deployment Gates

Before building or deploying a release candidate:

1. Confirm `RELEASE_READINESS_MATRIX.md` gates `GATE 01`–`GATE 11` are `PASS` (including `PENDING_STITCH_UI` resolution and live PostgreSQL verification).
2. Run local/CI verification:
   ```bash
   pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build
   ```
3. Confirm GCP Secret Manager contains current values for:
   - `DATABASE_URL` (server-only)
   - `TURNSTILE_SECRET_KEY` (server-only, if Cloudflare Turnstile is enabled)
   - `JAS_API_SECRET` (only if/when JAS Connect sync is approved)

---

## 4. Database Backup & Migration Procedure

**Always back up Cloud SQL and apply additive migrations before shifting Cloud Run traffic:**

1. Trigger an on-demand Cloud SQL backup:
   ```bash
   gcloud sql backups create \
     --instance="<CLOUD_SQL_INSTANCE>" \
     --project="<GCP_PROJECT_ID>" \
     --description="pre-deploy-$(date -u +%Y%m%dT%H%M%SZ)"
   ```
2. Verify database connectivity and current migration status in strict mode against the target DB (via Cloud SQL Auth Proxy or Cloud Run Job):
   ```bash
   pnpm db:check:strict
   pnpm db:status
   ```
3. Apply pending SQL migrations (`database/migrations/0001_initial_schema.sql`, `0002_phase3a_idempotency_and_indexes.sql`, etc.):
   ```bash
   pnpm db:migrate
   pnpm db:status
   ```

---

## 5. Build & Deploy to Cloud Run

1. Build and push the container image using Artifact Registry (do not bake server secrets into `--build-arg` or `ENV`):
   ```bash
   gcloud builds submit \
     --project="<GCP_PROJECT_ID>" \
     --tag="<GCP_REGION>-docker.pkg.dev/<GCP_PROJECT_ID>/<ARTIFACT_REPO>/jas-funnel:<RELEASE_TAG>"
   ```
2. Deploy a new Cloud Run revision with `--no-traffic` first (staging/canary verification) or controlled rollout:
   ```bash
   gcloud run deploy "<CLOUD_RUN_SERVICE>" \
     --project="<GCP_PROJECT_ID>" \
     --region="<GCP_REGION>" \
     --image="<GCP_REGION>-docker.pkg.dev/<GCP_PROJECT_ID>/<ARTIFACT_REPO>/jas-funnel:<RELEASE_TAG>" \
     --service-account="<RUNTIME_SERVICE_ACCOUNT>" \
     --port=8080 \
     --add-cloudsql-instances="<GCP_PROJECT_ID>:<GCP_REGION>:<CLOUD_SQL_INSTANCE>" \
     --set-secrets="DATABASE_URL=<SECRET_DATABASE_URL>:latest" \
     --set-env-vars="NODE_ENV=production,NEXT_PUBLIC_APP_URL=https://tools.jasconnect.co.in,NEXT_PUBLIC_ALLOW_INDEXING=false,TRUSTED_PROXY_HOPS=<PROXY_HOP_COUNT>,PRIVACY_NOTICE_VERSION=1.0" \
     --no-traffic
   ```
3. Test the new revision URL before shifting public traffic:
   - `GET /api/health` must return `200 OK` with `"database": "connected"`, `"schemaReady": true`, and `"submissionsOperational": true`.
   - Verify `GET /robots.txt` returns `Disallow: /` while `NEXT_PUBLIC_ALLOW_INDEXING=false`.
4. Shift `100%` traffic to the verified revision:
   ```bash
   gcloud run services update-traffic "<CLOUD_RUN_SERVICE>" \
     --project="<GCP_PROJECT_ID>" \
     --region="<GCP_REGION>" \
     --to-latest
   ```
5. Only after explicit Product Owner release approval, update `NEXT_PUBLIC_ALLOW_INDEXING=true` in Production and verify `/robots.txt` and `/sitemap.xml`.

---

## 6. Post-Deployment Verification

1. Verify `https://tools.jasconnect.co.in/api/health` returns `200 OK` with `"submissionsOperational": true`.
2. Execute one controlled live submission via `POST /api/requirements` and confirm a `PENDING_VERIFICATION` row is persisted with its `REQ-...` reference code and `consent_records`.
3. Verify Cloud Logging structured JSON logs (`logApiEvent` / `logApiError`) show zero PII, zero calculator inputs, and zero secret values.
