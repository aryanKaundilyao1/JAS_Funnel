# Section 32 — Infrastructure Configuration — JAS Funnel

## 1. Purpose & Governance Status

This document defines the GCP infrastructure configuration, database hosting options, container runtime parameters, Secret Manager variable inventory, network/rate-limiting controls, DNS/HTTPS cutover steps, monitoring, and launch blockers for **JAS Funnel** (`JAS-TOOL-001`) at `tools.jasconnect.co.in`.

Related: [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md) | [PRODUCTION_DEPLOYMENT_RUNBOOK.md](PRODUCTION_DEPLOYMENT_RUNBOOK.md) | [PRODUCTION_ENVIRONMENT_CHECKLIST.md](PRODUCTION_ENVIRONMENT_CHECKLIST.md) | [ROLLBACK_RUNBOOK.md](ROLLBACK_RUNBOOK.md) | [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md)

> **Status:** `PROPOSED — PENDING OWNER APPROVAL`.
> No GCP project IDs, regions, IP addresses, DNS targets, or pricing figures are fabricated in this document. All `<GCP_*>` placeholders and unprovisioned cloud resources remain `UNVERIFIED` until confirmed by the Product Owner / infrastructure owner.

---

## 2. Verified Local Tooling vs. Blocked / Unavailable CLI Tools

| Tool / Runtime   | Status in Current Environment                | Notes                                                                                                                                                            |
| :--------------- | :------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `postgresql@17`  | **Available locally**                        | Target PostgreSQL major version for local verification and Cloud SQL parity (`jas_funnel_dev`).                                                                  |
| Node.js / `pnpm` | **Available locally**                        | Supports `pnpm build`, `pnpm db:check:strict`, `pnpm db:migrate`, `pnpm smoke-test`.                                                                             |
| `docker` CLI     | **Installed (`29.8.0`), daemon not running** | Container build & local container smoke test are **`BLOCKED`** until Docker Desktop is started.                                                                  |
| `gcloud` CLI     | **NOT installed**                            | **`BLOCKED`** on `gcloud` CLI install plus GCP auth, billing/credit, IAM, Artifact Registry, Cloud Run, Cloud SQL, Secret Manager, and Cloud Armor verification. |

---

## 3. PostgreSQL Hosting Options Comparison

Per `AGENTS.md` (Main App Isolation), JAS Funnel **must never** share tables, schemas, or credentials with the main JAS Connect production database. All options below assume a strictly isolated database boundary and **no fabricated pricing** (`PENDING OWNER / BILLING VERIFICATION`).

| Evaluation Criterion   | Option A: Dedicated Cloud SQL Instance (Recommended)      | Option B: Dedicated Logical DB on Existing Approved Cloud SQL | Option C: Other Approved Managed PostgreSQL          |
| :--------------------- | :-------------------------------------------------------- | :------------------------------------------------------------ | :--------------------------------------------------- |
| **Isolation**          | Highest: dedicated instance, IAM, VPC, and maintenance    | Moderate: logical DB + dedicated role; shares instance CPU/IO | Depends on provider/VPC peering and credential scope |
| **Operational Setup**  | New Cloud SQL PostgreSQL 17 instance + Secret Manager URI | Reuse existing approved instance; create new DB + role        | Custom connection string, TLS certs, and network ACL |
| **Connection Limits**  | Full `max_connections` dedicated to JAS Funnel            | Shared `max_connections` budget; requires strict pool caps    | Provider-dependent; must cap `DATABASE_POOL_MAX`     |
| **Backups & PITR**     | Independent automated backups, PITR, and pre-deploy snaps | Instance-wide backup/restore affects co-located DBs           | Must verify automated daily backups + PITR support   |
| **Credit Eligibility** | Eligible for GCP credits (exact tier `UNVERIFIED`)        | Eligible for GCP credits on existing billing account          | Outside GCP billing unless GCP Marketplace/partner   |

---

## 4. Cloud Run Runtime & Container Parameters

Container build and runtime configuration are defined in [Dockerfile](../../Dockerfile) and [next.config.ts](../../next.config.ts):

