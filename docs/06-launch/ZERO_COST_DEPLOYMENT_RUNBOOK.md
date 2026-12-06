# JAS Tools — Zero-Cost Standalone Deployment Runbook (Render Free + Neon Free + WorkOS)

**Status:** Ready for owner provisioning (`₹0/month` free-tier architecture).  
**Scope:** Standalone JAS Tools beta (`Render Free Web Service` + `Neon Free PostgreSQL` + `WorkOS AuthKit` + private GitHub repository). Do not use Render Free PostgreSQL and do not integrate with the main JAS Connect platform.

---

## 1. Neon Free PostgreSQL Setup

1. Create a free project in **Neon Console** (`https://console.neon.tech`) with PostgreSQL 16/17 in your closest region (e.g., AWS Singapore `ap-southeast-1` to match Render Singapore).
2. Keep the default Neon owner/migration role for **migrations and backups only**.
3. Create a **least-privilege application role** (`jas_tools_app`) in Neon SQL Editor:
   ```sql
   CREATE ROLE jas_tools_app WITH LOGIN PASSWORD '<STRONG_GENERATED_PASSWORD>';
   GRANT USAGE ON SCHEMA public TO jas_tools_app;
   GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO jas_tools_app;
   GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO jas_tools_app;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public
     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO jas_tools_app;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public
     GRANT USAGE, SELECT ON SEQUENCES TO jas_tools_app;
   ```
4. Record two separate connection strings (never commit or store in Git):
   - **App runtime (`DATABASE_URL`):** Neon **pooled** (`-pooler`) endpoint using `jas_tools_app` with `sslmode=verify-full` (or `sslmode=require`).
   - **Migrations / backups (`DIRECT_DATABASE_URL`):** Neon **direct** (non-pooled) endpoint using the owner/migration role with `sslmode=verify-full` (or `sslmode=require`).
5. Apply migrations from an authorized operator machine (do not import synthetic local test records):
   ```bash
   set -a && source .env.neon.local && set +a
   pnpm db:migrate
   pnpm db:status
   pnpm db:check:strict
   ```
   _(If `jas_tools_app` was created before running `pnpm db:migrate`, re-run the `GRANT` statements above after the first migration, or rely on `ALTER DEFAULT PRIVILEGES`.)_

---

## 2. WorkOS AuthKit Setup

1. Create an isolated **JAS Tools** application in the WorkOS Dashboard (do not reuse main JAS Connect production credentials).
2. Enable **Email + Magic Auth / OTP** (passwordless email verification). Do not enable paid Enterprise SSO/SAML, custom auth domains, or other billable add-ons.
3. Confirm in the WorkOS Billing/Plan page whether billing details are required for production environment activation before promoting beyond staging/development.
4. Once Render provides your HTTPS URL (e.g. `https://<service>.onrender.com`), add:
   - **Redirect URI:** `https://<service>.onrender.com/auth/callback`
   - **App Homepage / Logout Redirect:** `https://<service>.onrender.com/`
5. Generate a 32+ character cookie password:
   ```bash
   openssl rand -base64 32
   ```

---

## 3. Render Free Web Service Setup

Use Render's **native Node.js runtime** (simpler than Docker; `render.yaml` is provided at repo root):

