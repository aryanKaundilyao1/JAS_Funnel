# Security Requirements — JAS Funnel

## 1. Purpose

Define mandatory application security, abuse-protection, and secret-management controls (`JF-SEC-001`).

Related: [API_CONTRACTS.md](../02-architecture/API_CONTRACTS.md) | [PRIVACY_AND_CONSENT.md](../04-data/PRIVACY_AND_CONSENT.md)

## 2. Controls

1. **Server-Side Validation:** All `POST` endpoints validate payloads with strict Zod schemas, length limits, and enum allowlists.
2. **Abuse & Duplicate Protection:**
   * Per-IP rate limiting on `POST /api/requirements` and `POST /api/network/interests`.
   * Hidden honeypot field (`honeypot` must be empty).
   * Optional Cloudflare Turnstile only if configured and approved.
   * Duplicate submission hash (`email + category + normalized description`) blocking rapid resubmissions (`409 Conflict`).
3. **Least-Privilege Data Access:**
   * No public `GET` endpoints for `business_contacts`, `business_requirements`, `network_interests`, or `consent_records`.
   * Production error responses return generic messages + correlation ID—never stack traces, SQL errors, or connection strings.
4. **Secret Management:**
   * Database credentials and future admin keys live strictly in server environment variables / GCP Secret Manager.
   * Never expose privileged keys in `NEXT_PUBLIC_*` variables or commit `.env*` files.
