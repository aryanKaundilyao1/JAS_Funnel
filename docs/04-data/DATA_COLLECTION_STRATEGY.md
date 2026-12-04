# Data Collection Strategy — JAS Funnel

## 1. Purpose

Define the six-layer data separation architecture (`JF-DATA-001`) ensuring anonymous calculator usage remains private while voluntary commercial requirements and authorized research contributions are stored durably.

Related: [PRIVACY_AND_CONSENT.md](PRIVACY_AND_CONSENT.md) | [DATABASE_SCHEMA.md](../02-architecture/DATABASE_SCHEMA.md)

## 2. Six Logical Data Layers

| Layer                                  | Data Type                                                                   | Storage Location                             | Identifiable?          | Mandatory?        |
| :------------------------------------- | :-------------------------------------------------------------------------- | :------------------------------------------- | :--------------------- | :---------------- |
| **Layer 1: Local Calculator Data**     | Exact revenue targets, deal values, funnel counts, assumptions              | Browser memory / optional `localStorage`     | No                     | Yes (local only)  |
| **Layer 2: Usage Analytics**           | Allowlisted UI events (`tool_viewed`, `calculator_completed`) + attribution | `tool_events` (PostgreSQL)                   | No (no fingerprinting) | Permitted minimal |
| **Layer 3: Research Contributions**    | Banded metrics (industry, company size band, deal value band, bottleneck)   | `research_contributions` (PostgreSQL)        | **Never** (unlinked)   | Optional          |
| **Layer 4: Identifiable Requirements** | Contact info, company, commercial need, optional diagnostic summary         | `business_contacts`, `business_requirements` | Yes                    | Voluntary         |
| **Layer 5: Network Interests**         | Contributor & service-provider interest registrations                       | `network_interests`                          | Yes                    | Voluntary         |
| **Layer 6: Verification & Outcomes**   | Verification reviews, qualification status, commercial outcomes             | `requirement_reviews`                        | Internal only          | Internal          |

## 3. Hard Separation Rules

- **No Silent Lead Generation:** Calculator usage never creates a `business_contacts` row.
- **No Unlinked-to-Linked Backdoors:** `research_contributions` has no foreign key to `business_contacts` or `business_requirements`.
- **No Exact Financials in Layers 2 or 3:** Exact dollar/INR figures never enter `tool_events` or `research_contributions`.

## 4. Phase 3A Implementation Status

- **Implemented & Unit-Verified:**
  - Pure browser helpers: `normalizeResearchContribution()` (`src/lib/research/normalization.ts`) and `generateSafeDiagnosticSummary()` (`src/lib/requirements/diagnostic-summary.ts`).
  - API routes & services: `POST /api/events` (`src/lib/analytics/service.ts`), `POST /api/research` (`src/lib/research/service.ts`), `POST /api/requirements` (`src/lib/requirements/service.ts`), and `POST /api/network/interests` (`src/lib/network/service.ts`).
- **Implemented & Unverified (Live PostgreSQL):** Live persistence to PostgreSQL tables (`tool_events`, `research_contributions`, `business_contacts`, `business_requirements`, `network_interests`, `consent_records`) pending `DATABASE_URL` provisioning.
- **Pending Phase 4 (Frontend):** UI wiring for analytics triggers, research contribution opt-in, and requirement/network forms.
