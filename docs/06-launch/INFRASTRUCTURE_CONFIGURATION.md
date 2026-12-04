# Section 32 — Infrastructure Configuration — JAS Funnel

## 1. Purpose & Governance Status

This document defines the GCP infrastructure configuration, database hosting options, container runtime parameters, Secret Manager variable inventory, network/rate-limiting controls, DNS/HTTPS cutover steps, monitoring, and launch blockers for **JAS Funnel** (`JAS-TOOL-001`) at `tools.jasconnect.co.in`.

Related: [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md) | [PRODUCTION_DEPLOYMENT_RUNBOOK.md](PRODUCTION_DEPLOYMENT_RUNBOOK.md) | [PRODUCTION_ENVIRONMENT_CHECKLIST.md](PRODUCTION_ENVIRONMENT_CHECKLIST.md) | [ROLLBACK_RUNBOOK.md](ROLLBACK_RUNBOOK.md) | [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md)

> **Status:** `PROPOSED — PENDING OWNER APPROVAL`.
> No GCP project IDs, regions, IP addresses, DNS targets, or pricing figures are fabricated in this document. All `<GCP_*>` placeholders and unprovisioned cloud resources remain `UNVERIFIED` until confirmed by the Product Owner / infrastructure owner.

---

## 2. Verified Local Tooling vs. Unavailable CLI Tools

| Tool / Runtime   | Status in Current Environment | Notes                                                                                     |
| :--------------- | :---------------------------- | :---------------------------------------------------------------------------------------- |
| `postgresql@17`  | **Available locally**         | Target PostgreSQL major version for local verification and Cloud SQL parity.              |
| Node.js / `pnpm` | **Available locally**         | Supports `pnpm build`, `pnpm db:check:strict`, `pnpm db:migrate`, `pnpm smoke-test`.      |
| `docker` CLI     | **NOT installed**             | Container image build (`Dockerfile`) could not be executed or verified in this workspace. |
| `gcloud` CLI     | **NOT installed**             | Artifact Registry, Cloud Run, Cloud SQL, Secret Manager, and Cloud Armor are unexecuted.  |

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

## 6. Secret Manager & Environment Variable Inventory

Variables prefixed with `NEXT_PUBLIC_` are bundled into client JavaScript. All other variables are strictly server-only and must never be exposed to client code or logs.

| Variable                                                | Storage / Injection    | Scope               | Purpose & Notes                                                                       |
| :------------------------------------------------------ | :--------------------- | :------------------ | :------------------------------------------------------------------------------------ |
| `NODE_ENV`                                              | Cloud Run env var      | Server              | Must be `production` in Staging and Production.                                       |
| `PORT`                                                  | Dockerfile / Cloud Run | Server              | `8080`.                                                                               |
| `DATABASE_URL`                                          | **GCP Secret Manager** | Server-only         | PostgreSQL connection string (`?sslmode=require` or Unix socket host parameter).      |
| `DATABASE_POOL_MAX`                                     | Cloud Run env var      | Server-only         | Max `pg` pool size per instance (e.g. `5`–`10`); keep total pool below DB limit.      |
| `NEXT_PUBLIC_APP_URL`                                   | Build / Cloud Run env  | Public              | `https://tools.jasconnect.co.in` in Production.                                       |
| `NEXT_PUBLIC_JAS_WEBSITE_URL`                           | Build / Cloud Run env  | Public              | `https://www.jasconnect.co.in`.                                                       |
| `NEXT_PUBLIC_JAS_COMMUNITY_URL`                         | Build / Cloud Run env  | Public              | `https://www.jasconnect.co.in/community`.                                             |
| `NEXT_PUBLIC_ALLOW_INDEXING`                            | Build / Cloud Run env  | Public              | `false` in Staging & pre-cutover; `true` only after explicit owner release approval.  |
| `PRIVACY_NOTICE_VERSION`                                | Cloud Run env var      | Server-only         | Approved privacy notice version (e.g. `1.0`) recorded with requirement consents.      |
| `TURNSTILE_SITE_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloud Run env          | Public (if enabled) | Cloudflare Turnstile site key (optional; graceful skip if unset).                     |
| `TURNSTILE_SECRET_KEY`                                  | **GCP Secret Manager** | Server-only         | Cloudflare Turnstile secret key (required only if Turnstile is enabled).              |
| `TRUSTED_PROXY_HOPS`                                    | Cloud Run env var      | Server-only         | Must match exact LB + Cloud Run hop count for `extractClientIp()` in `rate-limit.ts`. |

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

- **Application Layer (`src/lib/security/rate-limit.ts`):** Uses `IN_MEMORY_SINGLE_INSTANCE` rate limiting keyed by `extractClientIp()` (which depends on `TRUSTED_PROXY_HOPS`). In-memory counters are per-container and do not synchronize across multiple Cloud Run instances.
- **Edge Layer (Required for Production):** Attach a **GCP Cloud Armor** security policy to the External HTTPS Load Balancer with rate-based rules on `POST /api/requirements`, `POST /api/network`, `POST /api/research`, and `POST /api/events` to enforce global multi-instance throttling (`429`).
- **Database Layer (Optional Enhancement):** If strict cross-instance application-level quotas are required beyond Cloud Armor, add a dedicated PostgreSQL-backed rate-limit store (`UNVERIFIED` / deferred).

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

## 11. Launch Blockers (`UNVERIFIED` / `PENDING OWNER APPROVAL`)

1. **Docker & GCP CLI Verification:** `docker` and `gcloud` are unavailable in the current workspace; container build, Artifact Registry push, and Cloud Run deployment remain unexecuted.
2. **Owner Infrastructure Decisions:** Confirm GCP Project ID, Region, Artifact Registry repository, PostgreSQL hosting option (A, B, or C), Cloud SQL instance connection name, and Cloud Armor policy.
3. **Proxy Hop Verification:** Confirm exact `TRUSTED_PROXY_HOPS` value in Staging behind the External HTTPS Load Balancer before Production cutover.
4. **DNS & Indexing Sign-Off:** Complete `tools.jasconnect.co.in` DNS cutover and keep `NEXT_PUBLIC_ALLOW_INDEXING=false` until explicit Product Owner release approval.
5. **Release Gates:** Resolve `PENDING_STITCH_UI` and all remaining gates in `RELEASE_READINESS_MATRIX.md`.
