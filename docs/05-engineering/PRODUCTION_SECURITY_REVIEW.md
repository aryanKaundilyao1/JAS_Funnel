# Production Security Review — JAS Funnel

## 1. Purpose

Document the Phase 6 security review of **JAS Funnel** (`JAS-TOOL-001`), covering verified application security controls, PostgreSQL-backed distributed rate limiting, dependency vulnerability status, and mandatory production infrastructure requirements prior to Cloud Run deployment.

Related: [SECURITY_REQUIREMENTS.md](SECURITY_REQUIREMENTS.md) | [RELEASE_READINESS_MATRIX.md](RELEASE_READINESS_MATRIX.md) | [PRODUCTION_DEPLOYMENT_RUNBOOK.md](../06-launch/PRODUCTION_DEPLOYMENT_RUNBOOK.md)

---

## 2. Verified Application Security Controls

All controls below are implemented in source and verified by automated unit tests (`src/tests/unit/security-hardening.test.ts`, `src/tests/unit/env-and-security.test.ts`, `src/tests/unit/seo-and-monitoring.test.ts`, `src/tests/unit/internal-analytics-and-exports.test.ts`, `src/tests/unit/requirements-api.test.ts`, `src/tests/unit/network-research-analytics-api.test.ts`):

1. **Origin / CSRF Validation (`isAllowedOrigin` — `src/lib/security/origin.ts`):**
   - Safe HTTP methods (`GET`, `HEAD`, `OPTIONS`) pass through.
   - Mutating requests (`POST`, etc.) with `Origin` or `Referer` headers are validated against the request origin, optional explicit `allowedOrigin`, and configured `NEXT_PUBLIC_APP_URL`.
   - Malformed, `"null"`, or cross-origin `Origin`/`Referer` headers are rejected (verified in `src/tests/unit/security-hardening.test.ts`).
2. **Optional Cloudflare Turnstile Verification (`verifyTurnstileToken` — `src/lib/security/origin.ts`):**
   - When `TURNSTILE_SECRET_KEY` is configured, tokens are verified server-side via `https://challenges.cloudflare.com/turnstile/v0/siteverify` with a 5-second timeout (`AbortSignal.timeout(5_000)`).
   - Missing tokens, failed verifications, and upstream verification errors return `{ ok: false, reason }`.
   - When `TURNSTILE_SECRET_KEY` is unset, verification gracefully skips (`{ ok: true, skipped: true }`) (verified in `src/tests/unit/security-hardening.test.ts`).
3. **Proxy-Aware Client IP Extraction (`TRUSTED_PROXY_HOPS` — `src/lib/security/rate-limit.ts`):**
   - `extractClientIp` ignores client-supplied `x-forwarded-for` and `x-real-ip` headers when `TRUSTED_PROXY_HOPS` is unset or `<= 0` (defaulting to `"127.0.0.1"`), preventing trivial rate-limit bypass via header spoofing.
   - When `TRUSTED_PROXY_HOPS > 0` (e.g., behind Cloud Run / Google Cloud Load Balancer), it selects the rightmost untrusted hop at `parts.length - hops` and sanitizes candidate strings (rejecting whitespace and values > 45 chars).
4. **HTTP Security Headers (`next.config.ts`):**
   - `poweredByHeader: false` disables `X-Powered-By`.
   - Applies to `/(.*)`:
     - `X-Content-Type-Options: nosniff`
     - `X-Frame-Options: DENY`
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
     - `Content-Security-Policy`: `default-src 'self'`, `script-src 'self' 'unsafe-inline'` (plus `'unsafe-eval'` only in non-production) `https://challenges.cloudflare.com`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`, `font-src 'self' data:`, `connect-src 'self' https://challenges.cloudflare.com`, `frame-src https://challenges.cloudflare.com`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`.
     - `Strict-Transport-Security: max-age=31536000; includeSubDomains` (injected when `NODE_ENV === "production"`).
5. **Strict Server-Side Input, Rate-Limit & Payload Validation:**
   - All `POST` routes enforce `MAX_JSON_PAYLOAD_BYTES` (`64 KB`) via `isContentLengthWithinLimit` and parse payloads with strict Zod schemas (`src/lib/validation/`).
   - Distributed rate limiting (`checkRateLimitDistributed` in `src/lib/security/rate-limit.ts` -> `checkPostgresRateLimit` in `src/lib/security/rate-limit-pg.ts`) persists fixed-window buckets in PostgreSQL (`rate_limit_buckets` from `0003_phase6_rate_limit_buckets.sql`, verified by `src/tests/integration/rate-limit-db.test.ts`), with `IN_MEMORY_SINGLE_INSTANCE` fallback when DB is unconfigured/unavailable.
   - Storage-growth control: `pruneExpiredRateLimitBuckets(nowMs?, dbClient?)` in `src/lib/security/rate-limit-pg.ts` deletes expired buckets (`reset_at < now`, indexed by `idx_rate_limit_buckets_reset_at`) while preserving active buckets, returning `0` when PostgreSQL is unconfigured.
   - `POST /api/events` and `POST /api/research` explicitly reject PII and exact private financial inputs.
   - Honeypot field (`honeypot`) and SHA-256 duplicate cooldown (`DUPLICATE_COOLDOWN_MS = 15 minutes`) protect intake endpoints.