- **Base Image:** `node:24-alpine` (3-stage build: `deps` -> `builder` -> `runner`).
- **Next.js Output Mode:** `output: "standalone"` in `next.config.ts`.
- **Container Entrypoint:** Non-root user `nextjs` (`UID 1001`), `PORT=8080`, `HOSTNAME=0.0.0.0`, `CMD ["node", "server.js"]`.
- **Health Probe:** `GET /api/health` (returns `200` when healthy/not_configured, `503` when `database === "unavailable"`, and `submissionsOperational: true` when `database === "connected"` and `schemaReady === true`).

### Proposed Cloud Run Service Parameters (`PROPOSED — PENDING OWNER APPROVAL`)

| Parameter       | Proposed Value                                | Rationale                                                                                |
| :-------------- | :-------------------------------------------- | :--------------------------------------------------------------------------------------- |
| Listening Port  | `8080`                                        | Matches `Dockerfile` `EXPOSE 8080` and `ENV PORT=8080`.                                  |
| CPU / Memory    | `1 vCPU` / `512 MiB` (or `1 GiB` if heavy)    | Lightweight Next.js standalone SSR + API routes; validate under staging load.            |
| Concurrency     | `80`                                          | Standard Node.js async I/O concurrency per Cloud Run instance.                           |
| Min / Max Scale | `min-instances=0` (or `1`), `max-instances=5` | Bounds worst-case DB connections: `max-instances * DATABASE_POOL_MAX < max_connections`. |
| Ingress         | `internal-and-cloud-load-balancing`           | Forces external traffic through External HTTPS LB + Cloud Armor.                         |
| Execution Env   | Gen2 (`--execution-environment=gen2`)         | Recommended for Node.js workloads and VPC/Unix socket stability.                         |

---

## 5. Artifact Registry & Immutable Commit-SHA Tagging

- **Immutable Tagging Policy:** Tag every build with the exact Git commit SHA from `git rev-parse --short HEAD` (never deploy or roll back using mutable `:latest` tags).
- **Image Reference Format:**
  `<REGION>-docker.pkg.dev/<GCP_PROJECT_ID>/<ARTIFACT_REPO>/jas-funnel:$(git rev-parse --short HEAD)`
- **Verification:** Confirm the deployed Cloud Run revision references the exact immutable image digest/tag before shifting traffic.

---

## 6. Complete Secret & Environment Variable Inventory

Variables prefixed with `NEXT_PUBLIC_` are bundled into client JavaScript. All other variables are strictly server-only and must never be exposed to client code or logs. Every variable from [`.env.example`](../../.env.example), [`src/lib/env.ts`](../../src/lib/env.ts), [`Dockerfile`](../../Dockerfile), and server runtime modules is classified below (zero real secrets).

### Classification Legend

- `SECRET`: Sensitive credential; **must** be stored in GCP Secret Manager and injected at runtime (never in `NEXT_PUBLIC_*`, `Dockerfile` `ENV`, `--build-arg`, or Git).
- `PUBLIC_CONFIG`: Non-sensitive configuration safe for browser bundles (`NEXT_PUBLIC_*`) or public client initialization.
- `SERVER_ONLY_CONFIG`: Non-secret server runtime configuration; not exposed to browser bundles.
- `OPTIONAL`: Not required for baseline calculator or core persistence; gracefully skipped or defaulted when unset.
- `DEV_ONLY`: Value/behavior specific to local development (never used in Staging/Production).

