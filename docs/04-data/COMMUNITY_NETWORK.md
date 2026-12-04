# Community & Network Specification — JAS Funnel

## 1. Purpose

Define how **JAS Funnel** connects visitors to the existing **JAS Community** and captures initial interest for the **Contributor Network** and **Business & Service-Provider Network** (`JF-NET-001`, `JF-NET-002`).

Related: [PAGE_STRUCTURE.md](../03-design/PAGE_STRUCTURE.md) | [API_CONTRACTS.md](../02-architecture/API_CONTRACTS.md)

> **Phase 4 Backend Status:**
>
> - **Implemented & Unit-Verified:** `POST /api/network/interests`, `networkInterestSchema` (`src/lib/validation/network.ts`), `src/lib/network/service.ts`, `src/lib/network/repository.ts`, and internal network management (`src/lib/network/management.ts` — `listNetworkInterestsForInternalReview`, `transitionNetworkInterestStatus`, `ALLOWED_NETWORK_STATUS_TRANSITIONS`) supporting `COMMUNITY`, `CONTRIBUTOR`, and `SERVICE_PROVIDER` registrations (`NET-{YYYY}-{6-HEX}` reference codes, duplicate hash cooldown, honeypot, rate limiting, `requireOperatorContext` gating).
> - **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):** Live DB persistence and `src/tests/integration/network-db.test.ts` (2 tests skipped when `DATABASE_URL` is unset) remain `UNVERIFIED` until `DATABASE_URL` is configured (macOS Homebrew: `brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, `.env.local` `DATABASE_URL`).
> - **Blocked / Deferred:** Public network registration UI forms (awaiting owner-approved Google Stitch designs) and `/api/admin/*` HTTP routes (awaiting verified staff auth).

## 2. Existing JAS Community (`JF-NET-001`)

- **Official URL:** `https://www.jasconnect.co.in/community`
- **MVP Behavior:** Link directly to the official community page. Do **not** duplicate community membership registration or claim that submitting an interest form automatically creates community membership.
- **Pending Verification:** Exact community onboarding flow on `jasconnect.co.in/community` is `UNVERIFIED` until inspected.

## 3. Contributor Network Interest (`JF-NET-002`)

- **Purpose:** Register professionals/businesses interested in sharing authorized commercial requirements or market intelligence.
- **Fields:** Full name, professional email, company, designation, industry expertise, geographic coverage, optional LinkedIn URL, opportunity categories, contribution preferences, and explicit agreement to contributor guidelines (must be authorized to share non-public info).
- **MVP Boundary:** Interest registration only. **No** contributor rewards, reputation scores, dashboards, paid referrals, or automated opportunity distribution.

## 4. Business & Service-Provider Interest (`JF-NET-002`)

- **Fields:** Company identity, industry, products/services, capabilities, target customers, target geographies, minimum engagement value, commercial preferences, relevant opportunity categories.
- **MVP Boundary:** Interest registration only. Explicitly state that registration does **not** guarantee clients or commercial introductions.