6. **Log & Error Redaction (`redactSensitiveData`, `logApiEvent`, `logApiError` — `src/lib/security/index.ts`, `src/lib/monitoring/logger.ts`):**
   - Recursively redacts PII (`email`, `fullName`, `companyName`, `phone`, `linkedinUrl`), calculator financials (`targetRevenue`, `expectedRevenue`, `dealValue`, `prospects`, `bookedMeetings`, etc.), and secrets (`DATABASE_URL`, `JAS_API_SECRET`, `TURNSTILE_SECRET_KEY`, `token`, `password`, `authorization`, `cookie`).
   - `logger.ts` additionally blocks operational payload keys (`rawBody`, `description`, `calculatorInputs`, `funnelCounts`, `connectionString`, etc.) and never emits stack traces or SQL strings.
   - `src/app/error.tsx` emits only a minimal non-sensitive `digest` marker when present.
   - `GET /api/health` never leaks environment variables, connection strings, or credentials.
7. **CSV Formula Injection Neutralization (`sanitizeCsvCell` — `src/lib/internal/exports.ts`):**
   - Prefixes any cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with a leading single quote (`'`) before applying RFC 4180 CSV quoting, and enforces explicit field allowlists (`REQUIREMENT_EXPORT_ALLOWLIST`, `NETWORK_EXPORT_ALLOWLIST`, `RESEARCH_EXPORT_ALLOWLIST`) with bounded `limit` (max `500`) and `offset`.
8. **Zero Public Admin Routes:**
   - No `/api/admin/*` HTTP routes exist in `src/app/api/`. Internal management operations remain gated behind `OperatorContext` (`INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"` in `src/lib/internal/authorization.ts`) and local operator CLI tooling.

---

## 3. Dependency Audit Status (`pnpm audit --prod`)

| Package / Path      | Status / Version        | Advisory & Assessment                                                                                                                                                                                                                                           |
| :------------------ | :---------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drizzle-orm`       | `0.45.4`                | **CLEAN / PATCHED:** Upgraded from earlier `0.45.x` to `0.45.4`, remediating `GHSA-gpj5-g38j-94v9`. Zero `drizzle-orm` advisories in `pnpm audit --prod`.                                                                                                       |
| `next > postcss`    | `<=8.5.22` (transitive) | **5 TRANSITIVE ADVISORIES (3 high, 2 moderate — ZERO RUNTIME EXPOSURE):** Build-time CSS `sourceMappingURL` parsing advisories inside `next`'s transitive `postcss` dependency. Static and server routes do not process untrusted user-supplied CSS at runtime. |
| `vitest` (dev-only) | `3.2.7`                 | **DEV-ONLY (EXCLUDED FROM PROD):** Dev/test-runner advisories in `vitest` transitive dependencies; excluded from `pnpm audit --prod` and not included in the production standalone container (`Dockerfile`).                                                    |

---

## 4. Mandatory Production Security Requirements

1. **Multi-Instance & Edge Rate Limiting (PostgreSQL + Cloud Armor):**
   - `checkRateLimitDistributed` (`src/lib/security/rate-limit.ts` / `rate-limit-pg.ts`) shares rate-limit buckets across Cloud Run instances via PostgreSQL (`rate_limit_buckets`), falling back to `IN_MEMORY_SINGLE_INSTANCE` if DB is unavailable.
   - Schedule periodic execution of `pruneExpiredRateLimitBuckets` (or equivalent DB maintenance) to bound `rate_limit_buckets` storage growth over time.
   - **Requirement:** Multi-instance Cloud Run deployments **MUST** also enforce edge rate limiting via **GCP Cloud Armor** in front of the service to absorb volumetric abuse before requests reach Node.js or Cloud SQL.
2. **Proxy Hop Configuration:**
   - Set `TRUSTED_PROXY_HOPS` accurately for the Cloud Run / Load Balancer hop count (e.g., `1` or `2` depending on Cloud Load Balancing + Cloud Run ingress topology) so `extractClientIp` resolves the real client IP without trusting spoofed headers.
3. **Secret Management:**
   - `DATABASE_URL`, `TURNSTILE_SECRET_KEY` (if enabled), and future `JAS_API_SECRET` must be stored in **GCP Secret Manager** and mounted at runtime—never baked into Docker images or `NEXT_PUBLIC_*` build arguments.
4. **Database Least Privilege:**
   - Use a dedicated non-superuser PostgreSQL application role for Cloud Run with only required `SELECT`/`INSERT`/`UPDATE` privileges on `jas_funnel` tables, while running schema migrations under a controlled migration job/role.