| Variable                         | Classification                   | Storage / Secret Manager Mapping                                                                  | Default / Local (`DEV_ONLY`)                                                         | Production / Staging Behavior                                                                         |
| :------------------------------- | :------------------------------- | :------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                   | `SECRET`                         | **GCP Secret Manager** (`projects/<GCP_PROJECT_ID>/secrets/DATABASE_URL/versions/latest`)         | Optional in `DEV_ONLY` calculator-only mode; local PostgreSQL 17 URI in `.env.local` | **Required** server-only PostgreSQL URI (`?sslmode=require` or Cloud SQL Unix socket).                |
| `JAS_API_SECRET`                 | `SECRET`, `OPTIONAL`             | **GCP Secret Manager** (`projects/<GCP_PROJECT_ID>/secrets/JAS_API_SECRET/versions/latest`)       | Unset (`DEV_ONLY` / deferred)                                                        | Unset until JAS Connect sync is owner-approved; server-only.                                          |
| `TURNSTILE_SECRET_KEY`           | `SECRET`, `OPTIONAL`             | **GCP Secret Manager** (`projects/<GCP_PROJECT_ID>/secrets/TURNSTILE_SECRET_KEY/versions/latest`) | Unset (graceful skip)                                                                | Required only if Cloudflare Turnstile is enabled; server-only.                                        |
| `NODE_ENV`                       | `SERVER_ONLY_CONFIG`             | Cloud Run env var / `Dockerfile` `ENV`                                                            | `development` (`test` in Vitest)                                                     | Must be `production`.                                                                                 |
| `PORT`                           | `SERVER_ONLY_CONFIG`             | `Dockerfile` `ENV` (`8080`) / Cloud Run                                                           | `3000` (`next dev`), `8080` (container)                                              | `8080`.                                                                                               |
| `HOSTNAME`                       | `SERVER_ONLY_CONFIG`             | `Dockerfile` `ENV` (`0.0.0.0`)                                                                    | `localhost` / `0.0.0.0`                                                              | `0.0.0.0`.                                                                                            |
| `NEXT_TELEMETRY_DISABLED`        | `SERVER_ONLY_CONFIG`             | `Dockerfile` `ENV` (`1`)                                                                          | Optional                                                                             | `1` in container builds/runtime.                                                                      |
| `PRIVACY_NOTICE_VERSION`         | `SERVER_ONLY_CONFIG`             | Cloud Run env var                                                                                 | `1.0`                                                                                | Approved privacy notice version (e.g., `1.0`) recorded with consents.                                 |
| `DATABASE_POOL_MAX`              | `SERVER_ONLY_CONFIG`, `OPTIONAL` | Cloud Run env var                                                                                 | Unset (driver default)                                                               | Cap per-instance `pg` pool (e.g., `5`–`10`) so `max-instances * DATABASE_POOL_MAX < max_connections`. |
| `TRUSTED_PROXY_HOPS`             | `SERVER_ONLY_CONFIG`             | Cloud Run env var                                                                                 | `0` or unset (`DEV_ONLY` fallback)                                                   | Must match exact External HTTPS LB + Cloud Run hop count for `extractClientIp()`.                     |
| `JAS_API_BASE_URL`               | `SERVER_ONLY_CONFIG`, `OPTIONAL` | Cloud Run env var                                                                                 | Unset (deferred)                                                                     | Validated URL when JAS Connect sync is enabled; unset otherwise.                                      |
| `NEXT_PUBLIC_APP_URL`            | `PUBLIC_CONFIG`                  | Build / Cloud Run env var                                                                         | `http://localhost:3000`                                                              | `https://tools.jasconnect.co.in` in Production; `https://<STAGING_DOMAIN>` in Staging.                |
| `NEXT_PUBLIC_JAS_WEBSITE_URL`    | `PUBLIC_CONFIG`                  | Build / Cloud Run env var                                                                         | `https://www.jasconnect.co.in`                                                       | `https://www.jasconnect.co.in`.                                                                       |
| `NEXT_PUBLIC_JAS_COMMUNITY_URL`  | `PUBLIC_CONFIG`                  | Build / Cloud Run env var                                                                         | `https://www.jasconnect.co.in/community`                                             | `https://www.jasconnect.co.in/community`.                                                             |
| `NEXT_PUBLIC_ALLOW_INDEXING`     | `PUBLIC_CONFIG`, `OPTIONAL`      | Build / Cloud Run env var                                                                         | `false` or unset (`DEV_ONLY`)                                                        | **`false` mandatory** in Staging & pre-cutover; `true` only after explicit owner release approval.    |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | `PUBLIC_CONFIG`, `OPTIONAL`      | Build / Cloud Run env var                                                                         | Unset (graceful skip)                                                                | Public Turnstile site key if Turnstile is enabled.                                                    |
| `TURNSTILE_SITE_KEY`             | `PUBLIC_CONFIG`, `OPTIONAL`      | Cloud Run env var (mirrors site key in `serverEnvSchema`)                                         | Unset (graceful skip)                                                                | Optional server-side site key reference if Turnstile is enabled.                                      |

