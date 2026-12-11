# Independent Mathematical & Browser Verification Report — JAS Funnel (`JAS-TOOL-001`)

- **Audited Repository:** `/Users/aryankaundilya/Downloads/JAS_Funnel-main`
- **Audited Git Commit:** `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`
- **Audit Date:** `2026-12-11`
- **Scripts Saved:**
  - Independent Reference & 10k-Seed Audit: [`docs/audit/calculator/scripts/independent-audit.mjs`](./scripts/independent-audit.mjs) -> [`independent-test-results.json`](./independent-test-results.json)
  - Isolated Live Browser Audit (`:3102` + Playwright Chromium): [`docs/audit/calculator/scripts/browser-audit.mjs`](./scripts/browser-audit.mjs) -> [`browser-test-results.json`](./browser-test-results.json)

---

## 1. Independent Reference Implementation Design (Non-Circular)

To eliminate circular verification bias, `independent-audit.mjs` **does not import any production calculation files** when computing expected values:
- Parses finite JS numbers into reduced exact **BigInt rational fractions** (`num / den`, `den > 0n`).
- Implements exact `ceilRational(num, den)`, `floorRational(num, den)`, and half-up `ratToFixedNumber(r, decimals)` with **zero floating-point epsilon heuristics**.
- Independently implements `refCalculateFunnelForMode`, `refCalculateRevenueSummary`, `refSimulateScenario`, `refCalculateEconomics`, and `refCalculateCapacity`.
- Compares those exact rational expectations against the bundled production modules (`src/lib/calculator/index.ts`, `src/lib/validation/calculator.ts`, `src/lib/client/report-export.ts` compiled via `esbuild` into `/tmp` solely as the system under test).

---

## 2. Numerical Acceptance Cases (Section 22 A–H + Extended Suites)

| Prompt Case (Sec. 22) | Script / Browser ID | Inputs (`Target / Expected / Deal / Rates%`) | Independent Expected (Gap Mode) | Production Engine Actual | Browser UI Actual (`:3102`) | Match |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Case A** (Standard B2B) | `Case A` | `$100k / $40k / $10k` (`10 / 80 / 25 / 20%`) | Gap `$60k`, `40%`, `6` deals, `30` opps, `120` att, `150` booked, `1,500` prospects, `$300k` pipe, `0.4%` overall | Exact match (`0` diff) | `$60,000`, `40%`, `1,500 / 150 / 120 / 30 / 6`, `$300,000` | **PASS** |
| **Case B** (Alt assumptions) | `Case E` | `$150k / $30k / $15k` (`20 / 80 / 50 / 25%`) | Gap `$120k`, `20%`, `8` deals, `32` opps, `64` att, `80` booked, `400` prospects, `$480k` pipe, `2%` overall | Exact match (`0` diff) | `400 / 80 / 64 / 32 / 8` (Total `500 / 100 / 80 / 40 / 10`) | **PASS** |
| **Case B (Alt 25/20)** | `Case B` | `$150k / $30k / $15k` (`25 / 80 / 50 / 20%`) | `400 / 100 / 80 / 40 / 8` (Total `500 / 125 / 100 / 50 / 10`) | Exact match (`0` diff) | `400 / 100 / 80 / 40 / 8` | **PASS** |
| **Case C** (Intermediate ceil) | `Case C` | `$87.5k / $20k / $12k` (`15 / 70 / 35 / 25%`) | Gap `$67.5k`, `6` deals, `24` opps, `69` att, `99` booked, `660` prospects, `$288k` pipe | Exact match (`0` diff) | `660 / 99 / 69 / 24 / 6` (Total `880 / 132 / 92 / 32 / 8`) | **PASS** |
| **Screenshot Case** | `Case D` | `$100k / $40k / $10k` (`12 / 80 / 25 / 20%`) | `1,250 / 150 / 120 / 30 / 6` (Total `2,084 / 250 / 200 / 50 / 10`) | Exact match (`0` diff) | `1,250 / 150 / 120 / 30 / 6`, Total `2,084` | **PASS** |
| **Case D** (Zero gap) | `EDGE-16` / `Sec22-Case-D` | `$100k / $100k / $10k` (`10 / 80 / 25 / 20%`) | Gap `$0`, `100%` attainment, `0 / 0 / 0 / 0 / 0` gap stages, `TARGET_ALREADY_MET` | Exact match (`0` diff) | `100%` attainment, `0` required stages | **PASS** |
| **Case E** (Surplus) | `EDGE-07` / `Sec22-Case-E` | `$100k / $130k / $10k` (`10 / 80 / 25 / 20%`) | Gap `$0`, Surplus `$30k`, `130%` attainment, `0` negative activity | Exact match (`0` diff) | `130%`, `$30,000` surplus, `0` gap activity | **PASS** |
| **Case F** (Impossible) | `EDGE-05` / `Sec22-Case-F` | `$100k / $40k / $10k`, `opportunityWinRate = 0%` | `status: "IMPOSSIBLE"`, finite counts masked | Exact match (`IMPOSSIBLE`) | `#impossible-warning` visible | **PASS** |
| **Case G** (Empty 1st visit) | `Sec22-Case-G` | All core inputs untouched (`0`) | Neutral zero-state, no personalized recommendations | Initial state confirmed | `#input-target-rev="0"`, `"Build your sales plan"` visible | **PASS** |
| **Case H** (Scenario Booking `10->15%`) | `Sec22-Case-H` | Case A + Custom `contactToBookingRate = 15%` | Booked `150` constant; Prospects `1,500 -> 1,000` (`-500`, `-33.33%`) | Exact match | Shows `1,500`, `1,000`, `-500`, `-33.3%` in UI | **PASS** |

