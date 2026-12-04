# Analytics Specification — JAS Funnel

## 1. Purpose

Define privacy-aware usage events, strict payload allowlists, and commercial KPIs (`JF-DATA-002`).

Related: [DATA_COLLECTION_STRATEGY.md](DATA_COLLECTION_STRATEGY.md) | [API_CONTRACTS.md](../02-architecture/API_CONTRACTS.md)

## 2. Allowlisted Events

| Event Name                        | Trigger                               | Allowed Metadata Keys                                               |
| :-------------------------------- | :------------------------------------ | :------------------------------------------------------------------ |
| `tool_viewed`                     | Page load on `/funnel`                | `toolId`, `referrerDomain`, `utmSource`, `utmMedium`, `utmCampaign` |
| `calculator_started`              | First input edit in session           | `toolId`, `reportingPeriod`, `currency`                             |
| `calculator_completed`            | Valid funnel result rendered          | `toolId`, `mode` (`total` \| `gap`), `hasDiagnostics`               |
| `scenario_changed`                | Scenario slider adjusted              | `toolId`, `changedField`                                            |
| `report_exported`                 | Copy or Print/PDF clicked             | `toolId`, `exportType` (`copy` \| `print`)                          |
| `requirement_form_started`        | Focus on requirement form             | `toolId`, `entryPoint` (`calculator` \| `direct`)                   |
| `requirement_submitted`           | HTTP 201 from `/api/requirements`     | `toolId`, `category`, `diagnosticAttached` (`boolean`)              |
| `research_contribution_submitted` | HTTP 201 from `/api/research`         | `toolId`                                                            |
| `community_link_clicked`          | Click on `jasconnect.co.in/community` | `sourceRoute`                                                       |
| `contributor_interest_submitted`  | HTTP 201 (`CONTRIBUTOR`)              | `sourceRoute`                                                       |
| `provider_interest_submitted`     | HTTP 201 (`SERVICE_PROVIDER`)         | `sourceRoute`                                                       |

_Future internal/post-verification events:_ `requirement_verified`, `requirement_qualified`, `commercial_outcome_recorded`.

## 3. Strict Payload Prohibition

- **Never** include `email`, `fullName`, `companyName`, `targetRevenue`, `expectedRevenue`, `dealValue`, `prospects`, or `description` in `tool_events`.
- **Never** seed artificial production statistics.

## 4. Core KPIs

- **Primary Commercial KPIs:** Verified requirements, Qualified requirements, Discovery meetings, Actual commercial outcomes.
- **Funnel Engagement KPIs:** Relevant visitors, Calculator completion rate, Requirement submission rate (`requirement_submitted / tool_viewed`), Community & Contributor interest counts.

## 5. Phase 3A Implementation Status

- **Implemented & Unit-Verified:** `POST /api/events`, `analyticsEventSchema` (`src/lib/validation/analytics.ts`), `FORBIDDEN_ANALYTICS_KEYS`, and `src/lib/analytics/service.ts` + `src/lib/analytics/event-allowlist.ts`.
- **Implemented & Unverified (Live PostgreSQL):** `tool_events` persistence pending `DATABASE_URL` provisioning.
- **Pending Phase 4 (Frontend):** Client-side event emission hooks on `/funnel` and `/requirements`.
