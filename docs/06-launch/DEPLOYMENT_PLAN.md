# Deployment Plan — JAS Funnel

## 1. Purpose

Document the proposed deployment, database migration, DNS, HTTPS verification, and rollback procedures for `tools.jasconnect.co.in` (`JF-DEP-001`).

Related: [SYSTEM_ARCHITECTURE.md](../02-architecture/SYSTEM_ARCHITECTURE.md) | [INFRASTRUCTURE_CONFIGURATION.md](INFRASTRUCTURE_CONFIGURATION.md) | [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) | [PRODUCTION_DEPLOYMENT_RUNBOOK.md](PRODUCTION_DEPLOYMENT_RUNBOOK.md) | [PRODUCTION_ENVIRONMENT_CHECKLIST.md](PRODUCTION_ENVIRONMENT_CHECKLIST.md) | [ROLLBACK_RUNBOOK.md](ROLLBACK_RUNBOOK.md)

> **Status:** `PROPOSED — PENDING OWNER APPROVAL`. `Dockerfile` (`PORT=8080`, `output: "standalone"` in `next.config.ts`), `.dockerignore`, `pnpm build` standalone output, local PostgreSQL 17.12 (`jas_funnel_dev`) migrations (`0001`–`0003`), and `node scripts/smoke-test.mjs --base-url http://localhost:3100 --with-write` are verified locally. `docker` and `gcloud` CLIs are not installed locally, and exact GCP project IDs, Cloud Run service names, Cloud SQL instance details, and DNS records remain `UNVERIFIED`.

## 2. Deployment Architecture

- **Host:** Google Cloud Run container built from `Dockerfile` (`node:24-alpine`, `PORT=8080`, `CMD ["node", "server.js"]` from Next.js `output: "standalone"`).
- **Database:** Cloud SQL for PostgreSQL 17 with additive SQL migration scripts (`0001`–`0003`, `pnpm db:check:strict`, `pnpm db:migrate`, `pnpm db:status`).
- **Secrets:** Stored in GCP Secret Manager (`DATABASE_URL`, optional `TURNSTILE_SECRET_KEY`, future `JAS_API_SECRET`) and injected at runtime.
- **Rate Limiting & Edge Protection:** PostgreSQL-backed `checkRateLimitDistributed` (`rate_limit_buckets` from `0003_phase6_rate_limit_buckets.sql`, with `IN_MEMORY_SINGLE_INSTANCE` fallback) paired with **GCP Cloud Armor** / external HTTPS Load Balancer edge rate limiting (required for Production).

## 3. Deployment & Migration Sequence

1. Run pre-deploy checks locally/CI: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
2. Back up target PostgreSQL database before applying new migrations.
3. Run schema migrations (`pnpm db:check:strict && pnpm db:migrate && pnpm db:status`).
4. Deploy new container revision to Cloud Run (`--no-traffic` for smoke check, `NEXT_PUBLIC_ALLOW_INDEXING=false` until owner release approval).
5. Verify `GET https://tools.jasconnect.co.in/api/health` returns `200 OK` with `"database": "connected"`, `"schemaReady": true`, and `"submissionsOperational": true`.
6. Execute one controlled live requirement submission test and verify `PENDING_VERIFICATION` row in DB.
7. See [PRODUCTION_DEPLOYMENT_RUNBOOK.md](PRODUCTION_DEPLOYMENT_RUNBOOK.md) for exact `gcloud` commands.

## 4. DNS & Subdomain (`tools.jasconnect.co.in`)

- Configure DNS record (`CNAME` or `A`/`AAAA` per GCP managed domain mapping—do not invent target IPs) pointing `tools.jasconnect.co.in` to the approved GCP endpoint with managed TLS/HTTPS.

## 5. Rollback Procedure

- Route 100% traffic back to the previous healthy Cloud Run revision (see [ROLLBACK_RUNBOOK.md](ROLLBACK_RUNBOOK.md)).
- Ensure migrations are backward-compatible (additive) so rollback does not break active code.
