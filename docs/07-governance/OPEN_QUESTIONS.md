# Open Questions — JAS Funnel

## 1. Purpose

List unresolved questions and dependencies requiring Product Owner input before Phase 3–6 execution (Phase 2 pure-TypeScript calculation engine is complete).

Related: [OWNER_DECISIONS.md](OWNER_DECISIONS.md) | [LAUNCH_CHECKLIST.md](../06-launch/LAUNCH_CHECKLIST.md)

## 2. Questions for Product Owner

1. **Canonical Route:** Confirm `/funnel` as canonical with `/sales-funnel-calculator` redirecting (`301`/`308`) to `/funnel`.
2. **Brand Assets:** Please provide exact hex codes for _Pantone Surf the Web_ blue and _Ethereal Green_, typography names, and logo files (or access to the main JAS stylesheet).
3. **Database & ORM:** Phase 1 foundation uses **Drizzle ORM 0.44.7 + `pg` 8.23.1** with SQL migration `database/migrations/0001_initial_schema.sql` (`UNVERIFIED` against a live DB). Confirm Drizzle ORM for Phase 4 and provide local/staging `DATABASE_URL` access when ready to verify migrations and connectivity.
4. **Google Stitch Designs:** Confirm when [STITCH_PROMPTS.md](../03-design/STITCH_PROMPTS.md) has been run and share the approved Stitch exports for Phase 3.
5. **Cloudflare Turnstile:** Confirm whether Turnstile keys will be provisioned for MVP abuse protection, or if Zod + rate-limit + honeypot + duplicate hash suffices for launch.
6. **Legal & Retention Policy:** Provide approved data retention windows and legal copy for `/privacy` and `/terms`, or confirm launching with a clearly labeled notice version pending legal review.
7. **GCP & DNS:** Confirm target GCP project, Cloud Run / Cloud SQL setup, and DNS management owner for `tools.jasconnect.co.in`.
