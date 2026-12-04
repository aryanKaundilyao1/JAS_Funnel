# Implementation Plan — JAS Funnel

## 1. Purpose

Define the 8-phase engineering roadmap, parallelizable tracks, and 60-minute core sprint boundaries for **JAS Funnel** (`JAS-TOOL-001`).

Related: [TASK_BACKLOG.md](TASK_BACKLOG.md) | [AGENT_RESPONSIBILITIES.md](AGENT_RESPONSIBILITIES.md) | [MVP_SCOPE.md](../01-product/MVP_SCOPE.md)

## 2. Eight-Phase Roadmap

| Phase        | Focus                                                                                                                                                                                            | Parallelizable?                            | Status                                           |
| :----------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------- | :----------------------------------------------- |
| **Phase 1**  | Documentation & technical foundation (Next.js 15.5.29, TS 5.9.3, Zod 3.25.76, Drizzle 0.44.7 + `pg` 8.23.1, Vitest 3.2.7, `0001_initial_schema.sql`, `GET /api/health`, foundational unit tests) | Sequential                                 | `FOUNDATION COMPLETE — DB UNVERIFIED`            |
| **Phase 2**  | Pure TS calculation engine, diagnostics, scenarios & unit tests (`src/lib/calculator/`, `src/lib/requirements/`, `src/lib/research/`)                                                            | Parallelizable                             | `COMPLETED (UNIT-VERIFIED)`                      |
| **Phase 3A** | Backend APIs (`/api/requirements`, `/api/network/interests`, `/api/research`, `/api/events`, `/api/tools`), DDL 0002 & mocked-DB tests                                                           | Parallelizable                             | `COMPLETED (UNIT-VERIFIED / LIVE DB UNVERIFIED)` |
| **Phase 3B** | Design-independent browser clients (`src/lib/client/`), React hooks (`src/hooks/`), `COMPONENT_INVENTORY.md` & client integration tests                                                          | Parallelizable (pre-Stitch prep)           | `COMPLETED (UNIT-VERIFIED / UI NOT IMPLEMENTED)` |
| **Phase 4**  | Owner-approved Google Stitch UI (`STITCH-01` – `STITCH-06`), brand token extraction & public page wiring (`/`, `/funnel`, `/requirements`, `/network`, `/thank-you`)                             | Engine & hooks ready; UI blocked on Stitch | `PENDING OWNER STITCH`                           |
| **Phase 5**  | Supporting pages (`/about`, `/privacy`, `/terms`), SEO, a11y, live PostgreSQL migration/integration verification                                                                                 | Parallelizable                             | `PENDING`                                        |
| **Phase 6**  | Security/privacy review, production build & GCP deployment prep                                                                                                                                  | Sequential gate                            | `PENDING`                                        |
| **Phase 7**  | Subdomain (`tools.jasconnect.co.in`) DNS & approved JAS Connect links                                                                                                                            | Post-approval                              | `PENDING`                                        |
| **Phase 8**  | Distribution, real KPI measurement & iteration                                                                                                                                                   | Post-launch                                | `PENDING`                                        |

## 3. Core 60-Minute Sprint vs. Extended Scope

- **60-Minute Core Sprint (assumes Stitch designs & DB URL are ready):**
  1. Scaffold Next.js + TS + Tailwind + Zod + Vitest + DB schema/migrations.
  2. Implement & test pure TS calculation engine (including Section 16 reference test).
  3. Implement `POST /api/requirements`, `POST /api/network/interests`, `GET /api/health`.
  4. Build Stitch-aligned `/`, `/funnel`, `/requirements`, `/network`, `/thank-you`, `/about`, `/privacy`, `/terms`.
- **Never Compromise for Speed:** Server-side Zod validation, transactional DB persistence, genuine `/thank-you` confirmation, consent recording, and privacy boundaries.
- **Extended / Post-Sprint:** `POST /api/research`, `POST /api/events`, advanced animations, 9-stage funnel, admin dashboards.
