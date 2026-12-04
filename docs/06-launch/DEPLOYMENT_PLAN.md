# Deployment Plan — JAS Funnel

## 1. Purpose

Document the proposed deployment, database migration, DNS, HTTPS verification, and rollback procedures for `tools.jasconnect.co.in` (`JF-DEP-001`).

Related: [SYSTEM_ARCHITECTURE.md](../02-architecture/SYSTEM_ARCHITECTURE.md) | [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md)

> **Status:** `PROPOSED — PENDING OWNER APPROVAL`. Exact GCP project IDs, Cloud Run service names, Cloud SQL instance details, and DNS records are `UNVERIFIED`.

## 2. Deployment Architecture

* **Host:** Approved Google Cloud infrastructure (e.g., Cloud Run container running `next start`).
* **Database:** Managed PostgreSQL (e.g., Cloud SQL for PostgreSQL) with migration-based schema deployment.
* **Secrets:** Stored in GCP Secret Manager (`DATABASE_URL`, `RATE_LIMIT_SALT`, etc.) and injected at runtime.

## 3. Deployment & Migration Sequence

1. Run pre-deploy checks locally/CI: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`.
2. Back up target PostgreSQL database before applying new migrations.
3. Run schema migrations (`prisma migrate deploy` or `drizzle-kit migrate`).
4. Deploy new container revision to GCP (zero-downtime traffic split).
5. Verify `GET https://tools.jasconnect.co.in/api/health` returns `200 OK` with `"database": "connected"`.
6. Execute one controlled live requirement submission test and verify `PENDING_VERIFICATION` row in DB.

## 4. DNS & Subdomain (`tools.jasconnect.co.in`)

* Configure DNS record (`CNAME` or `A`/`AAAA` per GCP managed domain mapping—do not invent target IPs) pointing `tools.jasconnect.co.in` to the approved GCP endpoint with managed TLS/HTTPS.

## 5. Rollback Procedure

* Route 100% traffic back to the previous healthy Cloud Run revision.
* Ensure migrations are backward-compatible (additive) so rollback does not break active code.
