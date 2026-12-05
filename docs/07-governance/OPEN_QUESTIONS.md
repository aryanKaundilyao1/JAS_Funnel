# Open Questions — JAS Funnel

## 1. Purpose

List unresolved questions and dependencies requiring Product Owner input before Phase 4 UI & Phase 6 production launch (Phase 3A–3C, Phase 4 backend/internal management, Phase 5 hardening/SEO/runbooks, and Phase 6 local PostgreSQL 17.12 verification + PG-backed rate limiting + live HTTP smoke test are complete; public UI pages remain **NOT IMPLEMENTED — AWAITING STITCH**, WorkOS/JAS staff auth remains **UNVERIFIED**, and `docker`/`gcloud` container & GCP cloud provisioning remain **BLOCKED / UNVERIFIED**).

Related: [OWNER_DECISIONS.md](OWNER_DECISIONS.md) | [LAUNCH_CHECKLIST.md](../06-launch/LAUNCH_CHECKLIST.md) | [RELEASE_READINESS_MATRIX.md](../05-engineering/RELEASE_READINESS_MATRIX.md)

## 2. Questions for Product Owner

1. **Canonical Route:** Confirm `/funnel` as canonical with `/sales-funnel-calculator` redirecting (`301`/`308`) to `/funnel`.
2. **Brand Assets:** Please provide exact hex codes for _Pantone Surf the Web_ blue and _Ethereal Green_, typography names, and logo files (or access to the main JAS stylesheet).
3. **Cloud SQL & GCP Provisioning:** Local PostgreSQL 17.12 (`jas_funnel_dev` via `.env.local`) is verified with migrations `0001`–`0003`, all `5` DB integration test suites (`11` tests), and `scripts/smoke-test.mjs --with-write`. Confirm the target GCP Cloud SQL hosting option (Option A/B/C in [INFRASTRUCTURE_CONFIGURATION.md](../06-launch/INFRASTRUCTURE_CONFIGURATION.md)), Project ID, Region, and Secret Manager setup.
4. **Stitch Import Audit Discrepancies (`STITCH_DESIGN_INVENTORY.md`):** Confirm (a) unifying Pages 01–03 navbar/footer to remove `/network` in favor of `Community -> https://www.jasconnect.co.in/community`, (b) whether to add `AED`, `CAD`, `AUD` to backend `CURRENCIES`, (c) `input-measurement` label mapping (`New contract value`, `New monthly recurring revenue`, `Other new-sales measurement`), (d) shipping the 5 Stitch-designed calculator tabs/charts + export button for MVP (deferring Radar/Waterfall/Fullscreen UI), and (e) proceeding with provisional Stitch tokens (`#1F3B8F`, `#D8ECD6`, `#2C4A2B`, `Archivo`/`Lato`/`Source Code Pro`) until official JAS SVGs/hexes are supplied.
5. **Internal Staff Auth & Qualification Activation:** Confirm WorkOS / JAS staff SSO integration details (`INTERNAL_AUTH_INTEGRATION_STATUS = "UNVERIFIED"` in `src/lib/internal/authorization.ts`) before building `/api/admin/*` routes or the [INTERNAL_MANAGEMENT_SPECIFICATION.md](../03-design/INTERNAL_MANAGEMENT_SPECIFICATION.md) workspace, and approve/adjust the proposed 100-point qualification rubric (`src/lib/requirements/qualification.ts`, currently `PROPOSED — NOT PRODUCTION ACTIVATED`).
6. **Cloudflare Turnstile:** Confirm whether Turnstile keys will be provisioned for MVP abuse protection, or if Zod + rate-limit + honeypot + duplicate hash suffices for launch.
7. **Legal & Retention Policy:** Provide approved data retention windows (`RETENTION_POLICY_STATUS = "PENDING_LEGAL_POLICY"` in `src/lib/consent/retention.ts`) and legal copy for `/privacy` and `/terms`, or confirm launching with a clearly labeled notice version pending legal review.
8. **GCP & DNS:** Confirm target GCP project, Cloud Run / Cloud SQL setup, and DNS management owner for `tools.jasconnect.co.in`.
