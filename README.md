# JAS Funnel — Sales Funnel & Revenue Gap Calculator

> **Know your gap. Plan your growth.**  
> Tool ID: `JAS-TOOL-001` | Ecosystem: **JAS Tools** by [JAS Connect](https://www.jasconnect.co.in)  
> Proposed Domain: `tools.jasconnect.co.in` | Proposed Canonical Route: `/funnel` (legacy slug: `/sales-funnel-calculator`)

---

## 1. Overview

**JAS Funnel** is the first free public business utility in the **JAS Tools** ecosystem by JAS Connect. It helps founders, sales leaders, agencies, and B2B teams reverse-engineer revenue targets into concrete pipeline requirements—prospects, booked meetings, attended meetings, qualified opportunities, and closed deals—while diagnosing bottlenecks and enabling voluntary first-party business requirement intake.

All core calculator functionality is free, browser-side, and accessible without registration.

## 2. Current Project Status

- **Current Phase:** Phase 1 — Documentation & Technical Foundation (`FOUNDATION INITIALIZED`)
- **Initialized Foundation:** Next.js 15.5.29 (App Router), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5, Zod 3.25.76, Drizzle ORM 0.44.7 + `pg` 8.23.1, Vitest 3.2.7 (`pnpm` 12.23.0, Node `v24.13.1`), `src/` contracts/registry/security/validation, `database/migrations/0001_initial_schema.sql`, `GET /api/health`, and foundational unit tests.
- **Pending / Unverified:** Live PostgreSQL connectivity (`UNVERIFIED` — no live database attached), owner-approved Google Stitch UI designs (`STITCH-01` – `STITCH-06`), calculation engine, and commercial intake routes.
- See [DEVELOPMENT_STATUS.md](docs/07-governance/DEVELOPMENT_STATUS.md) and [OWNER_DECISIONS.md](docs/07-governance/OWNER_DECISIONS.md) for current decision states and blockers.

## 3. Documentation Index

### Root

- [AGENTS.md](AGENTS.md) — AI & engineering agent operating rules, ownership boundaries, and governance.
- [CONTRIBUTING.md](CONTRIBUTING.md) — Branching, commit, code quality, and review workflow.

### 01 — Product

- [PRODUCT_CONTEXT.md](docs/01-product/PRODUCT_CONTEXT.md) — Company context, JAS Tools vision, and strategic goals.
- [PRD.md](docs/01-product/PRD.md) — Product Requirements Document and stable feature IDs.
- [FEATURE_SPECIFICATION.md](docs/01-product/FEATURE_SPECIFICATION.md) — Detailed functional behavior for every feature ID.
- [MVP_SCOPE.md](docs/01-product/MVP_SCOPE.md) — Day-one MVP vs. extended/deferred scope.
- [USER_JOURNEYS.md](docs/01-product/USER_JOURNEYS.md) — End-to-end user flows and Mermaid journey diagrams.

### 02 — Architecture

- [SYSTEM_ARCHITECTURE.md](docs/02-architecture/SYSTEM_ARCHITECTURE.md) — High-level architecture and deployment topology.
- [TECH_STACK.md](docs/02-architecture/TECH_STACK.md) — Proposed technology stack and verification status.
- [PROJECT_STRUCTURE.md](docs/02-architecture/PROJECT_STRUCTURE.md) — Proposed Next.js App Router directory layout.
- [CALCULATION_ENGINE.md](docs/02-architecture/CALCULATION_ENGINE.md) — Pure TypeScript formulas, edge cases, and reference test case.
- [DATABASE_SCHEMA.md](docs/02-architecture/DATABASE_SCHEMA.md) — Logical PostgreSQL schema, ERD, and transaction boundaries.
- [API_CONTRACTS.md](docs/02-architecture/API_CONTRACTS.md) — REST endpoints, Zod schemas, rate limits, and sample payloads.

### 03 — Design

- [DESIGN_SYSTEM.md](docs/03-design/DESIGN_SYSTEM.md) — Brand tokens (pending verification), typography, and UI rules.
- [PAGE_STRUCTURE.md](docs/03-design/PAGE_STRUCTURE.md) — Route-by-route layout and content hierarchy.
- [COMPONENT_SPECIFICATION.md](docs/03-design/COMPONENT_SPECIFICATION.md) — Reusable component props, states, and feature mappings.
- [INTERACTION_SPECIFICATION.md](docs/03-design/INTERACTION_SPECIFICATION.md) — Live recalculation, sliders, scenarios, and export behavior.
- [STITCH_PROMPTS.md](docs/03-design/STITCH_PROMPTS.md) — Copyable Google Stitch prompts (`STITCH-01` through `STITCH-06`).

### 04 — Data, Privacy & Integration

- [DATA_COLLECTION_STRATEGY.md](docs/04-data/DATA_COLLECTION_STRATEGY.md) — 6-layer data separation model.
- [REQUIREMENT_GENERATION.md](docs/04-data/REQUIREMENT_GENERATION.md) — Universal requirement intake, statuses, and lifecycle.
- [COMMUNITY_NETWORK.md](docs/04-data/COMMUNITY_NETWORK.md) — JAS Community, Contributor Network, and Service-Provider interest.
- [JAS_INTEGRATION.md](docs/04-data/JAS_INTEGRATION.md) — Integration boundary with `jasconnect.co.in`.
- [PRIVACY_AND_CONSENT.md](docs/04-data/PRIVACY_AND_CONSENT.md) — Consent architecture, retention, and privacy boundaries.
- [ANALYTICS_SPECIFICATION.md](docs/04-data/ANALYTICS_SPECIFICATION.md) — Privacy-safe event allowlists and KPIs.

### 05 — Engineering & Quality

- [IMPLEMENTATION_PLAN.md](docs/05-engineering/IMPLEMENTATION_PLAN.md) — 8-phase roadmap including the 60-minute core sprint.
- [TASK_BACKLOG.md](docs/05-engineering/TASK_BACKLOG.md) — Traceable task list mapped to feature IDs.
- [AGENT_RESPONSIBILITIES.md](docs/05-engineering/AGENT_RESPONSIBILITIES.md) — Multi-agent ownership boundaries (`Agent 01`, `02`, `03`).
- [TEST_PLAN.md](docs/05-engineering/TEST_PLAN.md) — Acceptance criteria, reference cases, and security/privacy tests.
- [SECURITY_REQUIREMENTS.md](docs/05-engineering/SECURITY_REQUIREMENTS.md) — Input validation, abuse controls, and data protection.

### 06 — Launch & Operations

- [DEPLOYMENT_PLAN.md](docs/06-launch/DEPLOYMENT_PLAN.md) — Proposed GCP deployment, migrations, DNS, and rollback.
- [SEO_STRATEGY.md](docs/06-launch/SEO_STRATEGY.md) — Technical SEO, metadata, and canonical route handling.
- [DISTRIBUTION_STRATEGY.md](docs/06-launch/DISTRIBUTION_STRATEGY.md) — Organic, community, and partner distribution channels.
- [LAUNCH_CHECKLIST.md](docs/06-launch/LAUNCH_CHECKLIST.md) — Pre-launch verification and owner sign-off gates.

### 07 — Governance

- [OWNER_DECISIONS.md](docs/07-governance/OWNER_DECISIONS.md) — Formal decision log (`CONFIRMED`, `PROPOSED`, `UNVERIFIED`, `DEFERRED`).
- [OPEN_QUESTIONS.md](docs/07-governance/OPEN_QUESTIONS.md) — Outstanding questions requiring owner input.
- [DEVELOPMENT_STATUS.md](docs/07-governance/DEVELOPMENT_STATUS.md) — Live phase tracking and milestone status.
