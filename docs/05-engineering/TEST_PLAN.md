# Test Plan & Acceptance Criteria — JAS Funnel

## 1. Purpose

Define automated and manual acceptance criteria (`JF-TEST-*`).

> **Phase 5 Test Status:**
>
> - **Implemented & Unit-Verified:** **26 unit test files / 203 unit tests passing** via `pnpm test` (`vitest run`). Covers `JF-TEST-001`, `JF-TEST-002`, `JF-TEST-003`, `JF-TEST-005` (pure-client import-graph isolation across `src/lib/calculator/`, `src/lib/client/`, `src/lib/visualization/`, and `src/hooks/`, plus analytics/research privacy rejections), mocked-DB API route & service tests for all 6 endpoints, Phase 3B client integration (`client-integration.test.ts`), Phase 3C visualization tests (`visualization-{compatibility,data,export,preferences,qa}.test.ts`), Phase 4 internal management & DB script tests (`db-scripts-and-schema.test.ts`, `internal-analytics-and-exports.test.ts`, `qualification-and-routing.test.ts`, `requirement-review.test.ts`, `retention-and-jas-adapter.test.ts`), and Phase 5 hardening/SEO/monitoring tests (`security-hardening.test.ts`, `seo-and-monitoring.test.ts`).
> - **Database-Verified (`UNVERIFIED` — `DATABASE_URL` unset):** **4 integration test files / 9 tests skipped** when `DATABASE_URL` is unset (`src/tests/integration/{requirements,network,research,analytics}-db.test.ts`), plus `pnpm db:check` (exits `0` skipping when unset) and `pnpm db:check:strict` (exits `1` when `DATABASE_URL` is unset).
>   - **Local macOS Homebrew setup:** `brew install postgresql@17`, `brew services start postgresql@17`, `createdb jas_funnel_dev`, set `DATABASE_URL="postgresql://localhost:5432/jas_funnel_dev"` in `.env.local`, then run `pnpm db:check:strict && pnpm db:migrate && pnpm test`.
> - **Blocked / Deferred (`PENDING_STITCH_UI`):** Public UI pages (currently **NOT IMPLEMENTED — AWAITING STITCH**), `/api/admin/*` HTTP routes (awaiting verified staff auth), browser E2E, keyboard/a11y, responsive layout (`375px`/`1280px+`), and print/PDF checks. See [FINAL_QA_REPORT.md](FINAL_QA_REPORT.md).

Related: [CALCULATION_ENGINE.md](../02-architecture/CALCULATION_ENGINE.md) | [SECURITY_REQUIREMENTS.md](SECURITY_REQUIREMENTS.md)

## 2. Automated Test Suite (`JF-TEST-001` – `JF-TEST-005`)

| Test ID       | Scope                  | Acceptance Criteria                                                                                                                                                                                                                        | Type             |
| :------------ | :--------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------- |
| `JF-TEST-001` | Reference Calculation  | `$100k` target / `$40k` expected / `$10k` deal / `10%, 80%, 25%, 20%` rates → Total: `10 / 50 / 200 / 250 / 2,500` (`$500k` pipeline); Gap: `$60k` gap, `6 / 30 / 120 / 150 / 1,500` (`$300k` pipeline).                                   | Unit             |
| `JF-TEST-002` | Edge Cases             | Zero target → `0` activity, `N/A` attainment; Zero deal value or `0%` rate → `UNAVAILABLE`/`IMPOSSIBLE` state (no `Infinity`/`NaN`); Negative/extreme inputs rejected.                                                                     | Unit             |
| `JF-TEST-003` | Scenario & Diagnostics | Slider changes update scenario deltas without mutating baseline; diagnostics trigger deterministically without fabricated benchmarks.                                                                                                      | Unit             |
| `JF-TEST-004` | API & DB Persistence   | `POST /api/requirements` validates via Zod, writes contact + requirement (`PENDING_VERIFICATION`) + `consent_records` atomically, returns `201` + `REQ-...`; `409` on duplicate; `429` on rate limit; `500` on DB error (no fake success). | Integration      |
| `JF-TEST-005` | Privacy & Security     | Calculator triggers **zero** network calls with private inputs; `POST /api/events` & `POST /api/research` reject PII; no public read endpoints expose `business_requirements`.                                                             | Security/Privacy |

## 3. Manual & Build Verification Gates

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass cleanly.
- Keyboard-only navigation across sliders, tabs, and forms; WCAG AA contrast verified (pending UI).
- Responsive layout verified on mobile (`375px`) and desktop (`1280px+`) (pending UI).
- Print / Browser Save as PDF renders clean report with assumptions and disclaimer (pending UI).
- Post-deploy HTTPS check on `GET /api/health` and live requirement submission test (pending deployment).
