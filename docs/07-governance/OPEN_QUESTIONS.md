# Open Questions — JAS Funnel

## 1. Purpose

List unresolved questions and dependencies requiring Product Owner input before Phase 4 UI & Phase 6 production launch (Phase 3A–3C, Phase 4 backend/internal management, and Phase 5 hardening/SEO/runbooks are implemented and unit/build-verified; public UI pages remain **NOT IMPLEMENTED — AWAITING STITCH**, WorkOS/JAS staff auth remains **UNVERIFIED**, and live PostgreSQL persistence remains **UNVERIFIED** with `DATABASE_URL` unset).

Related: [OWNER_DECISIONS.md](OWNER_DECISIONS.md) | [LAUNCH_CHECKLIST.md](../06-launch/LAUNCH_CHECKLIST.md) | [RELEASE_READINESS_MATRIX.md](../05-engineering/RELEASE_READINESS_MATRIX.md)

## 2. Questions for Product Owner

1. **Canonical Route:** Confirm `/funnel` as canonical with `/sales-funnel-calculator` redirecting (`301`/`308`) to `/funnel`.
2. **Brand Assets:** Please provide exact hex codes for _Pantone Surf the Web_ blue and _Ethereal Green_, typography names, and logo files (or access to the main JAS stylesheet).
3. **Database & PostgreSQL Provisioning:** Phase 3A/4 uses Drizzle ORM + `pg` with SQL migrations `0001_initial_schema.sql` and `0002_phase3a_idempotency_and_indexes.sql` (`UNVERIFIED` against a live DB; `DATABASE_URL` unset). For local macOS verification, provision PostgreSQL via Homebrew (`brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, set `DATABASE_URL` in `.env.local`), or provide staging `DATABASE_URL` access to run `pnpm db:check:strict`, `pnpm db:migrate`, and the 4 integration test files (`requirements-db`, `network-db`, `research-db`, `analytics-db`).
4. **Google Stitch Designs:** Confirm when [STITCH_PROMPTS.md](../03-design/STITCH_PROMPTS.md) has been run and share the approved Stitch exports (`STITCH-01` – `STITCH-06`) required by [COMPONENT_INVENTORY.md](../03-design/COMPONENT_INVENTORY.md) for Phase 4 public UI.
5. **Internal Staff Auth & Qualification Activation:** Confirm WorkOS / JAS staff SSO integration details (`INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"` in `src/lib/internal/authorization.ts`) before building `/api/admin/*` routes or the [INTERNAL_MANAGEMENT_SPECIFICATION.md](../03-design/INTERNAL_MANAGEMENT_SPECIFICATION.md) workspace, and approve/adjust the proposed 100-point qualification rubric (`src/lib/requirements/qualification.ts`, currently `PROPOSED — NOT PRODUCTION ACTIVATED`).
6. **Cloudflare Turnstile:** Confirm whether Turnstile keys will be provisioned for MVP abuse protection, or if Zod + rate-limit + honeypot + duplicate hash suffices for launch.
7. **Legal & Retention Policy:** Provide approved data retention windows (`RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY"` in `src/lib/consent/retention.ts`) and legal copy for `/privacy` and `/terms`, or confirm launching with a clearly labeled notice version pending legal review.
8. **GCP & DNS:** Confirm target GCP project, Cloud Run / Cloud SQL setup, and DNS management owner for `tools.jasconnect.co.in`.
