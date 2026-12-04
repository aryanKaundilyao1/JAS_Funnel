# Task Backlog — JAS Funnel

## 1. Purpose

Actionable engineering backlog mapped directly to stable feature IDs (`JF-*`) and agent ownership.

Related: [PRD.md](../01-product/PRD.md) | [AGENT_RESPONSIBILITIES.md](AGENT_RESPONSIBILITIES.md)

## 2. Backlog Table

| Task ID | Feature ID | Description | Owner | Priority |
| :--- | :--- | :--- | :--- | :--- |
| `T-001` | `JF-DEP-001` | Initialize Next.js + TS + Tailwind + Zod + Vitest + `.env.example` | Agent 02 | P0 |
| `T-002` | `JF-CALC-001` | Implement pure TS reverse-funnel math (Total & Incremental Gap) | Agent 02 | P0 |
| `T-003` | `JF-CALC-002` | Implement edge-case handling (0 target, 0 deal value, 0/missing rates) | Agent 02 | P0 |
| `T-004` | `JF-CALC-004` | Implement deterministic diagnostics & action plan rules | Agent 02 | P0 |
| `T-005` | `JF-TEST-001` | Write unit tests for calculation engine & Section 16 reference case | Agent 03 | P0 |
| `T-006` | `JF-DATA-001` | Create PostgreSQL schema & migrations (8 entities) | Agent 02 | P0 |
| `T-007` | `JF-REQ-001` | Implement `POST /api/requirements` with transactional writes & `REQ-` ref | Agent 02 | P0 |
| `T-008` | `JF-SEC-001` | Implement Zod validation, rate limiter, honeypot, duplicate hash check | Agent 02 | P0 |
| `T-009` | `JF-NET-002` | Implement `POST /api/network/interests` & `GET /api/health` | Agent 02 | P0 |
| `T-010` | `JF-UI-001` | Implement brand tokens, Navbar, Footer, ToolRegistry, `/` homepage | Agent 01 | P0 |
| `T-011` | `JF-UI-002` | Implement Stitch-approved `/funnel` & `/sales-funnel-calculator` redirect | Agent 01 | P0 |
| `T-012` | `JF-CALC-003` | Wire live sliders, scenario comparison, charts, Copy & Print/PDF (`JF-CALC-005`) | Agent 01 | P0 |
| `T-013` | `JF-CALC-006` | Wire optional `localStorage` persistence & Reset | Agent 01 | P0 |
| `T-014` | `JF-REQ-002` | Build `<RequirementIntakeForm />` with diagnostic preview & `/requirements` | Agent 01 | P0 |
| `T-015` | `JF-REQ-003` | Build `/thank-you` genuine confirmation & `/network` (`JF-NET-001`) | Agent 01 | P0 |
| `T-016` | `JF-UI-002` | Build `/about`, `/privacy`, `/terms` & SEO metadata | Agent 01 | P0 |
| `T-017` | `JF-DATA-002` | Implement `POST /api/events`, `POST /api/research` (`JF-DATA-003`), `GET /api/tools` | Agent 02 | P1 |
| `T-018` | `JF-TEST-002` | Run API, privacy-leakage, a11y, responsive & production build verification | Agent 03 | P0 |