- **Plan:** `Free` (`$0/month`, 512 MB RAM, sleeps after 15 minutes of inactivity)
- **Runtime:** `Node` (Node 22+)
- **Build Command:** `pnpm install --frozen-lockfile && pnpm build`
- **Start Command:** `pnpm start` (runs `next start -H 0.0.0.0`, binding `0.0.0.0` and honoring Render's `PORT`)
- **Health Check Path:** `/api/health`
- **Environment Variables (Render Dashboard -> Environment):**
  - `NODE_ENV=production`
  - `NODE_VERSION=22`
  - `NEXT_TELEMETRY_DISABLED=1`
  - `PRIVACY_NOTICE_VERSION=1.0`
  - `DATABASE_POOL_MAX=5`
  - `JAS_LOCAL_E2E_AUTH_HARNESS=false`
  - `NEXT_PUBLIC_APP_URL=https://<your-render-service>.onrender.com`
  - `NEXT_PUBLIC_JAS_WEBSITE_URL=https://www.jasconnect.co.in`
  - `NEXT_PUBLIC_JAS_COMMUNITY_URL=https://www.jasconnect.co.in/community`
  - `DATABASE_URL=<Neon pooled URL with jas_tools_app & sslmode=verify-full>`
  - `WORKOS_CLIENT_ID=<WorkOS client_id>`
  - `WORKOS_API_KEY=<WorkOS sk_... key>`
  - `WORKOS_COOKIE_PASSWORD=<32+ char secret>`
  - `NEXT_PUBLIC_WORKOS_REDIRECT_URI=https://<your-render-service>.onrender.com/auth/callback`
  - Optional Turnstile: `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`

---

## 4. Free-Tier Resource Optimization & Quota Monitoring

- **Render Free limits:** 512 MB RAM, 750 free instance hours/month, spins down after 15 minutes of inactivity (first request after sleep takes ~15–45s). Do not add artificial keep-alive pingers.
- **Neon Free limits:** 0.5 GB storage, 191.9 compute hours/month (scales to zero after 5 minutes of inactivity), 10 GB egress/month, 24h point-in-time restore window. `DATABASE_POOL_MAX=5` and `connectionTimeoutMillis: 10000` keep connection overhead low and survive cold wakeups.
- **Periodic maintenance (from authorized operator shell):**
  - Monitor Neon storage/compute quotas in Neon Console weekly.
  - Prune expired `rate_limit_buckets` rows periodically (`DELETE FROM rate_limit_buckets WHERE window_start < NOW() - INTERVAL '1 day';`).

---

## 5. Authorized Operator Data Management

Run via [scripts/internal-management/cli.mjs](file:///Users/aryankaundilya/Downloads/JAS_Funnel-main/scripts/internal-management/cli.mjs) against `DATABASE_URL` (stored in a `chmod 600` local env file, never inline on the command line):

```bash
# List registered users & stats
node scripts/internal-management/cli.mjs --operator <operator-id> --command user-stats
node scripts/internal-management/cli.mjs --operator <operator-id> --command list-users --limit 25
node scripts/internal-management/cli.mjs --operator <operator-id> --command user-detail --user-id <uuid>

# Review pending requirements (distinguishes quick_enquiry vs detailed_requirements via submissionEntryPoint)
node scripts/internal-management/cli.mjs --operator <operator-id> --command list-pending --limit 25
node scripts/internal-management/cli.mjs --operator <operator-id> --command review-requirement --requirement-id <uuid>

# View authorized contact & consent records (requires --include-contact + --reason)
node scripts/internal-management/cli.mjs --operator <operator-id> --command review-requirement --requirement-id <uuid> --include-contact --reason "Initial commercial triage"
node scripts/internal-management/cli.mjs --operator <operator-id> --command consent-records --requirement-id <uuid> --reason "Compliance audit"

# Update verification status
node scripts/internal-management/cli.mjs --operator <operator-id> --command update-status --requirement-id <uuid> --status IN_REVIEW --reason "Reviewed by JAS team"

# Export authorized CSV/JSON (never commit exports to Git)
node scripts/internal-management/cli.mjs --operator <operator-id> --command export-requirements --format csv --out ./tmp-export.csv --reason "Weekly review"
```

---

## 6. Encrypted Backup & Recovery Procedure

Because Neon Free limits point-in-time restore to a short window (24 hours), take encrypted logical backups before schema changes and on a regular schedule:

```bash
# 1. Dump using Neon DIRECT_DATABASE_URL (custom format, compressed)
pg_dump "$DIRECT_DATABASE_URL" --format=custom --no-owner --no-acl --file="jas-tools-$(date +%F).dump"

# 2. Encrypt locally (never store unencrypted dumps or commit to Git/public storage)
gpg --symmetric --cipher-algo AES256 "jas-tools-$(date +%F).dump"
rm -f "jas-tools-$(date +%F).dump"

# 3. Verify restore into an isolated Neon branch or local test database
gpg --decrypt "jas-tools-$(date +%F).dump.gpg" > /tmp/restore-test.dump
pg_restore --dbname="$ISOLATED_TEST_DATABASE_URL" --clean --if-exists /tmp/restore-test.dump
rm -f /tmp/restore-test.dump
```