---

## 7. Cloud Run -> Cloud SQL Connectivity & Single-Run Migration Job

- **Connectivity:** Connect Cloud Run to Cloud SQL using the built-in Cloud SQL Auth Proxy Unix socket (`/cloudsql/<INSTANCE_CONNECTION_NAME>`) or Serverless VPC Access (`private-ip`). Do not expose Cloud SQL on a public IP with `0.0.0.0/0`.
- **Single-Run Migration Job:**
  - Execute migrations via a dedicated **Cloud Run Job** (or controlled single-runner Bastion/Cloud SQL Auth Proxy session) **once per release** before shifting Cloud Run service traffic.
  - Never run schema migrations inside the web server's `CMD` startup path.
  - Standard sequence:
    1. Create an on-demand Cloud SQL backup.
    2. Run `pnpm db:check:strict`
    3. Run `pnpm db:migrate`
    4. Run `pnpm db:status`

---

## 8. Rate Limiting (PostgreSQL-Backed + Cloud Armor)

- **Application Layer (`src/lib/security/rate-limit.ts` & `src/lib/security/rate-limit-pg.ts`):** All mutating API routes (`/api/requirements`, `/api/network/interests`, `/api/research`, `/api/events`) call `checkRateLimitDistributed()`, which uses atomic PostgreSQL-backed fixed-window buckets (`rate_limit_buckets` via `0003_phase6_rate_limit_buckets.sql`) when `DATABASE_URL` is configured, falling back to `IN_MEMORY_SINGLE_INSTANCE` when unconfigured or unavailable. Rate-limit keys use `extractClientIp()` (which depends on `TRUSTED_PROXY_HOPS`).
- **Database Retention Cleanup:** Schedule periodic execution of `pruneExpiredRateLimitBuckets()` (deletes rows where `reset_at < now`, indexed by `idx_rate_limit_buckets_reset_at`) via Cloud Scheduler / Cloud Run Job or equivalent DB maintenance to bound `rate_limit_buckets` storage growth.
- **Edge Layer (Recommended / Optional with LB):** If an External HTTPS Load Balancer is provisioned, attach a **GCP Cloud Armor** security policy with rate-based rules on `POST /api/requirements`, `POST /api/network/interests`, `POST /api/research`, and `POST /api/events` for edge-level throttling (`429`) before requests reach Cloud Run (subject to owner LB/Cloud Armor cost approval).

---

## 9. DNS & HTTPS Cutover (`tools.jasconnect.co.in`)

1. Provision an External HTTPS Load Balancer with a Serverless NEG pointing to the Cloud Run service (or Cloud Run managed domain mapping if Cloud Armor is not used on LB — note Cloud Armor requires External HTTPS LB).
2. Attach a Google-managed SSL/TLS certificate for `tools.jasconnect.co.in`.
3. Obtain the exact `A`/`AAAA` or `CNAME` target from the provisioned GCP Load Balancer / domain mapping (**do not invent DNS targets or IP addresses**).
4. Create the DNS record for `tools.jasconnect.co.in` at the domain registrar/DNS provider with a low TTL during cutover.
5. Verify TLS handshake, HSTS header (`Strict-Transport-Security` from `next.config.ts`), and run:
   ```bash
   pnpm smoke-test -- --base-url https://tools.jasconnect.co.in
   ```
   For controlled pre-cutover write verification (creates one synthetic `[SMOKE TEST]` row with `smoke-test@example.com`):
   ```bash
   pnpm smoke-test -- --base-url https://tools.jasconnect.co.in --with-write
   ```

---

## 10. Monitoring, Alerts, Backup & Recovery

- **Uptime & Readiness Checks:** Cloud Monitoring uptime check polling `GET https://tools.jasconnect.co.in/api/health` expecting HTTP `200`.
- **Alert Policies:**
  - HTTP `5xx` error rate spike or `GET /api/health` returning `503` (`database: "unavailable"`).
  - Cloud Run request latency (p95/p99), container CPU/memory saturation, or instance scaling near `max-instances`.
  - Cloud SQL CPU, memory, disk utilization, and active connection count approaching `max_connections`.
  - Cloud Armor `429` / WAF block spikes.
