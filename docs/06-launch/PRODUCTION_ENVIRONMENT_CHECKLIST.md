# Production Environment Checklist — JAS Funnel

## 1. Purpose

Define strict environment configuration boundaries across **Development**, **Test**, **Staging**, and **Production** for **JAS Funnel** (`JAS-TOOL-001`).

Related: [PRODUCTION_DEPLOYMENT_RUNBOOK.md](PRODUCTION_DEPLOYMENT_RUNBOOK.md) | [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) | [SECURITY_REQUIREMENTS.md](../05-engineering/SECURITY_REQUIREMENTS.md)

---

## 2. Environment Matrix

| Variable / Control                    | Development (`local`)                                      | Test (`vitest` / CI)                                 | Staging (Pre-Production)               | Production (`tools.jasconnect.co.in`)                    |
| :------------------------------------ | :--------------------------------------------------------- | :--------------------------------------------------- | :------------------------------------- | :------------------------------------------------------- |
| `NODE_ENV`                            | `development`                                              | `test`                                               | `production`                           | `production`                                             |
| `NEXT_PUBLIC_APP_URL`                 | `http://localhost:3000`                                    | `http://localhost:3000` (or mock)                    | `https://<STAGING_DOMAIN>`             | `https://tools.jasconnect.co.in`                         |
| `NEXT_PUBLIC_ALLOW_INDEXING`          | `false` (or unset)                                         | `false`                                              | **`false` (MANDATORY)**                | `false` until owner release approval, then **`true`**    |
| `robots.txt` / `sitemap.xml`          | `Disallow: /` / empty                                      | `Disallow: /` / empty                                | `Disallow: /` / empty                  | Allows `/` (excludes `/api/`, `/thank-you`) when enabled |
| `DATABASE_URL`                        | Local PostgreSQL 17.12 (`jas_funnel_dev` via `.env.local`) | Empty (unit) or local `jas_funnel_dev` (integration) | Staging Cloud SQL via Secret Manager   | Production Cloud SQL via Secret Manager                  |
| `TRUSTED_PROXY_HOPS`                  | `0` or unset                                               | `0` (unit-tested with `1`/`2`)                       | Matches staging LB/Cloud Run hop count | Matches production LB/Cloud Run hop count                |
| `PRIVACY_NOTICE_VERSION`              | `1.0`                                                      | `1.0`                                                | Approved notice version                | Approved notice version                                  |
| `TURNSTILE_SECRET_KEY` / Site Key     | Unset (graceful skip)                                      | Unset or mocked                                      | Staging Turnstile keys (if enabled)    | Production Turnstile keys (if owner-approved)            |
| `JAS_API_BASE_URL` / `JAS_API_SECRET` | Unset                                                      | Unset                                                | Unset (until JAS sync approved)        | Unset (until JAS sync approved)                          |
| Rate Limiting (PG + Cloud Armor)      | PG `rate_limit_buckets` + in-memory fallback               | PG `rate_limit_buckets` / mocked                     | PG + Cloud Armor recommended           | PG `rate_limit_buckets` + **Cloud Armor REQUIRED**       |

---

## 3. Mandatory Environment Isolation Rules

1. **Indexing Safety (`NEXT_PUBLIC_ALLOW_INDEXING`):**
   - `src/lib/seo/metadata.ts` (`isIndexingEnabled()`) requires **both** `NODE_ENV === "production"` **and** `NEXT_PUBLIC_ALLOW_INDEXING === "true"`.
   - **Staging MUST ALWAYS set `NEXT_PUBLIC_ALLOW_INDEXING=false`** so search engines never index pre-release environments.
   - **Production MUST keep `NEXT_PUBLIC_ALLOW_INDEXING=false` during canary/smoke testing** and flip to `true` only after explicit Product Owner release approval.
2. **Database Isolation:**
   - Never point Development, Test, or Staging at the Production Cloud SQL instance.
   - Never run `drizzle-kit` destructive drops or unreviewed manual SQL against Production.
3. **Secret Hygiene:**
   - Never prefix server secrets (`DATABASE_URL`, `TURNSTILE_SECRET_KEY`, `JAS_API_SECRET`) with `NEXT_PUBLIC_`.
   - Never commit `.env`, `.env.local`, or `.env.production` to Git.
4. **Proxy Hop Accuracy (`TRUSTED_PROXY_HOPS`):**
   - Leaving `TRUSTED_PROXY_HOPS` unset/`0` in production causes `extractClientIp` to fall back to `"127.0.0.1"` for all requests.
   - Setting `TRUSTED_PROXY_HOPS` too high allows clients to spoof `x-forwarded-for`. Verify the exact proxy hop count in Staging before Production cutover.
