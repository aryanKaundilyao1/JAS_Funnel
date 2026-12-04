# Task Backlog — JAS Funnel

## 1. Purpose

Actionable engineering backlog mapped directly to stable feature IDs (`JF-*`) and agent ownership.

Related: [PRD.md](../01-product/PRD.md) | [AGENT_RESPONSIBILITIES.md](AGENT_RESPONSIBILITIES.md)

## 2. Backlog Table

| Task ID | Feature ID    | Description                                                                                                                    | Owner    | Priority | Status                                                    |
| :------ | :------------ | :----------------------------------------------------------------------------------------------------------------------------- | :------- | :------- | :-------------------------------------------------------- |
| `T-001` | `JF-DEP-001`  | Initialize Next.js 15.5.29 + React 19.3.1 + TS 5.9.3 + Tailwind 4.3.5 + Zod 3.25.76 + Vitest 3.2.7 + `.env.example`            | Agent 02 | P0       | `DONE (FOUNDATION)`                                       |
| `T-002` | `JF-CALC-001` | Implement pure TS reverse-funnel math (Total & Incremental Gap)                                                                | Agent 02 | P0       | `DONE (PHASE 2)`                                          |
| `T-003` | `JF-CALC-002` | Implement edge-case handling (0 target, 0 deal value, 0/missing rates)                                                         | Agent 02 | P0       | `DONE (PHASE 2)`                                          |
| `T-004` | `JF-CALC-004` | Implement deterministic diagnostics & action plan rules                                                                        | Agent 02 | P0       | `DONE (PHASE 2)`                                          |
| `T-005` | `JF-TEST-001` | Write foundational unit tests (`src/tests/unit/`) & calculation engine tests                                                   | Agent 03 | P0       | `DONE (UNIT-VERIFIED — PHASE 3A)`                         |
| `T-006` | `JF-DATA-001` | Create PostgreSQL schema & migrations (`0001_initial_schema.sql`, `0002_phase3a_idempotency_and_indexes.sql`)                  | Agent 02 | P0       | `IMPLEMENTED & UNVERIFIED (LIVE DB)`                      |
| `T-007` | `JF-REQ-001`  | Implement `POST /api/requirements` with transactional writes, idempotency & `REQ-` ref                                         | Agent 02 | P0       | `DONE (UNIT-VERIFIED / LIVE DB UNVERIFIED)`               |
| `T-008` | `JF-SEC-001`  | Implement Zod validation (`src/lib/validation/`), security helpers (`src/lib/security/`), rate limiter, duplicate hash check   | Agent 02 | P0       | `DONE (UNIT-VERIFIED)`                                    |
| `T-009` | `JF-NET-002`  | Implement `POST /api/network/interests` & `GET /api/health`                                                                    | Agent 02 | P0       | `DONE (UNIT-VERIFIED / LIVE DB UNVERIFIED)`               |
| `T-010` | `JF-UI-001`   | Implement brand tokens, Navbar, Footer, ToolRegistry (`src/config/tools.ts`), `/` homepage                                     | Agent 01 | P0       | `REGISTRY DONE / STITCH UI NOT IMPLEMENTED`               |
| `T-011` | `JF-UI-002`   | Implement Stitch-approved `/funnel` & `/sales-funnel-calculator` redirect                                                      | Agent 01 | P0       | `NOT IMPLEMENTED (PENDING OWNER STITCH)`                  |
| `T-012` | `JF-CALC-003` | Wire live sliders, scenario comparison, charts, Copy & Print/PDF (`JF-CALC-005`)                                               | Agent 01 | P0       | `HOOKS/VIZ DATA/EXPORT DONE (PHASE 3B–3C) / UI PENDING`   |
| `T-013` | `JF-CALC-006` | Wire optional `localStorage` persistence & Reset                                                                               | Agent 01 | P0       | `HOOK DONE (PHASE 3B) / UI PENDING`                       |
| `T-014` | `JF-REQ-002`  | Build `<RequirementIntakeForm />` with diagnostic preview & `/requirements`                                                    | Agent 01 | P0       | `HOOKS/CLIENT DONE (PHASE 3B) / UI PENDING`               |
| `T-015` | `JF-REQ-003`  | Build `/thank-you` genuine confirmation & `/network` (`JF-NET-001`)                                                            | Agent 01 | P0       | `HOOKS/A11Y DONE (PHASE 3B) / UI PENDING`                 |
| `T-016` | `JF-UI-002`   | Build `/about`, `/privacy`, `/terms` & SEO metadata                                                                            | Agent 01 | P0       | `NOT IMPLEMENTED (PENDING OWNER STITCH)`                  |
| `T-017` | `JF-DATA-002` | Implement `POST /api/events`, `POST /api/research` (`JF-DATA-003`), `GET /api/tools`                                           | Agent 02 | P1       | `DONE (UNIT-VERIFIED / LIVE DB UNVERIFIED)`               |
| `T-018` | `JF-TEST-002` | Run API, privacy-leakage, security, SEO/monitoring & standalone build verification (E2E & live DB pending)                     | Agent 03 | P0       | `UNIT-VERIFIED (26 FILES / 203 TESTS) / DB & E2E PENDING` |
| `T-019` | `JF-INT-002`  | Implement Phase 4 internal management, qualification/routing, consent withdrawal/retention, exports & JAS v1 transfer contract | Agent 02 | P1       | `DONE (UNIT-VERIFIED / LIVE DB & STAFF AUTH UNVERIFIED)`  |
| `T-020` | `JF-DOC-001`  | Author `INTERNAL_MANAGEMENT_SPECIFICATION.md` & sync Phase 4 docs with DB/auth status & macOS Homebrew setup                   | Agent 03 | P1       | `DONE (PHASE 4)`                                          |
| `T-021` | `JF-DEP-001`  | Phase 5 production hardening (`Dockerfile`, `output: "standalone"`, CSP/HSTS, Turnstile/origin, SEO, structured logging)       | Agent 02 | P0       | `DONE (UNIT-VERIFIED / GCP & LIVE DB PENDING)`            |
| `T-022` | `JF-DOC-002`  | Author Phase 5 release readiness matrix, security review, QA report, deployment/rollback runbooks & sync 7 existing docs       | Agent 03 | P0       | `DONE (PHASE 5)`                                          |