- **Logging Privacy:** Never log calculator financial inputs, funnel counts, PII, or `DATABASE_URL` in Cloud Logging.
- **Backup & Recovery:**
  - Enable automated daily Cloud SQL backups and Point-in-Time Recovery (PITR).
  - Always take an on-demand backup before running `pnpm db:migrate`.
  - Roll back application regressions by routing 100% traffic to the previous healthy Cloud Run revision (see [ROLLBACK_RUNBOOK.md](ROLLBACK_RUNBOOK.md)).

---

## 11. Cost & Capacity Estimate (`ESTIMATE — UNVERIFIED PENDING REGION & BILLING/CREDIT VERIFICATION`)

> **Important:** All figures below are **illustrative public GCP list-pricing estimates (USD)** for capacity planning only. Actual charges depend on the owner-approved `<GCP_REGION>`, exact Cloud SQL machine tier, traffic volume, log ingestion, and active GCP billing/credit terms (`UNVERIFIED` until confirmed in the GCP Billing Console).

### Profile Comparison: Low-Traffic MVP vs. Scaling Configuration

| Component                                                                    | Low-Traffic MVP Profile                                                                                   | Scaling Profile                                                                                     | Cost Type                                                                                                                                                                         | Credit-Eligible / Potentially Payable                                                         |
| :--------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------- |
| **Cloud Run** (`jas-funnel`)                                                 | `min-instances=0`, `max-instances=3`, `1 vCPU / 512 MiB`, concurrency `80` (~10k–50k req/mo)              | `min-instances=1` (eliminates cold starts), `max-instances=10`, `1 vCPU / 1 GiB`                    | **Usage-Based** (vCPU-sec, GiB-sec, requests; free tier applies to first 180k vCPU-sec / 360k GiB-sec / 2M req per month; `min-instances=1` adds fixed idle baseline ~$15–$25/mo) | **Credit-Eligible**; **Potentially Payable** once free tier / credits are exhausted           |
| **Database — Option A: Dedicated Cloud SQL (PostgreSQL 17)**                 | `db-f1-micro` or `db-custom-1-3840` (shared/1 vCPU), `10 GB` SSD + automated backups                      | `db-custom-2-7680` (2 vCPU / 7.5 GiB), `20–50 GB` SSD, HA (regional) optional (~2x compute/storage) | **Fixed Monthly** (instance uptime + provisioned SSD + backup storage: ~$10–$15/mo micro, ~$50–$70/mo 1 vCPU, ~$110–$140/mo 2 vCPU; HA ~2x)                                       | **Credit-Eligible**; **Potentially Payable** (always-on fixed charge even at zero traffic)    |
| **Database — Option B: Dedicated Logical DB on Existing Approved Cloud SQL** | Logical DB + isolated role on existing instance (must enforce `AGENTS.md` schema/credential isolation)    | Same, subject to shared instance CPU/IO and `max_connections` budget                                | **Fixed Monthly** (incremental storage ~$0.17/GB-mo; zero new instance charge if capacity exists)                                                                                 | **Credit-Eligible** on existing billing account                                               |
| **Artifact Registry**                                                        | `< 2 GB` container images (immutable SHA tags + cleanup policy)                                           | `< 10 GB` retained release images                                                                   | **Usage-Based** ($0.10/GB-mo after 0.5 GB free tier)                                                                                                                              | **Credit-Eligible** (negligible, ~$0–$1/mo)                                                   |
| **Secret Manager**                                                           | `3` secret versions (`DATABASE_URL`, optional `TURNSTILE_SECRET_KEY`, deferred `JAS_API_SECRET`)          | `3–5` secret versions + periodic rotation                                                           | **Fixed Monthly + Usage-Based** ($0.06/active secret version/mo after 6 free versions; $0.03/10k access ops)                                                                      | **Credit-Eligible** (~$0–$1/mo)                                                               |
| **Cloud Logging & Monitoring**                                               | Structured JSON logs (`logApiEvent`/`logApiError`, zero PII), 1 uptime check                              | Higher request log volume + alert policies                                                          | **Usage-Based** ($0.50/GiB after 50 GiB/mo free tier)                                                                                                                             | **Credit-Eligible**; **Potentially Payable** if verbose access logs exceed 50 GiB/mo          |
| **Networking (Egress & Cloud SQL Proxy)**                                    | Built-in Cloud SQL Auth Proxy Unix socket (no Serverless VPC Connector needed), low egress (`< 10 GB/mo`) | Serverless VPC Access (if private IP chosen: ~$7–$15/mo/instance) + higher egress                   | **Usage-Based** (egress ~$0.085–$0.12/GB after free tier; VPC connector fixed if used)                                                                                            | **Credit-Eligible**; **Potentially Payable** for cross-region/internet egress                 |
| **Optional: External HTTPS Load Balancer + Cloud Armor**                     | Cloud Run managed domain mapping ($0 LB fee, no Cloud Armor) OR External HTTPS LB + Cloud Armor Standard  | **Required for Production:** External HTTPS LB + Serverless NEG + Cloud Armor edge rate-limiting    | **Fixed Monthly + Usage-Based** (LB forwarding rule ~$18/mo + $0.008–$0.012/GB; Cloud Armor Standard ~$5/policy/mo + $1/rule/mo + $0.75/1M req)                                   | **Credit-Eligible**; **Potentially Payable** (~$25–$35/mo fixed baseline even at low traffic) |

