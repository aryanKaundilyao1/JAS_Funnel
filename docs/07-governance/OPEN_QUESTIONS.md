# Open Questions — JAS Funnel

## 1. Purpose

List unresolved questions and dependencies requiring Product Owner input before Phase 4–6 execution (Phase 3A backend APIs, Phase 3B design-independent browser clients/hooks, and Phase 3C owner-authorized visualization data/hook layers are implemented and unit-verified; public UI pages remain **NOT IMPLEMENTED — AWAITING STITCH**, and live PostgreSQL persistence remains **UNVERIFIED**).

Related: [OWNER_DECISIONS.md](OWNER_DECISIONS.md) | [LAUNCH_CHECKLIST.md](../06-launch/LAUNCH_CHECKLIST.md)

## 2. Questions for Product Owner

1. **Canonical Route:** Confirm `/funnel` as canonical with `/sales-funnel-calculator` redirecting (`301`/`308`) to `/funnel`.
2. **Brand Assets:** Please provide exact hex codes for _Pantone Surf the Web_ blue and _Ethereal Green_, typography names, and logo files (or access to the main JAS stylesheet).
3. **Database & ORM:** Phase 3A uses **Drizzle ORM 0.44.7 + `pg` 8.23.1** with SQL migrations `0001_initial_schema.sql` and `0002_phase3a_idempotency_and_indexes.sql` (`UNVERIFIED` against a live DB). Provide local/staging `DATABASE_URL` access to run `pnpm db:migrate`, `pnpm db:check`, and `requirements-db.test.ts`.
4. **Google Stitch Designs:** Confirm when [STITCH_PROMPTS.md](../03-design/STITCH_PROMPTS.md) has been run and share the approved Stitch exports (`STITCH-01` – `STITCH-06`) required by [COMPONENT_INVENTORY.md](../03-design/COMPONENT_INVENTORY.md) for Phase 4.
5. **Cloudflare Turnstile:** Confirm whether Turnstile keys will be provisioned for MVP abuse protection, or if Zod + rate-limit + honeypot + duplicate hash suffices for launch.
6. **Legal & Retention Policy:** Provide approved data retention windows and legal copy for `/privacy` and `/terms`, or confirm launching with a clearly labeled notice version pending legal review.
7. **GCP & DNS:** Confirm target GCP project, Cloud Run / Cloud SQL setup, and DNS management owner for `tools.jasconnect.co.in`.