---

## 3. Expanded Edge & Adversarial Suite (`28 / 29` Passed, `1` Defect)

- **Passing (`28 / 28` non-defect cases):** Zero deal value (`UNAVAILABLE`), missing deal value (`INVALID_INPUT`), zero target (`VALID` & `attainmentPercentage: null`), zero conversion rates (`IMPOSSIBLE`), `0.01%` tiny rates (`1e28` prospects exact match), `100%` rates, decimal percentages (`12.34 / 56.78 / 23.45 / 19.87%`), fractional money (`1234.56 / 234.56 / 123.45`), large money (`1e9`, `1e12`), negative/NaN/Infinity/string/extra-key rejections, and currency/period stage invariance across all 12 `(currency, period)` pairs.
- **Failing Adversarial Defect (`EDGE-14` -> `AUD-01`):**
  - **Input:** `targetRevenue = 1,000,000,000,000` (`1e12`), `currentExpectedRevenue = 0`, `averageDealValue = 999,999,999,999`, all rates `= 100%`.
  - **Expected (Exact BigInt Rational):** `ceil(1,000,000,000,000 / 999,999,999,999) = 2` deals (`$1,999,999,999,998` nominal pipeline).
  - **Actual (`ceilActivity`):** `1` deal (`$999,999,999,999` pipeline) — `absDiff = 1`, `relDiff = 50%`, because `value - floor(value) = 1e-12 <= Math.max(1e-9, ...)`.
- **Additional Numerical Findings Tested Independently (Agent 01):**
  - `percentageToDecimal(1e-11) === 0` (`AUD-02`): causes `calculateFunnelForMode` to throw `UNSAFE_NUMBER` instead of returning `IMPOSSIBLE`.
  - `Math.floor(100 * 0.29) === 28` (`AUD-05`): off-by-one forward-scenario under-count on exact percentage products (`29%`, `57%`, `58%`, `70%`).

---

## 4. Reproducible 10,000-Case Randomized & Invariant Verification

- **PRNG & Seed:** 32-bit LCG `(1664525 * state + 1013904223) >>> 0`, `SEED = 20261211`.
- **Cases Attempted:** `10,000` (yielding `20,000` mode evaluations across `total` and `gap`).
- **Valid Comparisons:** `10,000`
- **Matching Results:** `10,000` (`0` mismatches)
- **Invariant Violations:** `0` across all 7 invariants (non-negativity/integrality, stage ordering `P >= B >= A >= Q >= D`, `gap <= total`, determinism, monotonicity in `targetRevenue`, inverse monotonicity in `averageDealValue`, inverse monotonicity in conversion rate).
- **Max Discrepancies Observed:** `maxAbsoluteStageDiscrepancy = 0`, `maxRelativeStageDiscrepancy = 0`, `maxAttainmentAbsDiscrepancy = 0`, `maxPipelineAbsDiscrepancy = 0`. *(Tolerance: `0` integer diff, `1e-9` attainment, `0.01` currency.)*

---

## 5. Live Browser Audit Summary (`browser-audit.mjs` on `:3102`)

Executed against isolated `NODE_ENV=production PORT=3102 JAS_LOCAL_E2E_AUTH_HARNESS=true next start` backed by local PostgreSQL (`.env.local`, synthetic rows cleaned in `finally`):
- **Total Checks Executed:** **15 / 15 PASSED**, `error: null`.
- Verified live DOM updates across `AUTH-ONBOARD`, `Sec22-Case-G-EmptyInit`, `Case A`–`Case G`, `Sec22-Case-D-ZeroGap`, `Sec22-Case-E-Surplus`, `Sec22-Case-F-Impossible`, `Sec22-Case-H-Scenario`, `Case H`, rapid currency (`INR/GBP/EUR/USD`) and period (`monthly/annual/quarterly`) switches, scenario simulator reset, live `Copy report`, `Print` media region, calculator Reset, `Try an example` + user-edited `localStorage` restoration + Clear device data, with `0` `NaN`/`Infinity` strings and `0` uncaught `pageerror`s.

---

## 6. Reproducibility Commands

```bash
# 1. Exact rational reference + 29 edge cases + 10,000-case property suite:
node docs/audit/calculator/scripts/independent-audit.mjs

# 2. Live production-mode Chromium browser audit (requires local PostgreSQL in .env.local):
set -a && source .env.local && set +a && pnpm build && node docs/audit/calculator/scripts/browser-audit.mjs

# 3. Existing Vitest calculator unit suites (7 files / 54 tests):
./node_modules/.bin/vitest run \
  src/tests/unit/calculator-core.test.ts \
  src/tests/unit/calculator-dynamicity.test.ts \
  src/tests/unit/calculator-engine.test.ts \
  src/tests/unit/scenarios.test.ts \
  src/tests/unit/economics-and-capacity.test.ts \
  src/tests/unit/historical-and-comparison.test.ts \
  src/tests/unit/diagnostics-and-action-plan.test.ts
```