### Cost Summary (Estimated Monthly Ranges — `UNVERIFIED`)

| Cost Category           | Low-Traffic MVP (Option A Micro + LB/Cloud Armor)                                                | Low-Traffic MVP (Option B Shared + LB/Cloud Armor) | Scaling Configuration (Option A 1–2 vCPU + `min-instances=1` + LB/Cloud Armor) |
| :---------------------- | :----------------------------------------------------------------------------------------------- | :------------------------------------------------- | :----------------------------------------------------------------------------- |
| **Fixed Monthly**       | ~$33–$40/mo (Micro Cloud SQL + LB + Cloud Armor)                                                 | ~$23–$25/mo (LB + Cloud Armor; DB incremental)     | ~$85–$190/mo (Cloud SQL + Cloud Run `min=1` + LB + Cloud Armor)                |
| **Usage-Based**         | ~$0–$5/mo (within Cloud Run / Logging free tiers)                                                | ~$0–$5/mo                                          | ~$10–$40/mo (compute, egress, Cloud Armor requests)                            |
| **Credit-Eligible**     | All GCP-billed Cloud Run, Cloud SQL, LB, Cloud Armor, Secret Manager, Artifact Registry, Logging | Same on existing GCP billing account               | Same                                                                           |
| **Potentially Payable** | Domain registrar/DNS fees (external), any spend exceeding GCP credits or outside credit scope    | Same                                               | Same                                                                           |

---

## 12. 17-Step Controlled Deployment Sequence

