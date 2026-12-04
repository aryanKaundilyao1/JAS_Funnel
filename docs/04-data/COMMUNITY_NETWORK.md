# Community & Network Specification — JAS Funnel

## 1. Purpose

Define how **JAS Funnel** connects visitors to the existing **JAS Community** and captures initial interest for the **Contributor Network** and **Business & Service-Provider Network** (`JF-NET-001`, `JF-NET-002`).

Related: [PAGE_STRUCTURE.md](../03-design/PAGE_STRUCTURE.md) | [API_CONTRACTS.md](../02-architecture/API_CONTRACTS.md)

> **Phase 3A Status:**
>
> - **Implemented & Unit-Verified:** `POST /api/network/interests`, `networkInterestSchema` (`src/lib/validation/network.ts`), `src/lib/network/service.ts`, and `src/lib/network/repository.ts` supporting `COMMUNITY`, `CONTRIBUTOR`, and `SERVICE_PROVIDER` registrations (`NET-{YYYY}-{6-HEX}` reference codes, duplicate hash cooldown, honeypot, rate limiting).
> - **Implemented & Unverified (Live PostgreSQL):** Live DB persistence pending `DATABASE_URL` provisioning.
> - **Pending Phase 4 (Frontend):** Public network registration UI forms.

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
