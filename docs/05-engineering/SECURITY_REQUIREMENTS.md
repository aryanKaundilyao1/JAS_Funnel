# Security Requirements — JAS Funnel

## 1. Purpose

Define mandatory application security, abuse-protection, and secret-management controls (`JF-SEC-001`).

Related: [API_CONTRACTS.md](../02-architecture/API_CONTRACTS.md) | [PRIVACY_AND_CONSENT.md](../04-data/PRIVACY_AND_CONSENT.md) | [PRODUCTION_SECURITY_REVIEW.md](PRODUCTION_SECURITY_REVIEW.md)

## 2. Controls

1. **Server-Side Validation & Origin Checks:**
   - All `POST` endpoints enforce `MAX_JSON_PAYLOAD_BYTES` (`64 KB`) and validate payloads with strict Zod schemas, length limits, and enum allowlists.
   - `isAllowedOrigin` (`src/lib/security/origin.ts`) validates `Origin` / `Referer` on mutating HTTP requests against request origin and `NEXT_PUBLIC_APP_URL`.
2. **Abuse & Duplicate Protection:**
   - Rate limiting on `POST /api/requirements`, `POST /api/network/interests`, `POST /api/research`, and `POST /api/events` (`src/lib/security/rate-limit.ts`), with `TRUSTED_PROXY_HOPS` gating `x-forwarded-for` / `x-real-ip` parsing.
   - Multi-instance Cloud Run deployments **must** enforce edge rate limiting via GCP Cloud Armor or a shared store (`IN_MEMORY_SINGLE_INSTANCE` is per-instance only).
   - Hidden honeypot field (`honeypot` must be empty).
   - Optional Cloudflare Turnstile (`verifyTurnstileToken` in `src/lib/security/origin.ts`) when `TURNSTILE_SECRET_KEY` is configured.
   - Duplicate submission hash (`email + category + normalized description`) blocking rapid resubmissions (`409 Conflict`).
3. **HTTP Security Headers & Export Safety:**
   - `next.config.ts` sets `poweredByHeader: false`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`, and production `Strict-Transport-Security`.
   - Internal CSV exports (`src/lib/internal/exports.ts`) neutralize spreadsheet formula injection (`sanitizeCsvCell`).
4. **Least-Privilege Data Access & Log Redaction:**
   - Zero public `GET` endpoints for `business_contacts`, `business_requirements`, `network_interests`, or `consent_records`, and zero public `/api/admin/*` routes.
   - `redactSensitiveData` (`src/lib/security/index.ts`) and `logApiEvent` / `logApiError` (`src/lib/monitoring/logger.ts`) strip PII, calculator inputs, and secrets; production errors return generic messages + correlation ID (`requestId`).
5. **Secret Management:**
   - Database credentials and future admin keys live strictly in server environment variables / GCP Secret Manager.
   - Never expose privileged keys in `NEXT_PUBLIC_*` variables or commit `.env*` files.
