# Product Requirements Document (PRD) — JAS Funnel

## 1. Purpose

Define the product requirements, stable feature identifiers, non-functional requirements, and acceptance boundaries for **JAS Funnel** (`JAS-TOOL-001`) and the foundational **JAS Tools** platform.

Related: [FEATURE_SPECIFICATION.md](FEATURE_SPECIFICATION.md) | [MVP_SCOPE.md](MVP_SCOPE.md) | [TASK_BACKLOG.md](../05-engineering/TASK_BACKLOG.md)

## 2. Core Problem Statement

B2B teams frequently set revenue targets without quantifying the exact top-of-funnel activity, meeting volume, and pipeline value required to hit them—or where their current conversion funnel is breaking down. Existing calculators either oversimplify the math, gate results behind mandatory lead forms, or fail to connect planning with actionable commercial execution.

## 3. Product Goals & Priority Hierarchy

1. **Highest Priority — Universal Requirement Generation (`JF-REQ-001`):** A reusable, trustworthy intake mechanism capturing genuine first-party commercial needs across 12 categories, with explicit consent and durable storage.
2. **Core Utility — Accurate Sales Funnel Calculator (`JF-CALC-001`):** Pure browser-side math converting revenue targets and conversion rates into required prospects, meetings, opportunities, deals, and nominal pipeline value.
3. **Ecosystem Growth (`JF-NET-001`):** Seamless links to `https://www.jasconnect.co.in/community` and lightweight interest registration for contributors and service providers.
4. **Privacy-First Architecture (`JF-DATA-001`, `JF-SEC-001`):** Zero mandatory registration, zero automatic lead capture from calculator inputs, and strict separation of local, analytics, research, and identifiable data layers.

## 4. Stable Feature Registry

| Feature ID    | Area         | Summary                                                                                                           | Priority                 | Status                              |
| :------------ | :----------- | :---------------------------------------------------------------------------------------------------------------- | :----------------------- | :---------------------------------- |
| `JF-CALC-001` | Calculator   | Core reverse-funnel math (Total Target & Incremental Gap modes)                                                   | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-CALC-002` | Calculator   | Edge-case handling (zero target, zero deal value, zero/missing rates)                                             | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-CALC-003` | Calculator   | Interactive conversion sliders & scenario comparison                                                              | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-CALC-004` | Calculator   | Deterministic rule-based diagnostics & action plan                                                                | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-CALC-005` | Calculator   | Report export (Copy, Print, Browser Save as PDF)                                                                  | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-CALC-006` | Calculator   | Optional browser-only (`localStorage`) persistence & reset                                                        | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-CALC-007` | Calculator   | Extended 9-stage funnel & acquisition cost / margin modeling                                                      | P2 (Post-MVP)            | `DEFERRED`                          |
| `JF-REQ-001`  | Requirements | Reusable universal business requirement intake form & API                                                         | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-REQ-002`  | Requirements | Optional, previewed calculator diagnostic attachment with separate consent                                        | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-REQ-003`  | Requirements | Unique submission reference & genuine `/thank-you` confirmation                                                   | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-NET-001`  | Network      | JAS Community links (`jasconnect.co.in/community`)                                                                | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-NET-002`  | Network      | Contributor network & Service-provider interest forms                                                             | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-DATA-001` | Data/Privacy | 6-layer data separation & non-preselected consent records                                                         | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-DATA-002` | Data/Privacy | Privacy-aware analytics (no PII, no private calculator inputs)                                                    | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-DATA-003` | Data/Privacy | Optional categorized research contribution (banded metrics)                                                       | P1 (MVP if time permits) | `PROPOSED — PENDING OWNER APPROVAL` |
| `JF-UI-001`   | Interface    | Shared navbar, footer, tool registry, and homepage directory (`/`)                                                | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-UI-002`   | Interface    | Owner-approved Stitch UI for `/funnel`, `/requirements`, `/network`, `/about`, `/privacy`, `/terms`, `/thank-you` | P0 (MVP)                 | `PROPOSED — PENDING OWNER APPROVAL` |
| `JF-SEC-001`  | Security     | Server-side Zod validation, rate limiting, duplicate protection, honeypot                                         | P0 (MVP)                 | `CONFIRMED`                         |
| `JF-INT-001`  | Integration  | Subdomain `tools.jasconnect.co.in` & future JAS verification adapter                                              | P1 / P2                  | `PROPOSED — PENDING OWNER APPROVAL` |
| `JF-DEP-001`  | Deployment   | GCP hosting, PostgreSQL migrations, HTTPS, health checks, rollback                                                | P0 (Launch)              | `PROPOSED — PENDING OWNER APPROVAL` |

## 5. Non-Functional Requirements

- **Accessibility:** WCAG 2.1 AA contrast, keyboard-navigable sliders/forms, semantic landmarks.
- **Performance:** Instantaneous client-side recalculation (<16ms); no backend round-trip required for calculator math.
- **Reliability:** Transactional database writes for requirements and consents; explicit error states if persistence fails.
- **Discoverability:** Clean semantic HTML, OpenGraph/meta tags, and canonical URL handling.