1. **Pre-Deploy Quality & Gate Check:** Confirm `RELEASE_READINESS_MATRIX.md` gates are satisfied and run `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
2. **Local Container Build & Smoke Test (`BLOCKED` until Docker Desktop starts):** Start Docker Desktop, build the image (`docker build -t jas-funnel:local .`), and run a local container smoke test against port `8080`.
3. **GCP CLI, Auth, Billing & IAM Verification (`BLOCKED` until `gcloud` is installed):** Install `gcloud`, authenticate (`gcloud auth login`), and verify `<GCP_PROJECT_ID>`, billing/credit status, enabled APIs, and deployer IAM roles.
4. **Artifact Registry Setup:** Confirm or create `<ARTIFACT_REPO>` in `<GCP_REGION>` and enforce immutable commit-SHA tagging (`$(git rev-parse --short HEAD)`).
5. **Isolated PostgreSQL Provisioning:** Provision or verify the isolated Cloud SQL PostgreSQL 17 instance (Option A recommended, or approved Option B) with automated daily backups and PITR enabled.
6. **Secret Manager Provisioning:** Store `DATABASE_URL` (and optional `TURNSTILE_SECRET_KEY`, deferred `JAS_API_SECRET`) in GCP Secret Manager and grant `roles/secretmanager.secretAccessor` to `<RUNTIME_SERVICE_ACCOUNT>`.
7. **Pre-Deploy Database Backup:** Trigger an on-demand Cloud SQL backup (`gcloud sql backups create`) before any schema changes.
8. **Pre-Migration Strict Check:** Run `pnpm db:check:strict` and `pnpm db:status` against the target database via Cloud SQL Auth Proxy or a single-run Cloud Run Job.
9. **Apply Additive Migrations (`0001`–`0004`):** Run `pnpm db:migrate` to apply `0001_initial_schema.sql`, `0002_phase3a_idempotency_and_indexes.sql`, `0003_phase6_rate_limit_buckets.sql`, and `0004_submission_entry_point.sql`, then verify with `pnpm db:status`.
10. **Build & Push Immutable Release Image:** Build and push `<GCP_REGION>-docker.pkg.dev/<GCP_PROJECT_ID>/<ARTIFACT_REPO>/jas-funnel:$(git rev-parse --short HEAD)` without baking secrets into build args.
11. **Deploy Cloud Run Revision (`--no-traffic`):** Deploy `<CLOUD_RUN_SERVICE>` with `--no-traffic`, `NEXT_PUBLIC_ALLOW_INDEXING=false`, Secret Manager secret bindings, and `--add-cloudsql-instances`.
12. **Verify Unrouted Revision:** Confirm `GET /api/health` returns `200 OK` (`database: "connected"`, `schemaReady: true`, `submissionsOperational: true`) and `GET /robots.txt` returns `Disallow: /`.
13. **Configure Load Balancer, Cloud Armor & Proxy Hops:** Verify External HTTPS Load Balancer, Serverless NEG, Google-managed TLS certificate, Cloud Armor rate-limiting rules, and exact `TRUSTED_PROXY_HOPS` in Staging.
14. **DNS Cutover (`tools.jasconnect.co.in`):** Configure the exact provisioned Load Balancer DNS target at the DNS provider with low TTL and verify TLS/HSTS.
15. **Shift 100% Traffic:** Route 100% traffic to the verified Cloud Run revision (`gcloud run services update-traffic --to-latest`).
16. **Post-Deployment Smoke Test & Log Audit:** Run `node scripts/smoke-test.mjs --base-url https://tools.jasconnect.co.in` (and controlled `--with-write` + cleanup) and verify Cloud Logging shows zero PII, calculator inputs, or secrets.
17. **Owner Indexing Approval & Launch Monitoring:** Only after explicit Product Owner sign-off, set `NEXT_PUBLIC_ALLOW_INDEXING=true`, verify `/robots.txt` and `/sitemap.xml`, and monitor Cloud Monitoring alerts.

---

## 13. Launch Blockers (`UNVERIFIED` / `PENDING OWNER APPROVAL`)

1. **Docker Daemon & `gcloud` CLI Verification:** `docker` CLI `29.8.0` is installed, but the Docker daemon is not running (container build/smoke test `BLOCKED` until Docker Desktop starts). `gcloud` CLI is not installed (`BLOCKED` on CLI install + GCP auth/billing/IAM verification).
2. **Owner Infrastructure Decisions:** Confirm `<GCP_PROJECT_ID>`, `<GCP_REGION>`, `<ARTIFACT_REPO>`, PostgreSQL hosting option (A, B, or C), Cloud SQL instance connection name, billing/credit status, and Cloud Armor policy.
3. **Proxy Hop Verification:** Confirm exact `TRUSTED_PROXY_HOPS` value in Staging behind the External HTTPS Load Balancer before Production cutover.
4. **DNS & Indexing Sign-Off:** Complete `tools.jasconnect.co.in` DNS cutover and keep `NEXT_PUBLIC_ALLOW_INDEXING=false` until explicit Product Owner release approval.
5. **Release Gates:** Resolve `PENDING_STITCH_UI` and all remaining gates in `RELEASE_READINESS_MATRIX.md`.
