# JAS Funnel (`JAS-TOOL-001`) — Self-Contained External Audit & Review Packet

> **Purpose:** This document is a completely self-contained technical, mathematical, methodological, and commercial review packet prepared for independent third-party review (including ChatGPT) **without requiring access to the local repository**. All relevant formulas, rounding logic, decision rules, numerical test results, discrepancies, external citations, and verbatim calculation source files are included directly below.

---

## 1. Snapshot & Scope

- **Product:** JAS Funnel (`JAS-TOOL-001`) — Sales Funnel & Revenue Gap Calculator (Parent ecosystem: JAS Tools by JAS Connect, `https://www.jasconnect.co.in`).
- **Audited Repository:** `JAS_Funnel-main` (Next.js 15 App Router, pure TypeScript calculation engine, Zod validation, Drizzle + PostgreSQL commercial persistence).
- **Audited Git Commit:** `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`
- **Calculation Version:** `1.0.0`
- **Audit Date:** `2026-12-11`
- **Core Purpose:** Helps founders, sales managers, and BD teams compute backward-planned sales funnel activity (`Won Deals -> Qualified Opportunities -> Attended Meetings -> Booked Meetings -> Prospects Contacted`), nominal qualified pipeline, hypothetical scenarios, unit economics, rep capacity, sales-cycle horizon feasibility, diagnostics, and prioritized action plans in browser memory without auto-capturing financial inputs.

---

## 2. Architecture & Calculation Methodology

### 2.1 End-to-End Pipeline
`User Inputs (React / LocalStorage opt-in) -> Zod Validation (calculatorInputSchema) -> Normalization (conversions.ts) -> analyzeFunnel (engine.ts) -> { Revenue Summary, Both Funnel Modes (total & gap), Historical Analytics, Current-vs-Required Comparison, Economics, Capacity, Sales Cycle, Diagnostics, Action Plan } -> Readiness State Machine (initial | partial | complete) -> Charts / Reports / Optional Banded SafeDiagnosticSummary`

### 2.2 Methodology Classification
JAS Funnel combines:
1. **Standard Arithmetic Identities (15 formulas):** `revenueGap = max(0, T - E)`, `revenueSurplus = max(0, E - T)`, `attainmentPercentage = (E / T) * 100`, stage gaps, scenario subtraction deltas, SVG/donut proportions.
2. **Established Sales-Planning Calculations (18 formulas):** 5-stage backward reverse-funnel chain (aligned conceptually with SiriusDecisions/Forrester Demand Waterfall and Winning by Design volume-conversion algebra, covering left-of-bowtie new-logo acquisition only) and 9 pairwise historical ratios.
3. **Established Financial / Unit-Economics Calculations (9 formulas):** `cac`, `costPerBookedMeeting`, `costPerAttendedMeeting`, `costPerQualifiedOpportunity`, `grossProfitPerDeal`, `estimatedRequiredAcquisitionSpend`, `additionalAcquisitionBudget`, `nominalPipelineCoverage`, `breakEvenAcquisitionCost`.
4. **Deterministic Planning Heuristics (19 formulas):** Sequential 5-stage `ceilActivity` rounding, forward `Math.floor` capacity modeling, equal-step sensitivity grid sweeps, capacity per-rep ratios, horizon boundary check (`salesCycleDays > 30|90|365`), and visual scaling helpers.
5. **JAS-Specific Business Rules (6 formulas/rules):** Severity cutoffs (`<50%` attainment, `>=15pp / >=30%` relative conversion gap, `>=1.5x` rep capacity, `wonDeals >= 20 && dealShare < 5%`), static `CATEGORY_IMPACT_RANK` action sorting, and UI scenario presets (`+15pp` qual, `1.5x` booking, `+25%` ACV).
6. **Statistical Estimates (`0` formulas):** Zero stochastic, Bayesian, regression, or empirical interval calculations exist.

### 2.3 Key Modeling Assumptions
- **Conditional Stage Independence (Markovian):** $P(\text{Win} \mid \text{Contact}) = r_{cb} \cdot r_{att} \cdot r_{qual} \cdot r_{win}$.
- **Scale Invariance & Channel Homogeneity:** Blended rates stay constant regardless of outreach volume or inbound/outbound channel mix.
- **1:1 Stage Cardinality:** One attended meeting produces at most one qualified opportunity; multi-meeting deal committees, proposal stages, and buying-group vs. outreach-touch distinctions are collapsed into single scalar rates.
- **Closed-Won Scalar ACV Equivalence:** `averageDealValue` is assumed constant across deals and identical under all `revenueMeasurement` labels.
- **Deterministic Point Evaluation:** Outputs are exact arithmetic consequences of assumed point values, not confidence intervals.

---

## 3. Input & Output Inventory Summary

- **59 Total Inputs Inventoried:**
  - **24 UI-Exposed Calculator Inputs:** `currency` (`USD|INR|GBP|EUR`), `planningPeriod` (`monthly|quarterly|annual`), `revenueMeasurement` (`closed_won|booked_arr|recognized_revenue|gross_pipeline`), `mode` (`gap|total`), `targetRevenue` (`0..1e12`), `currentExpectedRevenue` (`0..1e12`), `averageDealValue` (`0..1e12`), `salesCycleDays` (`0..3650`), `contactToBookingRate`, `meetingAttendanceRate`, `qualificationRate`, `opportunityWinRate` (`0..100`), `currentComparisonConfirmed`, 5 `currentActivity` counts (`0..1e9`), `acquisitionSpend` (`0..1e12`), `grossMarginRate` (`0..100`), `salesTeamSize` (`1..100000` in UI, `0..100000` in schema), `repCapacityPerPeriod` (`0..1e9`), `industry`, `companySize`.
  - **14 Schema-Only Engine Inputs (NOT Exposed in UI):** `extendedActivity.{repliesReceived, positiveReplies, proposalsSent, revenueGenerated}`, `economics.{costPerBookedMeeting, costPerQualifiedOpportunity, expectedCac, customerValueHorizonMonths}`, `businessContext.{country, targetMarkets, businessModel, customerAcquisitionModel, historicalCohortConfirmed, targetAssumptions}`.
  - **21 Scenario, Visualization, Persistence, Research & Quick Enquiry Inputs.**
- **Clean Initial State:** All core numeric inputs initialize at `0` with `touchedFields = false` (`readiness.stage = "initial"`). Untouched `0` renders neutral placeholders and `"—"` attainment while suppressing impossible-funnel errors; explicit `0` entered by user triggers `"UNAVAILABLE"` (`averageDealValue = 0`) or `"IMPOSSIBLE"` (`rate = 0`).
- **74 Total Outputs Audited:** All dynamically derived from engine results and verified across KPI cards, Overview, Donut, Funnel, H-Bar, V-Bar, Pictorial, Accessible Table, Scenarios, Sensitivity, Economics, Capacity, Diagnostics, Action Plan, Printable Report, Copy Text Report, Banded Research Preview, and Quick Enquiry `SafeDiagnosticSummary`.

---

## 4. Core Mathematical Equations & Rounding Rules

Let $R_{\text{target}} \ge 0$, $R_{\text{exp}} \ge 0$, $V \ge 0$, $r_{cb}, r_{att}, r_{qual}, r_{win} \in [0, 100]$, normalized as:
$$d_k = \operatorname{round}_{12}(r_k / 100)$$

1. **Revenue Summary:**
   - $R_{\text{gap}} = \max(0, R_{\text{target}} - R_{\text{exp}})$, $\quad R_{\text{surplus}} = \max(0, R_{\text{exp}} - R_{\text{target}})$
   - $A_{\%} = \operatorname{round}_{10}\!\left(\frac{R_{\text{exp}}}{R_{\text{target}}} \cdot 100\right)$ if $R_{\text{target}} > 0$, else `null`
   - $R_{\text{rel}} = \begin{cases} R_{\text{target}} & \text{mode} = \text{total} \\ R_{\text{gap}} & \text{mode} = \text{gap} \end{cases}$
2. **Sequential Reverse Funnel (when $R_{\text{rel}} > 0, V > 0,$ all $r_k > 0$):**
   - $D = \operatorname{ceilActivity}(R_{\text{rel}} / V)$
   - $Q = \operatorname{ceilActivity}(D / d_{\text{win}})$
   - $A = \operatorname{ceilActivity}(Q / d_{\text{qual}})$
   - $B = \operatorname{ceilActivity}(A / d_{\text{att}})$
   - $P = \operatorname{ceilActivity}(B / d_{\text{cb}})$
   - $\text{NominalPipeline} = Q \cdot V$, $\quad CR_{\text{overall}} = \operatorname{round}_{12}(d_{\text{cb}} d_{\text{att}} d_{\text{qual}} d_{\text{win}} \cdot 100)$
3. **`ceilActivity(x)` Rounding Rule (`src/lib/calculator/conversions.ts:43-56`):**
   $$\epsilon = \max(10^{-9},\; |x| \cdot 10^{-14}); \quad \operatorname{ceilActivity}(x) = \begin{cases} \lfloor x \rfloor & \text{if } x - \lfloor x \rfloor \le \epsilon \\ \lceil x \rceil & \text{otherwise} \end{cases}$$
4. **Scenarios & Forward Modeling (`scenarios.ts`):**
   - Reverse deltas: $\Delta = \text{modified} - \text{baseline}$; $\text{bookedMeetingsReductionPct} = \frac{\text{round}(((B_{\text{base}} - B_{\text{mod}}) / B_{\text{base}}) \cdot 10000)}{100}$.
   - Forward modeling (`prospectsCapacity` $P_{\text{cap}}$ or `meetingCapacity` $B_{\text{cap}}$): uses raw `Math.floor` sequentially (`B_exp -> A_exp -> Q_exp -> D_exp`, `R_exp = D_exp * V`).

---

## 5. Independent Mathematical Verification Results (Cases, Edge Cases & 10,000-Seed Monte Carlo)

Independent reference calculations were implemented using **exact BigInt rational arithmetic** (`num / den`, exact `ceilRational`, zero imports from `src/lib/calculator/*`).

### 5.1 Numerical Acceptance Cases (Independent Reference vs. Production Engine vs. Browser UI)

| Case | Inputs (`Target / Expected / Deal / Rates%`) | Mode | Independent Expected (`P / B / A / Q / D / Pipe`) | Production Engine | Live Browser (`:3102`) | Result |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Sec 22 Case A** | `$100k / $40k / $10k` (`10/80/25/20%`) | Gap | `1,500 / 150 / 120 / 30 / 6 / $300k` (`0.4%`, `40%`) | Exact match | Exact match | **PASS** |
| **Sec 22 Case A** | Same | Total | `2,500 / 250 / 200 / 50 / 10 / $500k` | Exact match | Exact match | **PASS** |
| **Sec 22 Case B** | `$150k / $30k / $15k` (`20/80/50/25%`) | Gap | `400 / 80 / 64 / 32 / 8 / $480k` (`2%`, `20%`) | Exact match | Exact match | **PASS** |
| **Sec 22 Case C** | `$87.5k / $20k / $12k` (`15/70/35/25%`) | Gap | `660 / 99 / 69 / 24 / 6 / $288k` | Exact match | Exact match | **PASS** |
| **Screenshot Case** | `$100k / $40k / $10k` (`12/80/25/20%`) | Total | `2,084 / 250 / 200 / 50 / 10 / $500k` | Exact match | Exact match | **PASS** |
| **Sec 22 Case D** | `$100k / $100k / $10k` (`10/80/25/20%`) | Gap | `0 / 0 / 0 / 0 / 0 / $0` (`100%`) | Exact match | `100%`, `0` | **PASS** |
| **Sec 22 Case E** | `$100k / $130k / $10k` (`10/80/25/20%`) | Gap | `0 / 0 / 0 / 0 / 0 / $0`, Surplus `$30k` (`130%`) | Exact match | `130%`, `$30,000`, `0` | **PASS** |
| **Sec 22 Case F** | `$100k / $40k / $10k`, `win = 0%` | Gap | `IMPOSSIBLE` (no finite counts) | `IMPOSSIBLE` | `#impossible-warning` | **PASS** |
| **Sec 22 Case G** | All untouched `0` | Gap | Neutral empty state | Initial neutral | `#input-target-rev="0"` | **PASS** |
| **Sec 22 Case H** | Case A + Booking `10% -> 15%` | Gap | Booked `150`, Prospects `1,500 -> 1,000` (`-500`, `-33.33%`) | Exact (`-33.33%`) | `1,500 -> 1,000`, `-500`, `-33.3%` | **PASS** |

### 5.2 Adversarial & 10,000-Seed Monte Carlo Results (`SEED = 20261211`, 32-bit LCG)
- **Monte Carlo (`10,000` valid random cases, `20,000` mode runs, `7` invariants):** `10,000 / 10,000` matched (`0` mismatches, `0` invariant violations, `maxAbsoluteStageDiscrepancy = 0`).
- **Expanded Edge Cases (`28 / 29` passed, `1` failure `EDGE-14`):**
  - **Discrepancy (`EDGE-14` -> `AUD-01`):** For `T = 1,000,000,000,000`, `E = 0`, `V = 999,999,999,999`, `100%` rates: exact rational `ceil(1e12 / 999999999999) = 2` (`$1,999,999,999,998` pipeline), whereas production `ceilActivity` returns `1` (`$999,999,999,999` pipeline) because `value - floor(value) = 1e-12 <= epsilon (1e-9)`. Similarly, `T = 1, V = 1e10` returns `wonDeals = 0`.
  - **Direct Node Verification Discrepancies (`AUD-02`, `AUD-05`):**
    - `percentageToDecimal(1e-11) === 0` throws `CalculatorValidationError(UNSAFE_NUMBER)` in `funnel.ts:195` instead of returning `IMPOSSIBLE`.
    - `Math.floor(100 * 0.29) === 28` (expected `29`) and `Math.floor(100 * 0.57) === 56` (expected `57`) in `scenarios.ts:113-119`.

---

## 6. Consolidated Discrepancy & Defect Summary (`AUD-01`..`AUD-14`)

1. **`AUD-01` [HIGH]:** `ceilActivity` `1e-9` epsilon floor under-rounds `$1T`-scale boundary (`EDGE-14`: `1` vs `2` deals) and rounds positive ratios `<= 1e-9` down to `0`.
2. **`AUD-02` [HIGH]:** `percentageToDecimal` truncates `0 < pct < 5e-11` to `0`, bypassing `findZeroConversionRates` and throwing `UNSAFE_NUMBER`.
3. **`AUD-03` [HIGH]:** `revenueMeasurement` is display-only; `gross_pipeline` over-calculates pipeline by `1 / winRate` (`5x` at 20%), and `recognized_revenue` ignores ASC 606 ratable recognition.
4. **`AUD-04` [HIGH]:** `economics.ts` divides total-period `acquisitionSpend` by incremental `gap` deals, contradicts `expectedCac * wonDeals`, ignores `customerValueHorizonMonths`, and leaves UI `"Est. required acquisition spend"` stuck on `"Additional input required"`.
5. **`AUD-05` [MEDIUM]:** Forward scenario `Math.floor` lacks IEEE-754 epsilon tolerance (`100 * 0.29 = 28`), and invalid scenarios return `-100%` delta instead of `null`.
6. **`AUD-06` [MEDIUM]:** `INCREASED_OUTREACH` UI preset mutates `contactToBookingRate * 1.5` instead of outreach capacity, emitting spurious missing-capacity warnings; `CUSTOM` lacks capacity overrides.
7. **`AUD-07` [MEDIUM]:** `getPrimaryResult` (`compatibility.ts:8-10`) always evaluates `false` for `"gap"` mode; `scenario-data.ts` mixes baseline-mode deltas; sensitivity deal-value axis lacks currency symbol; `PictorialChart` steps drop non-monotonically across multiples of `20`.
8. **`AUD-08` [MEDIUM]:** Unexposed UI inputs (`targetAssumptions`, `historicalCohortConfirmed`) keep `INSUFFICIENT_DATA` firing in all UI runs and block conversion-gap diagnostics; `diagnostics.ts:262` labels planning rates `"Observed"` without reading `historical.ts`; `checkVolumeShortfalls` skips `qualifiedOpportunities` and `wonDeals`.
9. **`AUD-09` [MEDIUM]:** `sales-cycle.ts` checks only `salesCycleDays > horizonDays` (ignoring partial-period cutoff for `45–90d` cycles on a `90d` quarter); `capacity.ts` omits rep ramp, non-selling time (~72% per Salesforce), existing pipeline load, and conflicts with type comment `(meetings or prospects)`.
10. **`AUD-10` [MEDIUM]:** 5-stage sequential `ceilActivity` compounds small-deal volume (+50% to +96%); `diagnostic-summary.ts` & `normalization.ts` apply USD cutoffs to `INR`.
11. **`AUD-11` [MEDIUM]:** Zero-gap readiness edge case (`use-calculator.ts:282`); duplicate readiness guard blocks in 3 panels; `PrintableReportView` vs `formatSalesPlanText` parity gaps; illustrative examples still allow research/diagnostic attach.
12. **`AUD-12` [LOW]:** Pre-value auth/onboarding gate on `/funnel`; `LOW_DEAL_VALUE` false positives on healthy SMB/PLG (`wonDeals >= 20 && dealShare < 5%`); static `CATEGORY_IMPACT_RANK` sorting & `"Recruitment"` bias; redundant `<xl` CTAs.
13. **`AUD-13` [LOW]:** `formatInteger` uses `en-US` commas under `INR`; `ComparisonBarChart` `YAxis width={145}` narrows bars on `390px` mobile.
14. **`AUD-14` [OBSERVATION]:** **Predictive Accuracy is NOT ESTABLISHED** (no empirical cohort actuals, calibration, or prediction intervals).

---

## 7. Multi-Dimensional Accuracy & Business Suitability Summary

- **Accuracy Separation:** Never report a single combined accuracy %; evaluate **Formula Verification** (`67` formulas audited, `4` High + `7` Medium defects), **Numerical Agreement** (`10,036 / 10,037` automated comparisons + `15 / 15` browser checks), **Implementation Coverage** (`59` inputs, `74` outputs), **Business Suitability**, and **Predictive Accuracy (`NOT ESTABLISHED`)** separately.
- **8-Sector Suitability:** Strongest for outbound **B2B SaaS** (`High`), **B2B Software Agencies** & **Marketing Agencies** (`Moderate-High`), **IT Consulting** (`Moderate`); degrades to `Low-Moderate` / `Low` for **Industrial Manufacturing**, **AV/LED Display Solutions** (long multi-quarter cycles, Site Survey/BOQ/Tender procurement stages, fat-tailed multi-modal deal sizes, zero-outreach repeat rollouts), **Recruitment Agencies** (two-sided candidate supply missing), and firm-wide **Enterprise Services** (`ceilActivity` discrete cliffs, multi-threading, MSA renewals).

---

## 8. External Authoritative References (Accessed `2026-12-11`)

1. **Winning by Design (Jacco van der Kooij):** *Revenue Architecture* (`https://winningbydesign.com/books/revenue-architecture/`, Oct 10, 2023) & *The Bowtie Standard* (`https://winningbydesign.com/research/the-bowtie-standard/`, Jan 22, 2026) — Left-of-bowtie conversion vs missing stage velocity ($\Delta t$) & retention/expansion.
2. **Forrester Research (Alisa Groocock):** *Putting Forrester’s B2B Revenue Waterfall Into Action* (`https://go.forrester.com/blogs/putting-forresters-b2b-revenue-waterfall-into-action-six-tips-for-laser-focused-targeting/`, Jul 22, 2021) — Buying groups vs individual contacts/touches.
3. **David Skok (For Entrepreneurs):** *SaaS Metrics 2.0* (`https://www.forentrepreneurs.com/saas-metrics-2/`) — Fully loaded CAC, Gross Margin LTV & Payback vs unlinked `customerValueHorizonMonths` & gap-denominator issues.
4. **Bessemer Venture Partners:** *Scaling to $100 Million* (`https://www.bvp.com/atlas/scaling-to-100-million`, Sep 21, 2021) — Open pipeline coverage vs new-logo creation multiples.
5. **Salesloft:** *Weighted Pipeline* (`https://help.salesloft.com/s/article/Weighted-Pipeline`) — Unweighted nominal vs stage-weighted pipeline.
6. **Stripe / Chargebee / PwC (ASC 606):** `https://stripe.com/resources/more/bookings-vs-arr-explained-what-each-is-and-how-businesses-should-use-both` | `https://www.chargebee.com/blog/saas-revenue-recognition-guide/` | `https://www.pwc.com/us/en/industries/tmt/library/revenue-recognition-saas-entities-faq.html`.
7. **Salesforce:** *State of Sales, 5th Ed.* (`https://www.salesforce.com/news/stories/state-of-sales-report-5th-edition/`, Dec 8, 2022) — ~28% actual rep selling time vs JAS unadjusted rep capacity.
8. **Corporate Finance Institute (CFI):** *What is Sensitivity Analysis?* (`https://corporatefinanceinstitute.com/resources/knowledge/modeling/what-is-sensitivity-analysis/`) — One-way sweep limitations vs correlated variables.

---

## 9. Proposed Improved Formulas & Framework Roadmap

1. **Precision-Safe Ceiling & Floor (`AUD-01`, `AUD-02`, `AUD-05`):**
   - For positive ratios $x = n / d$: apply floating-point tolerance **only** relative to $|x|$ when $\lfloor x \rfloor \ge 1$ and verify $d \cdot \operatorname{ceilActivity}(n/d) \ge n$ when exact product check is finite; never snap $0 < x \le 10^{-9}$ down to `0`.
   - For forward `floorActivity(x)`: use `Math.floor(x + Math.max(1e-12, Math.abs(x) * 1e-14))` (clamped at `<= targetCount` if rate `<= 100%`).
2. **`gross_pipeline` Mode Branching (`AUD-03`):**
   - When `revenueMeasurement === "gross_pipeline"`: $Q = \lceil R_{\text{rel}} / V \rceil$, $\text{NominalPipeline} = Q \cdot V$, and $D = \lfloor Q \cdot d_{\text{win}} \rfloor$ (informational expected deals).
3. **Uncompounded Continuous Reverse Funnel (`P1.1`):**
   - Compute exact floats $D^* = R_{\text{rel}} / V$, $Q^* = D^* / d_{\text{win}}$, $A^* = Q^* / d_{\text{qual}}$, $B^* = A^* / d_{\text{att}}$, $P^* = B^* / d_{\text{cb}}$, then round each stage independently (`ceilActivity(S*)`) with a disclosed whole-unit buffer note rather than compounding 5 sequential ceilings.
4. **Partial-Horizon Carryover Phasing (`P2.1`):**
   - Given horizon $H$ and cycle $L$: under uniform outreach arrival across $[0, H]$, in-period maturity share $\alpha = \max(0, 1 - L / H)$ when $L < H$ and $0$ when $L \ge H$.
5. **Framework Upgrades:** Unwired UI inputs / `"Calculate rates from rough counts"` helper (`P0`/`P1`), Low/Base/High scenario ranges (`P1.2`), optional `Proposals Sent` + Repeat/New-Logo split (`P1.3`), role-split capacity (`P2.2`), and opt-in longitudinal empirical validation using `MAE`, `RMSE`, `WAPE`, and Signed Bias—never `MAPE` near `0` (`P3.1`).

---

## 10. Unresolved Questions for Independent External Review (ChatGPT)

1. For small B2B deal counts ($D \in \{1..10\}$), should JAS Funnel prefer (a) uncompounded stage ceilings $\lceil S_k^* \rceil$ on continuous expectations, (b) rounding only the top-of-funnel prospect count $P = \lceil R / (V \cdot CR_{\text{overall}}) \rceil$, or (c) keeping sequential 5-stage ceilings despite up to `+50%`–`+96%` small-deal conservatism?
2. Should `gross_pipeline` targets retain the same backward workflow with branched stage-4 entry (`Q = ceil(R / V)`), or be separated into a distinct calculator mode given users often confuse pipeline targets with revenue targets?
3. Before empirical calibration data ($N \ge 30$–$50$ cohorts) exists, is a user-supplied **Low / Base / High sensitivity range** strictly preferable to introducing a parametric Beta/Log-normal Monte Carlo confidence band?
4. When a user supplies `acquisitionSpend` in `"gap"` mode (where `currentExpectedRevenue > 0`), what is the clearest, least misleading unit-economics formula if historical `currentActivity.wonDeals` is missing?

---

## 11. Sanitized Source Code Appendix (Complete Core Engine Modules, Commit `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`)

*(Verbatim pure TypeScript calculation modules with zero credentials, environment configuration, or personal data.)*

### `src/lib/calculator/constants.ts`

```ts
import type { FunnelStageKey, PlanningPeriod } from "@/types/calculator";

export const TOOL_ID = "JAS-TOOL-001" as const;
export const CALCULATION_VERSION = "1.0.0" as const;

export const PLANNING_HORIZON_DAYS: Record<PlanningPeriod, number> = {
  monthly: 30,
  quarterly: 90,
  annual: 365,
};

export const PLANNING_DISCLAIMER =
  "These figures are planning estimates based on your supplied revenue targets, deal value, and conversion assumptions. Actual results depend on execution quality, seasonality, and sales cycle timing; pipeline generated within a period may close outside that reporting period.";

export const STAGE_ORDER: readonly FunnelStageKey[] = [
  "prospects",
  "bookedMeetings",
  "attendedMeetings",
  "qualifiedOpportunities",
  "wonDeals",
] as const;

export const STAGE_LABELS: Record<FunnelStageKey, string> = {
  prospects: "Prospects / Accounts Contacted",
  bookedMeetings: "Booked Meetings",
  attendedMeetings: "Attended Meetings",
  qualifiedOpportunities: "Qualified Opportunities",
  wonDeals: "Won Deals",
};
```

### `src/lib/calculator/conversions.ts`

```ts
import { calculatorInputSchema } from "@/lib/validation/calculator";
import type { CalculatorInput } from "@/types/calculator";
import {
  CalculatorValidationError,
  INVALID_INPUT,
  NEGATIVE_VALUE,
  UNSAFE_NUMBER,
  type CalculatorErrorCode,
} from "./errors";

/**
 * Converts a percentage (0–100) to a clean decimal (0–1),
 * avoiding binary floating-point drift such as 10 / 100 -> 0.10000000000000001.
 */
export function percentageToDecimal(pct: number): number {
  if (!Number.isFinite(pct)) {
    throw new CalculatorValidationError(UNSAFE_NUMBER, "Percentage must be a finite number.");
  }
  const normalized = Number((pct / 100).toFixed(12));
  return normalized === 0 ? 0 : normalized;
}

/**
 * Divides two finite numbers safely, returning null when the denominator is 0
 * or when any operand/result is non-finite.
 */
export function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return null;
  }
  const result = numerator / denominator;
  if (!Number.isFinite(result)) {
    return null;
  }
  return result === 0 ? 0 : result;
}

/**
 * Rounds required activity counts upward to a whole integer while absorbing
 * tiny floating-point representation drift (e.g. 150.00000000000003 -> 150,
 * while 125 / 0.80 = 156.25 -> 157).
 */
export function ceilActivity(value: number): number {
  if (!Number.isFinite(value)) {
    throw new CalculatorValidationError(UNSAFE_NUMBER, "Activity count must be a finite number.");
  }
  if (value <= 0) {
    return 0;
  }
  const floored = Math.floor(value);
  const epsilon = Math.max(1e-9, Math.abs(value) * 1e-14);
  if (value - floored <= epsilon) {
    return floored;
  }
  return Math.ceil(value);
}

function mapZodIssueToErrorCode(message: string): CalculatorErrorCode {
  const lower = message.toLowerCase();
  if (lower.includes("negative")) {
    return NEGATIVE_VALUE;
  }
  if (lower.includes("finite") || lower.includes("exceed")) {
    return UNSAFE_NUMBER;
  }
  return INVALID_INPUT;
}

/**
 * Validates unknown input against calculatorInputSchema and returns a typed
 * CalculatorInput or throws a CalculatorValidationError.
 */
export function validateCalculatorInput(input: unknown): CalculatorInput {
  const parsed = calculatorInputSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const field = firstIssue?.path.join(".") || undefined;
    const message = firstIssue?.message ?? "Calculator input failed validation.";
    const code = mapZodIssueToErrorCode(message);
    throw new CalculatorValidationError(code, message, field, parsed.error.issues);
  }
  return parsed.data;
}
```

### `src/lib/calculator/revenue.ts`

```ts
import type { CalculatorInput, RevenueSummary } from "@/types/calculator";
import { ceilActivity, safeDivide } from "./conversions";

function computeRequiredDeals(revenue: number, averageDealValue: number): number | null {
  if (revenue <= 0) {
    return 0;
  }
  if (averageDealValue <= 0) {
    return null;
  }
  const ratio = safeDivide(revenue, averageDealValue);
  if (ratio === null) {
    return null;
  }
  return ceilActivity(ratio);
}

/**
 * Computes top-line revenue gap, surplus, attainment percentage, and deal counts.
 */
export function calculateRevenueSummary(input: CalculatorInput): RevenueSummary {
  const { targetRevenue, currentExpectedRevenue, averageDealValue } = input;
  const revenueGap = Math.max(0, targetRevenue - currentExpectedRevenue);
  const revenueSurplus = Math.max(0, currentExpectedRevenue - targetRevenue);

  const attainmentRatio = safeDivide(currentExpectedRevenue, targetRevenue);
  const attainmentPercentage =
    attainmentRatio === null ? null : Number((attainmentRatio * 100).toFixed(10));
  const attainmentStatus = attainmentPercentage === null ? "UNAVAILABLE" : "AVAILABLE";

  const requiredTotalDeals = computeRequiredDeals(targetRevenue, averageDealValue);
  const additionalDealsRequired = computeRequiredDeals(revenueGap, averageDealValue);

  return {
    targetRevenue,
    currentExpectedRevenue,
    revenueGap,
    revenueSurplus,
    attainmentPercentage,
    attainmentStatus,
    requiredTotalDeals,
    additionalDealsRequired,
  };
}
```

### `src/lib/calculator/funnel.ts`

```ts
import type {
  CalculationMode,
  CalculatorInput,
  CalculatorResult,
  DiagnosticFinding,
  FunnelCounts,
  FunnelStage,
  FunnelStageKey,
} from "@/types/calculator";
import { PLANNING_DISCLAIMER, PLANNING_HORIZON_DAYS, STAGE_LABELS, STAGE_ORDER } from "./constants";
import { ceilActivity, percentageToDecimal, safeDivide } from "./conversions";

const ZERO_FUNNEL: FunnelCounts = {
  prospects: 0,
  bookedMeetings: 0,
  attendedMeetings: 0,
  qualifiedOpportunities: 0,
  wonDeals: 0,
};

function buildStages(requiredFunnel: FunnelCounts, input: CalculatorInput): FunnelStage[] {
  const rateByStage: Partial<Record<FunnelStageKey, number>> = {
    prospects: input.assumptions.contactToBookingRate,
    bookedMeetings: input.assumptions.meetingAttendanceRate,
    attendedMeetings: input.assumptions.qualificationRate,
    qualifiedOpportunities: input.assumptions.opportunityWinRate,
  };

  const canShowCurrent = input.businessContext?.currentComparisonConfirmed === true;

  return STAGE_ORDER.map((key) => {
    const required = requiredFunnel[key];
    const rawCurrent = canShowCurrent ? input.currentActivity?.[key] : undefined;
    const current = typeof rawCurrent === "number" ? rawCurrent : undefined;
    const delta = current !== undefined ? Math.max(0, required - current) : undefined;

    return {
      key,
      label: STAGE_LABELS[key],
      required,
      current,
      delta,
      conversionRateToNext: rateByStage[key],
    };
  });
}

function findZeroConversionRates(input: CalculatorInput): string[] {
  const { assumptions } = input;
  const zeroRates: string[] = [];
  if (assumptions.contactToBookingRate <= 0) {
    zeroRates.push("contactToBookingRate");
  }
  if (assumptions.meetingAttendanceRate <= 0) {
    zeroRates.push("meetingAttendanceRate");
  }
  if (assumptions.qualificationRate <= 0) {
    zeroRates.push("qualificationRate");
  }
  if (assumptions.opportunityWinRate <= 0) {
    zeroRates.push("opportunityWinRate");
  }
  return zeroRates;
}

/**
 * Calculates the reverse-engineered sales funnel for either total target or
 * incremental revenue gap mode.
 */
export function calculateFunnelForMode(
  input: CalculatorInput,
  modeOverride?: CalculationMode
): CalculatorResult {
  const mode = modeOverride ?? input.mode;
  const revenueGap = Math.max(0, input.targetRevenue - input.currentExpectedRevenue);
  const relevantRevenue = mode === "total" ? input.targetRevenue : revenueGap;

  const attainmentRatio = safeDivide(input.currentExpectedRevenue, input.targetRevenue);
  const attainmentPercentage =
    attainmentRatio === null ? null : Number((attainmentRatio * 100).toFixed(10));

  const rCb = percentageToDecimal(input.assumptions.contactToBookingRate);
  const rAtt = percentageToDecimal(input.assumptions.meetingAttendanceRate);
  const rQual = percentageToDecimal(input.assumptions.qualificationRate);
  const rWin = percentageToDecimal(input.assumptions.opportunityWinRate);

  const overallConversionRate = Number((rCb * rAtt * rQual * rWin * 100).toFixed(12));

  const diagnostics: DiagnosticFinding[] = [];
  const horizonDays = PLANNING_HORIZON_DAYS[input.planningPeriod];
  if (
    input.businessContext?.salesCycleDays !== undefined &&
    input.businessContext.salesCycleDays > horizonDays
  ) {
    diagnostics.push({
      code: "SALES_CYCLE_EXCEEDS_HORIZON",
      title: "Sales cycle exceeds planning horizon",
      message: `Average sales cycle (${input.businessContext.salesCycleDays} days) exceeds the ${input.planningPeriod} planning horizon (${horizonDays} days). Pipeline generated in this period may close in a future period.`,
      severity: "warning",
    });
  }

  if (relevantRevenue === 0) {
    if (input.targetRevenue > 0 && mode === "gap") {
      diagnostics.push({
        code: "TARGET_ALREADY_MET",
        title: "Revenue target already covered",
        message:
          "Current expected revenue meets or exceeds the target revenue; incremental gap activity required is 0.",
        severity: "info",
      });
    }

    const requiredFunnel = { ...ZERO_FUNNEL };
    return {
      status: "VALID",
      mode,
      currency: input.currency,
      planningPeriod: input.planningPeriod,
      targetRevenue: input.targetRevenue,
      currentExpectedRevenue: input.currentExpectedRevenue,
      revenueGap,
      relevantRevenue,
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel,
      stages: buildStages(requiredFunnel, input),
      diagnostics,
      planningDisclaimer: PLANNING_DISCLAIMER,
    };
  }

  if (input.averageDealValue <= 0) {
    const statusReason =
      "Average deal value must be greater than 0 when required revenue is greater than 0.";
    diagnostics.push({
      code: "ZERO_DEAL_VALUE",
      title: "Average deal value is zero",
      message: statusReason,
      severity: "critical",
    });
    const requiredFunnel = { ...ZERO_FUNNEL };
    return {
      status: "UNAVAILABLE",
      statusReason,
      mode,
      currency: input.currency,
      planningPeriod: input.planningPeriod,
      targetRevenue: input.targetRevenue,
      currentExpectedRevenue: input.currentExpectedRevenue,
      revenueGap,
      relevantRevenue,
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel,
      stages: buildStages(requiredFunnel, input),
      diagnostics,
      planningDisclaimer: PLANNING_DISCLAIMER,
    };
  }

  const zeroRates = findZeroConversionRates(input);
  if (zeroRates.length > 0) {
    const statusReason = `Cannot reverse-calculate funnel because conversion rate(s) are 0%: ${zeroRates.join(", ")}.`;
    diagnostics.push({
      code: "ZERO_CONVERSION_RATE",
      title: "Zero conversion rate blocks funnel calculation",
      message: statusReason,
      severity: "critical",
    });
    const requiredFunnel = { ...ZERO_FUNNEL };
    return {
      status: "IMPOSSIBLE",
      statusReason,
      mode,
      currency: input.currency,
      planningPeriod: input.planningPeriod,
      targetRevenue: input.targetRevenue,
      currentExpectedRevenue: input.currentExpectedRevenue,
      revenueGap,
      relevantRevenue,
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel,
      stages: buildStages(requiredFunnel, input),
      diagnostics,
      planningDisclaimer: PLANNING_DISCLAIMER,
    };
  }

  const wonDeals = ceilActivity(relevantRevenue / input.averageDealValue);
  const qualifiedOpportunities = ceilActivity(wonDeals / rWin);
  const attendedMeetings = ceilActivity(qualifiedOpportunities / rQual);
  const bookedMeetings = ceilActivity(attendedMeetings / rAtt);
  const prospects = ceilActivity(bookedMeetings / rCb);

  const requiredFunnel: FunnelCounts = {
    prospects,
    bookedMeetings,
    attendedMeetings,
    qualifiedOpportunities,
    wonDeals,
  };

  const nominalQualifiedPipelineValue = qualifiedOpportunities * input.averageDealValue;

  return {
    status: "VALID",
    mode,
    currency: input.currency,
    planningPeriod: input.planningPeriod,
    targetRevenue: input.targetRevenue,
    currentExpectedRevenue: input.currentExpectedRevenue,
    revenueGap,
    relevantRevenue,
    attainmentPercentage,
    nominalQualifiedPipelineValue,
    overallConversionRate,
    requiredFunnel,
    stages: buildStages(requiredFunnel, input),
    diagnostics,
    planningDisclaimer: PLANNING_DISCLAIMER,
  };
}

/**
 * Computes both Total Target and Incremental Gap funnel results for a single input.
 */
export function calculateBothModes(input: CalculatorInput): {
  totalTarget: CalculatorResult;
  incrementalGap: CalculatorResult;
} {
  return {
    totalTarget: calculateFunnelForMode(input, "total"),
    incrementalGap: calculateFunnelForMode(input, "gap"),
  };
}
```

### `src/lib/calculator/historical.ts`

```ts
import type {
  CalculatorInput,
  HistoricalFunnelAnalytics,
  HistoricalMetric,
} from "@/types/calculator";
import { safeDivide } from "./conversions";

interface MetricSpec {
  key: string;
  label: string;
  numerator: number | undefined;
  denominator: number | undefined;
  numeratorLabel: string;
  denominatorLabel: string;
  definition: string;
}

function evaluateHistoricalMetric(spec: MetricSpec): HistoricalMetric {
  const warnings: string[] = [];
  const numerator = spec.numerator ?? null;
  const denominator = spec.denominator ?? null;

  if (numerator === null || denominator === null) {
    const missing: string[] = [];
    if (numerator === null) missing.push(spec.numeratorLabel);
    if (denominator === null) missing.push(spec.denominatorLabel);
    warnings.push(`Missing input: ${missing.join(" and ")}.`);
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate: null,
      status: "UNAVAILABLE",
      definition: spec.definition,
      warnings,
    };
  }

  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || numerator < 0) {
    warnings.push("Numerator and denominator must be finite non-negative numbers.");
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate: null,
      status: "UNAVAILABLE",
      definition: spec.definition,
      warnings,
    };
  }

  if (denominator <= 0) {
    warnings.push(
      `Denominator (${spec.denominatorLabel}) is ${denominator}; conversion rate is only computed when denominator > 0.`
    );
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate: null,
      status: "UNAVAILABLE",
      definition: spec.definition,
      warnings,
    };
  }

  const rate = safeDivide(numerator, denominator);
  if (rate === null) {
    warnings.push("Unable to compute finite ratio.");
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate: null,
      status: "UNAVAILABLE",
      definition: spec.definition,
      warnings,
    };
  }

  if (rate > 1) {
    warnings.push(
      `${spec.numeratorLabel} (${numerator}) exceeds ${spec.denominatorLabel} (${denominator}), producing a ratio above 100%. This indicates non-cohort or carryover period activity.`
    );
    return {
      key: spec.key,
      label: spec.label,
      numerator,
      denominator,
      rate,
      status: "INCOMPATIBLE",
      definition: spec.definition,
      warnings,
    };
  }

  return {
    key: spec.key,
    label: spec.label,
    numerator,
    denominator,
    rate,
    status: "AVAILABLE",
    definition: spec.definition,
    warnings,
  };
}

/**
 * Computes historical funnel conversion metrics from supplied current and
 * extended activity counts, flagging zero denominators and >100% non-cohort ratios.
 */
export function calculateHistoricalAnalytics(input: CalculatorInput): HistoricalFunnelAnalytics {
  const activity = input.currentActivity;
  const extended = input.extendedActivity;
  const isCohortConfirmed = input.businessContext?.historicalCohortConfirmed === true;

  const specs: MetricSpec[] = [
    {
      key: "replyRate",
      label: "Reply Rate",
      numerator: extended?.repliesReceived,
      denominator: activity?.prospects,
      numeratorLabel: "Replies Received",
      denominatorLabel: "Prospects",
      definition: "Replies Received / Prospects Contacted",
    },
    {
      key: "positiveReplyRate",
      label: "Positive Reply Rate",
      numerator: extended?.positiveReplies,
      denominator: extended?.repliesReceived,
      numeratorLabel: "Positive Replies",
      denominatorLabel: "Replies Received",
      definition: "Positive Replies / Replies Received",
    },
    {
      key: "contactToBookingRate",
      label: "Contact-to-Booking Rate",
      numerator: activity?.bookedMeetings,
      denominator: activity?.prospects,
      numeratorLabel: "Booked Meetings",
      denominatorLabel: "Prospects",
      definition: "Booked Meetings / Prospects Contacted",
    },
    {
      key: "attendanceRate",
      label: "Meeting Attendance Rate",
      numerator: activity?.attendedMeetings,
      denominator: activity?.bookedMeetings,
      numeratorLabel: "Attended Meetings",
      denominatorLabel: "Booked Meetings",
      definition: "Attended Meetings / Booked Meetings",
    },
    {
      key: "qualificationRate",
      label: "Qualification Rate",
      numerator: activity?.qualifiedOpportunities,
      denominator: activity?.attendedMeetings,
      numeratorLabel: "Qualified Opportunities",
      denominatorLabel: "Attended Meetings",
      definition: "Qualified Opportunities / Attended Meetings",
    },
    {
      key: "proposalConversionRate",
      label: "Proposal Conversion Rate",
      numerator: extended?.proposalsSent,
      denominator: activity?.qualifiedOpportunities,
      numeratorLabel: "Proposals Sent",
      denominatorLabel: "Qualified Opportunities",
      definition: "Proposals Sent / Qualified Opportunities",
    },
    {
      key: "proposalWinRate",
      label: "Proposal Win Rate",
      numerator: activity?.wonDeals,
      denominator: extended?.proposalsSent,
      numeratorLabel: "Won Deals",
      denominatorLabel: "Proposals Sent",
      definition: "Won Deals / Proposals Sent",
    },
    {
      key: "opportunityWinRate",
      label: "Opportunity Win Rate",
      numerator: activity?.wonDeals,
      denominator: activity?.qualifiedOpportunities,
      numeratorLabel: "Won Deals",
      denominatorLabel: "Qualified Opportunities",
      definition: "Won Deals / Qualified Opportunities",
    },
    {
      key: "overallProspectToDealRate",
      label: "Overall Prospect-to-Deal Rate",
      numerator: activity?.wonDeals,
      denominator: activity?.prospects,
      numeratorLabel: "Won Deals",
      denominatorLabel: "Prospects",
      definition: "Won Deals / Prospects Contacted",
    },
  ];

  const metrics = specs.map(evaluateHistoricalMetric);
  const hasIncompatibleRatios = metrics.some((m) => m.status === "INCOMPATIBLE");
  const allUnavailable = metrics.every((m) => m.status === "UNAVAILABLE");

  const warnings: string[] = [];
  if (allUnavailable) {
    warnings.push(
      "Historical conversion rates are unavailable because no stage pairs have both numerator and denominator > 0."
    );
  }
  if (!isCohortConfirmed) {
    warnings.push(
      "Historical activity counts are not confirmed as a single coherent cohort; period-level ratios may reflect carryover pipeline from prior periods."
    );
  }
  if (hasIncompatibleRatios) {
    warnings.push(
      "One or more historical ratios exceed 100%, indicating numerator counts include activity from earlier cohorts."
    );
  }

  return {
    metrics,
    isCohortConfirmed,
    hasIncompatibleRatios,
    warnings,
  };
}
```

### `src/lib/calculator/comparison.ts`

```ts
import type { CalculatorInput, FunnelCounts, StageComparison } from "@/types/calculator";
import { STAGE_LABELS, STAGE_ORDER } from "./constants";
import { safeDivide } from "./conversions";

/**
 * Compares user-supplied current activity counts against required funnel counts
 * only when currentComparisonConfirmed is explicitly true.
 */
export function compareCurrentVsRequired(
  input: CalculatorInput,
  requiredFunnel: FunnelCounts
): StageComparison[] {
  const isConfirmed = input.businessContext?.currentComparisonConfirmed === true;

  return STAGE_ORDER.map((stage) => {
    const required = requiredFunnel[stage];
    const rawCurrent = input.currentActivity?.[stage];
    const hasCurrent = typeof rawCurrent === "number";

    if (!isConfirmed) {
      return {
        stage,
        label: STAGE_LABELS[stage],
        current: hasCurrent ? rawCurrent : null,
        required,
        absoluteGap: null,
        additionalNeeded: null,
        achievementPercentage: null,
        status: hasCurrent ? "INCOMPATIBLE" : "UNAVAILABLE",
        warning: hasCurrent
          ? "Current activity comparison is unconfirmed; confirm that current counts represent comparable period pipeline before gap comparison."
          : "Current activity count not provided and comparison is unconfirmed.",
      };
    }

    if (!hasCurrent || !Number.isFinite(rawCurrent) || rawCurrent < 0) {
      return {
        stage,
        label: STAGE_LABELS[stage],
        current: null,
        required,
        absoluteGap: null,
        additionalNeeded: null,
        achievementPercentage: null,
        status: "UNAVAILABLE",
        warning:
          "Current activity count not provided as a valid non-negative number for this stage.",
      };
    }

    const absoluteGap = required - rawCurrent;
    const additionalNeeded = Math.max(0, absoluteGap);
    const ratio = required > 0 ? safeDivide(rawCurrent, required) : null;
    const achievementPercentage = ratio === null ? null : Number((ratio * 100).toFixed(10));

    return {
      stage,
      label: STAGE_LABELS[stage],
      current: rawCurrent,
      required,
      absoluteGap,
      additionalNeeded,
      achievementPercentage,
      status: "AVAILABLE",
      ...(required <= 0
        ? {
            warning:
              "Required stage count is 0 under the active plan; achievement percentage is not applicable.",
          }
        : {}),
    };
  });
}
```

### `src/lib/calculator/economics.ts`

```ts
import type {
  CalculatorInput,
  CalculatorResult,
  EconomicsMetricResult,
  EconomicsResult,
} from "@/types/calculator";
import { percentageToDecimal, safeDivide } from "./conversions";

function unavailableMetric(reason: string, assumptions: string[] = []): EconomicsMetricResult {
  return {
    value: null,
    status: "UNAVAILABLE",
    reason,
    assumptions,
  };
}

function availableMetric(value: number, assumptions: string[]): EconomicsMetricResult {
  return {
    value,
    status: "AVAILABLE",
    assumptions,
  };
}

function computeUnitCostFromSpend(
  spend: number | undefined,
  count: number,
  unitLabel: string,
  resultValid: boolean,
  fallbackSupplied?: number,
  fallbackLabel?: string
): EconomicsMetricResult {
  if (spend !== undefined && resultValid && count > 0) {
    const unitCost = safeDivide(spend, count);
    if (unitCost !== null) {
      return availableMetric(unitCost, [
        `Derived from supplied acquisitionSpend (${spend}) / required ${unitLabel} (${count}).`,
      ]);
    }
  }

  if (fallbackSupplied !== undefined && fallbackLabel) {
    return availableMetric(fallbackSupplied, [
      `Using explicitly supplied ${fallbackLabel} (${fallbackSupplied}).`,
    ]);
  }

  if (!resultValid) {
    return unavailableMetric(
      `Cannot compute cost per ${unitLabel} because funnel calculation status is not VALID.`
    );
  }
  if (spend === undefined) {
    return unavailableMetric(`Acquisition spend is not supplied to compute cost per ${unitLabel}.`);
  }
  return unavailableMetric(`Required ${unitLabel} is 0; division by zero is undefined.`);
}

/**
 * Computes unit economics, required acquisition spend, pipeline coverage, and
 * single-deal break-even acquisition cost without fabricating benchmarks or LTV.
 */
export function calculateSalesEconomics(
  input: CalculatorInput,
  result: CalculatorResult
): EconomicsResult {
  const econ = input.economics;
  const spend = econ?.acquisitionSpend;
  const resultValid = result.status === "VALID";
  const funnel = result.requiredFunnel;

  const cac = computeUnitCostFromSpend(
    spend,
    funnel.wonDeals,
    "won deal",
    resultValid,
    econ?.expectedCac,
    "expectedCac"
  );

  const costPerBookedMeeting = computeUnitCostFromSpend(
    spend,
    funnel.bookedMeetings,
    "booked meeting",
    resultValid,
    econ?.costPerBookedMeeting,
    "costPerBookedMeeting"
  );

  const costPerAttendedMeeting = computeUnitCostFromSpend(
    spend,
    funnel.attendedMeetings,
    "attended meeting",
    resultValid
  );

  const costPerQualifiedOpportunity = computeUnitCostFromSpend(
    spend,
    funnel.qualifiedOpportunities,
    "qualified opportunity",
    resultValid,
    econ?.costPerQualifiedOpportunity,
    "costPerQualifiedOpportunity"
  );

  let grossProfitPerDeal: EconomicsMetricResult;
  if (input.averageDealValue <= 0) {
    grossProfitPerDeal = unavailableMetric(
      "Average deal value must be greater than 0 to compute gross profit per deal."
    );
  } else if (econ?.grossMarginRate === undefined) {
    grossProfitPerDeal = unavailableMetric("Gross margin rate is not supplied.");
  } else {
    const marginDecimal = percentageToDecimal(econ.grossMarginRate);
    grossProfitPerDeal = availableMetric(input.averageDealValue * marginDecimal, [
      `Average deal value (${input.averageDealValue}) * grossMarginRate (${econ.grossMarginRate}%).`,
    ]);
  }

  let estimatedRequiredAcquisitionSpend: EconomicsMetricResult;
  if (!resultValid) {
    estimatedRequiredAcquisitionSpend = unavailableMetric(
      "Cannot estimate required acquisition spend because funnel calculation status is not VALID."
    );
  } else if (result.relevantRevenue === 0) {
    estimatedRequiredAcquisitionSpend = availableMetric(0, [
      "Relevant revenue is 0; no incremental acquisition spend required.",
    ]);
  } else if (econ?.expectedCac !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(funnel.wonDeals * econ.expectedCac, [
      `Required won deals (${funnel.wonDeals}) * supplied expectedCac (${econ.expectedCac}).`,
    ]);
  } else if (econ?.costPerQualifiedOpportunity !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(
      funnel.qualifiedOpportunities * econ.costPerQualifiedOpportunity,
      [
        `Required qualified opportunities (${funnel.qualifiedOpportunities}) * supplied costPerQualifiedOpportunity (${econ.costPerQualifiedOpportunity}).`,
      ]
    );
  } else if (econ?.costPerBookedMeeting !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(
      funnel.bookedMeetings * econ.costPerBookedMeeting,
      [
        `Required booked meetings (${funnel.bookedMeetings}) * supplied costPerBookedMeeting (${econ.costPerBookedMeeting}).`,
      ]
    );
  } else {
    estimatedRequiredAcquisitionSpend = unavailableMetric(
      "No unit acquisition cost assumption supplied (expectedCac, costPerQualifiedOpportunity, or costPerBookedMeeting)."
    );
  }

  let additionalAcquisitionBudget: EconomicsMetricResult;
  if (
    estimatedRequiredAcquisitionSpend.status === "AVAILABLE" &&
    estimatedRequiredAcquisitionSpend.value !== null &&
    spend !== undefined
  ) {
    additionalAcquisitionBudget = availableMetric(
      Math.max(0, estimatedRequiredAcquisitionSpend.value - spend),
      [
        `max(0, estimatedRequiredAcquisitionSpend (${estimatedRequiredAcquisitionSpend.value}) - current acquisitionSpend (${spend})).`,
      ]
    );
  } else if (spend === undefined) {
    additionalAcquisitionBudget = unavailableMetric("Current acquisitionSpend is not supplied.");
  } else {
    additionalAcquisitionBudget = unavailableMetric(
      "Estimated required acquisition spend is unavailable."
    );
  }

  let nominalPipelineCoverage: EconomicsMetricResult;
  if (!resultValid) {
    nominalPipelineCoverage = unavailableMetric(
      "Cannot compute nominal pipeline coverage because funnel calculation status is not VALID."
    );
  } else {
    const coverage = safeDivide(result.nominalQualifiedPipelineValue, result.relevantRevenue);
    if (coverage === null) {
      nominalPipelineCoverage = unavailableMetric(
        "Relevant revenue is 0; pipeline coverage ratio is undefined."
      );
    } else {
      nominalPipelineCoverage = availableMetric(coverage, [
        `Nominal qualified pipeline value (${result.nominalQualifiedPipelineValue}) / relevant revenue (${result.relevantRevenue}).`,
      ]);
    }
  }

  const breakEvenAcquisitionCost: EconomicsMetricResult =
    grossProfitPerDeal.status === "AVAILABLE" && grossProfitPerDeal.value !== null
      ? availableMetric(grossProfitPerDeal.value, [
          "Single-deal break-even CAC equals gross profit per deal (no LTV fabricated).",
        ])
      : unavailableMetric(
          "Gross profit per deal is unavailable to determine break-even acquisition cost."
        );

  return {
    currency: input.currency,
    cac,
    costPerBookedMeeting,
    costPerAttendedMeeting,
    costPerQualifiedOpportunity,
    grossProfitPerDeal,
    estimatedRequiredAcquisitionSpend,
    additionalAcquisitionBudget,
    nominalPipelineCoverage,
    breakEvenAcquisitionCost,
  };
}
```

### `src/lib/calculator/capacity.ts`

```ts
import type { CalculatorInput, CalculatorResult, CapacityResult } from "@/types/calculator";
import { ceilActivity, safeDivide } from "./conversions";

/**
 * Computes per-rep funnel workload and compares against user-supplied rep
 * capacity only when repCapacityPerPeriod > 0 is explicitly provided.
 */
export function calculateSalesCapacity(
  input: CalculatorInput,
  result: CalculatorResult
): CapacityResult {
  const teamSize = input.businessContext?.salesTeamSize ?? null;
  const reportedCapacityPerRep = input.businessContext?.repCapacityPerPeriod ?? null;

  if (teamSize === null || teamSize <= 0) {
    return {
      teamSize,
      prospectsPerRep: null,
      bookedMeetingsPerRep: null,
      attendedMeetingsPerRep: null,
      qualifiedOpportunitiesPerRep: null,
      reportedCapacityPerRep,
      additionalCapacityNeeded: null,
      requiredTeamSizeAtSuppliedProductivity: null,
      status: "UNAVAILABLE",
      reason: "Sales team size is missing or zero; per-rep workload cannot be calculated.",
    };
  }

  if (result.status !== "VALID") {
    return {
      teamSize,
      prospectsPerRep: null,
      bookedMeetingsPerRep: null,
      attendedMeetingsPerRep: null,
      qualifiedOpportunitiesPerRep: null,
      reportedCapacityPerRep,
      additionalCapacityNeeded: null,
      requiredTeamSizeAtSuppliedProductivity: null,
      status: "UNAVAILABLE",
      reason: "Required funnel counts are unavailable; capacity workload cannot be calculated.",
    };
  }

  const funnel = result.requiredFunnel;
  const prospectsPerRep = safeDivide(funnel.prospects, teamSize);
  const bookedMeetingsPerRep = safeDivide(funnel.bookedMeetings, teamSize);
  const attendedMeetingsPerRep = safeDivide(funnel.attendedMeetings, teamSize);
  const qualifiedOpportunitiesPerRep = safeDivide(funnel.qualifiedOpportunities, teamSize);

  if (reportedCapacityPerRep === null || reportedCapacityPerRep <= 0) {
    return {
      teamSize,
      prospectsPerRep,
      bookedMeetingsPerRep,
      attendedMeetingsPerRep,
      qualifiedOpportunitiesPerRep,
      reportedCapacityPerRep,
      additionalCapacityNeeded: null,
      requiredTeamSizeAtSuppliedProductivity: null,
      status: "AVAILABLE",
      reason:
        "Per-rep workload calculated. Supply repCapacityPerPeriod (> 0) to evaluate capacity shortfall and required team size.",
    };
  }

  const totalSuppliedCapacity = teamSize * reportedCapacityPerRep;
  const additionalCapacityNeeded = Math.max(0, funnel.bookedMeetings - totalSuppliedCapacity);
  const requiredTeamSizeAtSuppliedProductivity =
    funnel.bookedMeetings === 0 ? 0 : ceilActivity(funnel.bookedMeetings / reportedCapacityPerRep);

  return {
    teamSize,
    prospectsPerRep,
    bookedMeetingsPerRep,
    attendedMeetingsPerRep,
    qualifiedOpportunitiesPerRep,
    reportedCapacityPerRep,
    additionalCapacityNeeded,
    requiredTeamSizeAtSuppliedProductivity,
    status: "AVAILABLE",
  };
}
```

### `src/lib/calculator/sales-cycle.ts`

```ts
import { PLANNING_HORIZON_DAYS } from "./constants";
import type { CalculatorInput, SalesCycleAnalysis } from "@/types/calculator";

/**
 * Analyzes whether the user's average sales cycle length fits within the
 * selected planning horizon, while distinguishing in-period revenue targets
 * from pipeline-generation targets.
 */
export function analyzeSalesCycle(input: CalculatorInput): SalesCycleAnalysis {
  const planningHorizonDays = PLANNING_HORIZON_DAYS[input.planningPeriod];
  const rawCycleDays = input.businessContext?.salesCycleDays;

  const baseDistinctions = [
    `Reporting period (${planningHorizonDays} days for ${input.planningPeriod} planning) vs. sales cycle duration: newly contacted prospects and booked meetings require the full sales cycle to progress to closed-won, so not every prospect contacted in this period can close within the same period.`,
    "Expected revenue vs. new activity: existing qualified opportunities already in pipeline drive near-term expected revenue within the current period, whereas newly sourced activity primarily builds pipeline for future periods when the sales cycle approaches or exceeds the reporting period.",
    "Revenue targets measure closed-won or recognized value within the period; pipeline-generation targets measure new meetings and qualified opportunities created during the period.",
    "Average sales cycle length is a planning indicator only and cannot predict precise close dates for individual deals.",
  ];

  if (
    rawCycleDays === undefined ||
    rawCycleDays === null ||
    !Number.isFinite(rawCycleDays) ||
    rawCycleDays <= 0
  ) {
    return {
      salesCycleDays: null,
      planningHorizonDays,
      exceedsHorizon: false,
      status: "UNAVAILABLE",
      warning:
        "Average sales cycle length was not provided; timing feasibility within the planning horizon cannot be evaluated.",
      distinctions: baseDistinctions,
    };
  }

  const exceedsHorizon = rawCycleDays > planningHorizonDays;

  return {
    salesCycleDays: rawCycleDays,
    planningHorizonDays,
    exceedsHorizon,
    status: "AVAILABLE",
    warning: exceedsHorizon
      ? `Average sales cycle (${rawCycleDays} days) exceeds the ${planningHorizonDays}-day ${input.planningPeriod} planning horizon. Newly generated pipeline in this period is unlikely to close before the period ends; in-period revenue depends primarily on existing pipeline.`
      : undefined,
    distinctions: baseDistinctions,
  };
}
```

### `src/lib/calculator/scenarios.ts`

```ts
import { ceilActivity, percentageToDecimal } from "./conversions";
import { calculateBothModes } from "./funnel";
import type {
  CalculatorInput,
  CalculatorResult,
  ConversionAssumptions,
  ForwardModeledOutcomes,
  ScenarioComparisonResult,
  ScenarioDelta,
  ScenarioOverrides,
  ScenarioType,
} from "@/types/calculator";

export interface ScenarioDefinition {
  id: string;
  type: ScenarioType;
  label: string;
  overrides: ScenarioOverrides;
}

function cloneInputWithOverrides(
  baseline: CalculatorInput,
  overrides: ScenarioOverrides
): CalculatorInput {
  const modifiedAssumptions: ConversionAssumptions = {
    contactToBookingRate:
      overrides.assumptions?.contactToBookingRate ?? baseline.assumptions.contactToBookingRate,
    meetingAttendanceRate:
      overrides.assumptions?.meetingAttendanceRate ?? baseline.assumptions.meetingAttendanceRate,
    qualificationRate:
      overrides.assumptions?.qualificationRate ?? baseline.assumptions.qualificationRate,
    opportunityWinRate:
      overrides.assumptions?.opportunityWinRate ?? baseline.assumptions.opportunityWinRate,
  };

  return {
    ...baseline,
    averageDealValue: overrides.averageDealValue ?? baseline.averageDealValue,
    assumptions: modifiedAssumptions,
    currentActivity: baseline.currentActivity ? { ...baseline.currentActivity } : undefined,
    extendedActivity: baseline.extendedActivity ? { ...baseline.extendedActivity } : undefined,
    economics:
      overrides.acquisitionBudget !== undefined
        ? {
            ...(baseline.economics ?? {}),
            acquisitionSpend: overrides.acquisitionBudget,
          }
        : baseline.economics
          ? { ...baseline.economics }
          : undefined,
    businessContext: baseline.businessContext
      ? {
          ...baseline.businessContext,
          targetAssumptions: baseline.businessContext.targetAssumptions
            ? { ...baseline.businessContext.targetAssumptions }
            : undefined,
        }
      : undefined,
  };
}

function computeDelta(
  baselineResult: CalculatorResult,
  modifiedResult: CalculatorResult
): ScenarioDelta {
  const baseFunnel = baselineResult.requiredFunnel;
  const modFunnel = modifiedResult.requiredFunnel;

  const bookedMeetingsReductionPct =
    baseFunnel.bookedMeetings > 0
      ? Math.round(
          ((baseFunnel.bookedMeetings - modFunnel.bookedMeetings) / baseFunnel.bookedMeetings) *
            10000
        ) / 100
      : null;

  return {
    dealsDelta: modFunnel.wonDeals - baseFunnel.wonDeals,
    qualifiedOpportunitiesDelta:
      modFunnel.qualifiedOpportunities - baseFunnel.qualifiedOpportunities,
    attendedMeetingsDelta: modFunnel.attendedMeetings - baseFunnel.attendedMeetings,
    bookedMeetingsDelta: modFunnel.bookedMeetings - baseFunnel.bookedMeetings,
    prospectsDelta: modFunnel.prospects - baseFunnel.prospects,
    bookedMeetingsReductionPct,
    pipelineValueDelta:
      modifiedResult.nominalQualifiedPipelineValue - baselineResult.nominalQualifiedPipelineValue,
    revenueGapDelta: modifiedResult.revenueGap - baselineResult.revenueGap,
  };
}

function computeForwardModeledOutcomes(
  modifiedInput: CalculatorInput,
  overrides: ScenarioOverrides
): ForwardModeledOutcomes | undefined {
  const hasProspectCap =
    overrides.prospectsCapacity !== undefined &&
    Number.isFinite(overrides.prospectsCapacity) &&
    overrides.prospectsCapacity >= 0;
  const hasMeetingCap =
    overrides.meetingCapacity !== undefined &&
    Number.isFinite(overrides.meetingCapacity) &&
    overrides.meetingCapacity >= 0;

  if (!hasProspectCap && !hasMeetingCap) {
    return undefined;
  }

  const bookingRate = percentageToDecimal(modifiedInput.assumptions.contactToBookingRate);
  const attendanceRate = percentageToDecimal(modifiedInput.assumptions.meetingAttendanceRate);
  const qualificationRate = percentageToDecimal(modifiedInput.assumptions.qualificationRate);
  const winRate = percentageToDecimal(modifiedInput.assumptions.opportunityWinRate);

  const expectedBookedMeetings = hasProspectCap
    ? Math.floor((overrides.prospectsCapacity as number) * bookingRate)
    : Math.floor(overrides.meetingCapacity as number);

  const expectedAttendedMeetings = Math.floor(expectedBookedMeetings * attendanceRate);
  const expectedQualifiedOpportunities = Math.floor(expectedAttendedMeetings * qualificationRate);
  const expectedDeals = Math.floor(expectedQualifiedOpportunities * winRate);
  const expectedRevenue = expectedDeals * modifiedInput.averageDealValue;

  return {
    expectedBookedMeetings,
    expectedAttendedMeetings,
    expectedQualifiedOpportunities,
    expectedDeals,
    expectedRevenue,
    disclaimer:
      "Forward-modeled outcomes are mathematical estimates derived by applying your conversion assumptions to the modeled outreach or meeting volume; they are not guaranteed pipeline or revenue results.",
  };
}

/**
 * Simulates a single scenario against an immutable baseline CalculatorInput.
 */
export function simulateScenario(
  baseline: CalculatorInput,
  params: ScenarioDefinition
): ScenarioComparisonResult {
  const modifiedInput = cloneInputWithOverrides(baseline, params.overrides);

  const baselineResults = calculateBothModes(baseline);
  const modifiedResults = calculateBothModes(modifiedInput);

  const activeBaseline =
    baseline.mode === "gap" ? baselineResults.incrementalGap : baselineResults.totalTarget;
  const activeModified =
    baseline.mode === "gap" ? modifiedResults.incrementalGap : modifiedResults.totalTarget;

  const warnings: string[] = [];
  if (modifiedResults.totalTarget.status !== "VALID") {
    warnings.push(
      modifiedResults.totalTarget.statusReason ??
        "Total target calculation is not valid under these scenario assumptions."
    );
  }
  if (modifiedResults.incrementalGap.status !== "VALID") {
    warnings.push(
      modifiedResults.incrementalGap.statusReason ??
        "Incremental gap calculation is not valid under these scenario assumptions."
    );
  }

  const forwardModeledOutcomes = computeForwardModeledOutcomes(modifiedInput, params.overrides);

  if (params.type === "INCREASED_OUTREACH" && !forwardModeledOutcomes) {
    warnings.push(
      "No prospectsCapacity or meetingCapacity override was supplied for outreach forward modeling."
    );
  }

  if (
    params.type === "IMPROVED_CONVERSION" ||
    (params.type === "CUSTOM" && params.overrides.assumptions !== undefined)
  ) {
    warnings.push(
      "Improved conversion rates are modeled planning assumptions, not guaranteed operational outcomes."
    );
  }

  if (
    params.type === "IMPROVED_DEAL_VALUE" &&
    params.overrides.averageDealValue !== undefined &&
    ceilActivity(params.overrides.averageDealValue) <= 0
  ) {
    warnings.push("Average deal value must be positive for valid modeling.");
  }

  return {
    id: params.id,
    type: params.type,
    label: params.label,
    originalAssumptions: { ...baseline.assumptions },
    modifiedAssumptions: { ...modifiedInput.assumptions },
    totalTargetResult: modifiedResults.totalTarget,
    incrementalGapResult: modifiedResults.incrementalGap,
    forwardModeledOutcomes,
    deltaFromBaseline:
      params.type === "BASELINE" ? null : computeDelta(activeBaseline, activeModified),
    warnings,
  };
}

/**
 * Simulates multiple scenarios against an immutable baseline CalculatorInput.
 */
export function simulateScenarios(
  baseline: CalculatorInput,
  scenarios: ScenarioDefinition[]
): ScenarioComparisonResult[] {
  return scenarios.map((scenario) => simulateScenario(baseline, scenario));
}

/**
 * Returns a clean baseline ScenarioComparisonResult without mutating baseline.
 */
export function resetScenario(baseline: CalculatorInput): ScenarioComparisonResult {
  return simulateScenario(baseline, {
    id: "baseline",
    type: "BASELINE",
    label: "Baseline",
    overrides: {},
  });
}
```

### `src/lib/calculator/diagnostics.ts`

```ts
import {
  DIAGNOSTIC_CATEGORIES,
  type CalculatorInput,
  type CalculatorResult,
  type CapacityResult,
  type ConversionAssumptions,
  type DiagnosticCategory,
  type DiagnosticSeverity,
  type SalesCycleAnalysis,
  type SalesDiagnostic,
  type StageComparison,
} from "@/types/calculator";
import type { RequirementCategory } from "@/types/requirements";

export interface DiagnosticsInput {
  input: CalculatorInput;
  result: CalculatorResult;
  comparison: StageComparison[];
  capacity: CapacityResult;
  salesCycle: SalesCycleAnalysis;
}

const SEVERITY_ORDER: Record<DiagnosticSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const CATEGORY_ORDER: Record<DiagnosticCategory, number> = Object.fromEntries(
  DIAGNOSTIC_CATEGORIES.map((category, index) => [category, index])
) as Record<DiagnosticCategory, number>;

interface ConversionCheckSpec {
  rateKey: keyof ConversionAssumptions;
  category: DiagnosticCategory;
  id: string;
  label: string;
  suggestedRequirementCategory: RequirementCategory;
  recommendedAction: string;
}

const CONVERSION_CHECKS: ConversionCheckSpec[] = [
  {
    rateKey: "contactToBookingRate",
    category: "BOOKING_CONVERSION_GAP",
    id: "diag-booking-conversion-gap",
    label: "Contact-to-booking conversion rate",
    suggestedRequirementCategory: "Lead generation",
    recommendedAction:
      "Review outreach messaging, targeting criteria, and follow-up cadence against your target booking rate.",
  },
  {
    rateKey: "meetingAttendanceRate",
    category: "ATTENDANCE_CONVERSION_GAP",
    id: "diag-attendance-conversion-gap",
    label: "Meeting attendance rate",
    suggestedRequirementCategory: "Qualified meeting generation",
    recommendedAction:
      "Strengthen pre-meeting reminders, calendar confirmation workflows, and agenda clarity to reduce no-shows.",
  },
  {
    rateKey: "qualificationRate",
    category: "QUALIFICATION_CONVERSION_GAP",
    id: "diag-qualification-conversion-gap",
    label: "Meeting-to-qualified-opportunity rate",
    suggestedRequirementCategory: "Customer acquisition",
    recommendedAction:
      "Tighten ICP qualification criteria before booking and standardize discovery call qualification.",
  },
  {
    rateKey: "opportunityWinRate",
    category: "OPPORTUNITY_WIN_RATE_GAP",
    id: "diag-opportunity-win-rate-gap",
    label: "Opportunity win rate",
    suggestedRequirementCategory: "Business consulting",
    recommendedAction:
      "Audit late-stage deal loss reasons, proposal positioning, and stakeholder alignment to close the win-rate gap.",
  },
];

function checkTargetAchieved(result: CalculatorResult): SalesDiagnostic | null {
  if (result.status !== "VALID" || result.mode !== "gap") {
    return null;
  }
  if (result.revenueGap > 0) {
    return null;
  }

  return {
    id: "diag-target-already-achieved",
    category: "TARGET_ALREADY_ACHIEVED",
    severity: "info",
    title: "Revenue target already covered by expected revenue",
    explanation:
      "Current expected revenue meets or exceeds the target revenue for this planning period, leaving zero incremental revenue gap.",
    supportingEvidence: [
      `Modeled revenue gap: ${result.currency} 0`,
      `Attainment percentage: ${result.attainmentPercentage !== null ? `${result.attainmentPercentage.toFixed(1)}%` : "100%+"}`,
    ],
    recommendedAction:
      "Maintain existing pipeline hygiene and focus on protecting expected close rates and building pipeline for the next period.",
    dataLimitations: [
      "Expected revenue is user-supplied and assumes current pipeline closes as anticipated.",
    ],
  };
}

function checkInsufficientData(params: DiagnosticsInput): SalesDiagnostic | null {
  const { input, result, comparison, capacity, salesCycle } = params;
  const missingItems: string[] = [];

  if (result.status !== "VALID") {
    missingItems.push(
      result.statusReason ?? "Core funnel calculation is unavailable or impossible."
    );
  }
  if (!input.businessContext?.currentComparisonConfirmed) {
    missingItems.push(
      "Observed performance bottlenecks cannot yet be established: current activity comparison is unconfirmed."
    );
  } else if (comparison.every((c) => c.status !== "AVAILABLE")) {
    missingItems.push(
      "Observed performance bottlenecks cannot yet be established: no confirmed current activity counts were provided."
    );
  }
  if (capacity.status !== "AVAILABLE") {
    missingItems.push(capacity.reason ?? "Sales team size or rep capacity was not supplied.");
  }
  if (salesCycle.status !== "AVAILABLE") {
    missingItems.push("Average sales cycle days were not supplied for timing feasibility.");
  }
  if (!input.businessContext?.targetAssumptions) {
    missingItems.push(
      "No explicit target conversion assumptions were supplied; conversion-rate gaps are not inferred from external benchmarks (use Scenarios for hypothetical modeled improvement opportunities)."
    );
  }

  if (missingItems.length === 0) {
    return null;
  }

  return {
    id: "diag-insufficient-data",
    category: "INSUFFICIENT_DATA",
    severity: result.status !== "VALID" ? "warning" : "info",
    title: "Additional context needed for full funnel diagnostics",
    explanation:
      "Observed performance bottlenecks cannot be fully established when comparable current activity counts, cohort confirmation, or target assumptions are missing.",
    supportingEvidence: missingItems,
    baselineOrComparison: "Data Readiness / Limitation",
    recommendedAction:
      "Provide confirmed current activity counts, team capacity, sales cycle length, and your own target conversion rates to isolate observed bottlenecks, or explore hypothetical sensitivity in Scenarios.",
    dataLimitations: [
      "JAS Funnel never fabricates industry benchmarks or missing operational metrics, and never labels a stage rate as poor merely because its percentage is lower than another stage's percentage.",
    ],
  };
}

function checkVolumeShortfalls(
  comparison: StageComparison[],
  input: CalculatorInput
): SalesDiagnostic[] {
  if (!input.businessContext?.currentComparisonConfirmed) {
    return [];
  }

  const findings: SalesDiagnostic[] = [];

  const prospectsStage = comparison.find((s) => s.stage === "prospects");
  if (
    prospectsStage &&
    prospectsStage.status === "AVAILABLE" &&
    (prospectsStage.additionalNeeded ?? 0) > 0
  ) {
    const pct = prospectsStage.achievementPercentage;
    findings.push({
      id: "diag-insufficient-prospect-volume",
      category: "INSUFFICIENT_PROSPECT_VOLUME",
      severity: pct !== null && pct < 50 ? "critical" : "warning",
      title: "Confirmed prospect volume is below required funnel volume",
      explanation:
        "Confirmed current prospect outreach is lower than the prospect volume required to sustain your target funnel.",
      supportingEvidence: [
        `Current prospects: ${prospectsStage.current ?? 0}`,
        `Required prospects: ${prospectsStage.required}`,
        `Additional prospects needed: ${prospectsStage.additionalNeeded ?? 0}`,
      ],
      baselineOrComparison:
        pct !== null
          ? `Observed Performance Bottleneck — ${pct.toFixed(1)}% of required prospect volume`
          : "Observed Performance Bottleneck",
      recommendedAction:
        "Expand qualified prospect sourcing or improve contact-to-booking conversion to reduce required outreach volume.",
      dataLimitations: ["Comparison relies on user-confirmed current prospect activity."],
      suggestedRequirementCategory: "Lead generation",
    });
  }

  const bookedStage = comparison.find((s) => s.stage === "bookedMeetings");
  const attendedStage = comparison.find((s) => s.stage === "attendedMeetings");
  const meetingShortfalls = [bookedStage, attendedStage].filter((s): s is StageComparison =>
    Boolean(s && s.status === "AVAILABLE" && (s.additionalNeeded ?? 0) > 0)
  );

  if (meetingShortfalls.length > 0) {
    const primary = meetingShortfalls[0]!;
    const minAchievement = meetingShortfalls.reduce<number | null>((min, item) => {
      if (item.achievementPercentage === null) return min;
      if (min === null) return item.achievementPercentage;
      return Math.min(min, item.achievementPercentage);
    }, null);

    findings.push({
      id: "diag-insufficient-meeting-volume",
      category: "INSUFFICIENT_MEETING_VOLUME",
      severity: minAchievement !== null && minAchievement < 50 ? "critical" : "warning",
      title: "Confirmed meeting volume is below required funnel volume",
      explanation:
        "Confirmed booked or attended meetings fall short of the meeting volume needed to generate target qualified opportunities.",
      supportingEvidence: meetingShortfalls.map(
        (s) =>
          `${s.label}: ${s.current ?? 0} current vs. ${s.required} required (${s.additionalNeeded ?? 0} additional needed)`
      ),
      baselineOrComparison:
        primary.achievementPercentage !== null
          ? `Observed Performance Bottleneck — ${primary.achievementPercentage.toFixed(1)}% of required ${primary.label.toLowerCase()}`
          : "Observed Performance Bottleneck",
      recommendedAction:
        "Increase booked meeting output or improve attendance and qualification rates so fewer meetings are required.",
      dataLimitations: ["Comparison relies on user-confirmed meeting counts."],
      suggestedRequirementCategory: "Qualified meeting generation",
    });
  }

  return findings;
}

function checkConversionGaps(input: CalculatorInput): SalesDiagnostic[] {
  const targetAssumptions = input.businessContext?.targetAssumptions;
  if (!targetAssumptions) {
    return [];
  }

  const findings: SalesDiagnostic[] = [];

  for (const spec of CONVERSION_CHECKS) {
    const targetRate = targetAssumptions[spec.rateKey];
    if (targetRate === undefined || targetRate === null || !Number.isFinite(targetRate)) {
      continue;
    }

    const currentRate = input.assumptions[spec.rateKey];
    const pointGap = targetRate - currentRate;
    if (pointGap <= 0) {
      continue;
    }

    const relativeGapPct = targetRate > 0 ? (pointGap / targetRate) * 100 : 0;
    const severity: DiagnosticSeverity =
      pointGap >= 15 || relativeGapPct >= 30 ? "critical" : "warning";

    const isObservedCohort = input.businessContext?.historicalCohortConfirmed === true;
    const distinctionPrefix = isObservedCohort
      ? "Observed Performance Bottleneck"
      : "Modeled Improvement Opportunity";

    findings.push({
      id: spec.id,
      category: spec.category,
      severity,
      title: `${spec.label} is below your target assumption`,
      explanation: `Your ${isObservedCohort ? "confirmed" : "modeled"} ${spec.label.toLowerCase()} (${currentRate}%) is ${pointGap.toFixed(1)} percentage points below your explicitly supplied target (${targetRate}%).`,
      supportingEvidence: [
        `Current assumption: ${currentRate}%`,
        `User-supplied target assumption: ${targetRate}%`,
        `Gap: ${pointGap.toFixed(1)} percentage points`,
      ],
      baselineOrComparison: `${distinctionPrefix} — Current ${currentRate}% vs. user target ${targetRate}%`,
      recommendedAction: spec.recommendedAction,
      dataLimitations: [
        "Evaluated strictly against your user-supplied targetAssumptions; no external industry benchmarks were used, and lower percentage rates are never judged poor in isolation.",
      ],
      suggestedRequirementCategory: spec.suggestedRequirementCategory,
    });
  }

  return findings;
}

function checkDealValuePressure(
  input: CalculatorInput,
  result: CalculatorResult
): SalesDiagnostic | null {
  if (result.status !== "VALID" || result.relevantRevenue <= 0 || input.averageDealValue <= 0) {
    return null;
  }

  const wonDeals = result.requiredFunnel.wonDeals;
  const dealShareOfTarget = input.averageDealValue / result.relevantRevenue;

  if (wonDeals < 20 || dealShareOfTarget >= 0.05) {
    return null;
  }

  return {
    id: "diag-low-deal-value",
    category: "LOW_DEAL_VALUE_RELATIVE_TO_TARGET",
    severity: "warning",
    title: "High deal volume required relative to average deal value",
    explanation: `At the current average deal value, achieving the modeled revenue requires ${wonDeals} closed deals in a single ${input.planningPeriod} period, creating substantial top-of-funnel volume pressure.`,
    supportingEvidence: [
      `Required closed deals: ${wonDeals}`,
      `Each deal represents ${(dealShareOfTarget * 100).toFixed(1)}% of relevant target revenue`,
      `Required prospects: ${result.requiredFunnel.prospects}`,
    ],
    recommendedAction:
      "Evaluate multi-year contracts, packaging/upsell tiers, or higher-ACV segments to reduce required deal count.",
    dataLimitations: ["Assumes uniform average deal value across all closed deals."],
    suggestedRequirementCategory: "Customer acquisition",
  };
}

function checkCapacityConstraint(capacity: CapacityResult): SalesDiagnostic | null {
  if (capacity.status !== "AVAILABLE") {
    return null;
  }

  const additionalNeeded = capacity.additionalCapacityNeeded ?? 0;
  const teamOver =
    capacity.requiredTeamSizeAtSuppliedProductivity !== null &&
    capacity.teamSize !== null &&
    capacity.requiredTeamSizeAtSuppliedProductivity > capacity.teamSize;

  if (additionalNeeded <= 0 && !teamOver) {
    return null;
  }

  const isCritical =
    capacity.requiredTeamSizeAtSuppliedProductivity !== null &&
    capacity.teamSize !== null &&
    capacity.teamSize > 0 &&
    capacity.requiredTeamSizeAtSuppliedProductivity >= capacity.teamSize * 1.5;

  const evidence: string[] = [];
  if (capacity.teamSize !== null) {
    evidence.push(`Current team size: ${capacity.teamSize}`);
  }
  if (capacity.requiredTeamSizeAtSuppliedProductivity !== null) {
    evidence.push(
      `Estimated team size needed at supplied productivity: ${capacity.requiredTeamSizeAtSuppliedProductivity}`
    );
  }
  if (additionalNeeded > 0) {
    evidence.push(`Additional capacity needed: ${additionalNeeded}`);
  }

  return {
    id: "diag-capacity-constraint",
    category: "CAPACITY_CONSTRAINT",
    severity: isCritical ? "critical" : "warning",
    title: "Required funnel activity exceeds reported team capacity",
    explanation:
      "The required outreach or meeting load exceeds the capacity implied by your supplied team size and per-rep productivity.",
    supportingEvidence: evidence,
    recommendedAction:
      "Improve conversion rates to lower required activity, automate workflow bottlenecks, or add selling capacity.",
    dataLimitations: [
      "Capacity estimate is derived strictly from user-supplied team size and per-rep capacity.",
    ],
    suggestedRequirementCategory: "Recruitment",
  };
}

function checkSalesCycleRisk(salesCycle: SalesCycleAnalysis): SalesDiagnostic | null {
  if (salesCycle.status !== "AVAILABLE" || !salesCycle.exceedsHorizon) {
    return null;
  }

  return {
    id: "diag-sales-cycle-timing-risk",
    category: "SALES_CYCLE_TIMING_RISK",
    severity: "warning",
    title: "Average sales cycle exceeds the planning horizon",
    explanation:
      salesCycle.warning ??
      `Reported sales cycle (${salesCycle.salesCycleDays} days) is longer than the ${salesCycle.planningHorizonDays}-day planning horizon.`,
    supportingEvidence: [
      `Average sales cycle: ${salesCycle.salesCycleDays} days`,
      `Planning horizon: ${salesCycle.planningHorizonDays} days`,
    ],
    recommendedAction:
      "Separate in-period revenue closing (from existing pipeline) from pipeline-generation targets for future periods.",
    dataLimitations: [
      "Average cycle length does not predict exact close dates for individual deals.",
    ],
    suggestedRequirementCategory: "Business consulting",
  };
}

/**
 * Generates deterministic, non-invented sales diagnostics from funnel,
 * comparison, capacity, and sales-cycle analyses.
 */
export function generateDiagnostics(params: DiagnosticsInput): SalesDiagnostic[] {
  const diagnostics: SalesDiagnostic[] = [];

  const targetAchieved = checkTargetAchieved(params.result);
  if (targetAchieved) {
    diagnostics.push(targetAchieved);
  }

  diagnostics.push(...checkVolumeShortfalls(params.comparison, params.input));
  diagnostics.push(...checkConversionGaps(params.input));

  const dealValueDiag = checkDealValuePressure(params.input, params.result);
  if (dealValueDiag) {
    diagnostics.push(dealValueDiag);
  }

  const capacityDiag = checkCapacityConstraint(params.capacity);
  if (capacityDiag) {
    diagnostics.push(capacityDiag);
  }

  const cycleDiag = checkSalesCycleRisk(params.salesCycle);
  if (cycleDiag) {
    diagnostics.push(cycleDiag);
  }

  const insufficientData = checkInsufficientData(params);
  if (insufficientData) {
    diagnostics.push(insufficientData);
  }

  return diagnostics.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
  });
}
```

### `src/lib/calculator/action-plan.ts`

```ts
import type {
  ActionPlanItem,
  CalculatorResult,
  DiagnosticCategory,
  DiagnosticSeverity,
  SalesDiagnostic,
} from "@/types/calculator";
import { formatCurrency, formatInteger } from "./formatters";

const SEVERITY_RANK: Record<DiagnosticSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const CATEGORY_IMPACT_RANK: Record<DiagnosticCategory, number> = {
  CAPACITY_CONSTRAINT: 1,
  QUALIFICATION_CONVERSION_GAP: 2,
  OPPORTUNITY_WIN_RATE_GAP: 3,
  BOOKING_CONVERSION_GAP: 4,
  ATTENDANCE_CONVERSION_GAP: 5,
  INSUFFICIENT_MEETING_VOLUME: 6,
  INSUFFICIENT_PROSPECT_VOLUME: 7,
  LOW_DEAL_VALUE_RELATIVE_TO_TARGET: 8,
  SALES_CYCLE_TIMING_RISK: 9,
  INSUFFICIENT_DATA: 10,
  TARGET_ALREADY_ACHIEVED: 11,
};

const ACTION_TITLES: Record<DiagnosticCategory, string> = {
  CAPACITY_CONSTRAINT: "Rebalance team capacity or reduce activity load",
  QUALIFICATION_CONVERSION_GAP: "Improve meeting-to-qualified-opportunity conversion",
  OPPORTUNITY_WIN_RATE_GAP: "Strengthen late-stage opportunity win rate",
  BOOKING_CONVERSION_GAP: "Optimize outreach-to-booking conversion",
  ATTENDANCE_CONVERSION_GAP: "Reduce meeting no-shows and improve attendance",
  INSUFFICIENT_MEETING_VOLUME: "Close the booked and attended meeting gap",
  INSUFFICIENT_PROSPECT_VOLUME: "Expand qualified top-of-funnel prospect volume",
  LOW_DEAL_VALUE_RELATIVE_TO_TARGET: "Evaluate deal packaging or higher-ACV segments",
  SALES_CYCLE_TIMING_RISK: "Separate in-period closing from future pipeline generation",
  INSUFFICIENT_DATA: "Confirm baseline activity and operational context",
  TARGET_ALREADY_ACHIEVED: "Protect expected closes and build next-period pipeline",
};

function buildActivityGuidance(result: CalculatorResult): string {
  if (result.status !== "VALID") {
    return "";
  }
  if (result.mode === "gap" && result.revenueGap <= 0) {
    return `Current expected revenue (${formatCurrency(result.currentExpectedRevenue, result.currency)}) already covers your ${formatCurrency(result.targetRevenue, result.currency)} target, so 0 incremental booked meetings or prospects are required.`;
  }

  const booked = formatInteger(result.requiredFunnel.bookedMeetings);
  const prospects = formatInteger(result.requiredFunnel.prospects);
  const deals = formatInteger(result.requiredFunnel.wonDeals);

  if (result.mode === "gap") {
    return `To cover your remaining revenue gap (${formatCurrency(result.revenueGap, result.currency)}) under your selected assumptions, plan for approximately ${booked} booked meetings and ${prospects} contacted prospects (${deals} won deals).`;
  }

  return `To reach your ${formatCurrency(result.relevantRevenue, result.currency)} target under your selected assumptions, plan for approximately ${booked} booked meetings and ${prospects} contacted prospects (${deals} won deals).`;
}

function buildDynamicNextStep(diagnostic: SalesDiagnostic, result: CalculatorResult): string {
  const optionalJasNote = diagnostic.suggestedRequirementCategory
    ? ` (Optional: if you want external support, you may submit a "${diagnostic.suggestedRequirementCategory}" requirement to JAS.)`
    : "";

  if (diagnostic.category === "TARGET_ALREADY_ACHIEVED") {
    return `${diagnostic.recommendedAction} ${buildActivityGuidance(result)}`.trim();
  }

  if (result.status !== "VALID") {
    return `${diagnostic.recommendedAction}${optionalJasNote}`;
  }

  const booked = formatInteger(result.requiredFunnel.bookedMeetings);
  const prospects = formatInteger(result.requiredFunnel.prospects);
  const opps = formatInteger(result.requiredFunnel.qualifiedOpportunities);

  switch (diagnostic.category) {
    case "INSUFFICIENT_PROSPECT_VOLUME":
    case "INSUFFICIENT_MEETING_VOLUME":
    case "LOW_DEAL_VALUE_RELATIVE_TO_TARGET":
      return `${diagnostic.recommendedAction} ${buildActivityGuidance(result)}${optionalJasNote}`;
    case "CAPACITY_CONSTRAINT":
      return `${diagnostic.recommendedAction} Current plan requires ${booked} booked meetings and ${prospects} contacted prospects.${optionalJasNote}`;
    case "SALES_CYCLE_TIMING_RISK":
      return `${diagnostic.recommendedAction} Focus near-term execution on closing existing pipeline while generating ${opps} qualified opportunities (${booked} booked meetings) for upcoming periods.${optionalJasNote}`;
    case "INSUFFICIENT_DATA":
      return `${diagnostic.recommendedAction} ${buildActivityGuidance(result)}${optionalJasNote}`.trim();
    default:
      return `${diagnostic.recommendedAction}${optionalJasNote}`;
  }
}

function buildPotentialBenefit(
  diagnostic: SalesDiagnostic,
  result: CalculatorResult
): string | undefined {
  if (diagnostic.category === "TARGET_ALREADY_ACHIEVED") {
    return undefined;
  }
  if (diagnostic.category === "INSUFFICIENT_DATA") {
    return "Enables stage-by-stage bottleneck isolation without guesswork.";
  }
  if (result.status !== "VALID") {
    return undefined;
  }
  if (
    diagnostic.category === "QUALIFICATION_CONVERSION_GAP" ||
    diagnostic.category === "BOOKING_CONVERSION_GAP" ||
    diagnostic.category === "ATTENDANCE_CONVERSION_GAP"
  ) {
    return `Improving conversion efficiency reduces the ${formatInteger(result.requiredFunnel.prospects)} prospects and ${formatInteger(result.requiredFunnel.bookedMeetings)} booked meetings currently required.`;
  }
  if (diagnostic.category === "OPPORTUNITY_WIN_RATE_GAP") {
    return `Raising win rate lowers the ${formatInteger(result.requiredFunnel.qualifiedOpportunities)} qualified opportunities needed for ${formatInteger(result.requiredFunnel.wonDeals)} won deals.`;
  }
  return undefined;
}

/**
 * Generates a deterministic, prioritized action plan from diagnostic findings.
 * Every quantity originates dynamically from the active engine result.
 * Any external JAS assistance is strictly optional.
 */
export function generateActionPlan(
  diagnostics: SalesDiagnostic[],
  result: CalculatorResult
): ActionPlanItem[] {
  const sorted = [...diagnostics].sort((a, b) => {
    const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return CATEGORY_IMPACT_RANK[a.category] - CATEGORY_IMPACT_RANK[b.category];
  });

  return sorted.map((diagnostic, index) => {
    const numericalEvidence =
      diagnostic.supportingEvidence.length > 0
        ? diagnostic.supportingEvidence.join("; ")
        : `Required funnel: ${formatInteger(result.requiredFunnel.wonDeals)} deals from ${formatInteger(result.requiredFunnel.bookedMeetings)} booked meetings (${formatInteger(result.requiredFunnel.prospects)} prospects)`;

    return {
      priority: index + 1,
      title: ACTION_TITLES[diagnostic.category],
      explanation: diagnostic.explanation,
      relatedDiagnosticId: diagnostic.id,
      numericalEvidence,
      suggestedNextStep: buildDynamicNextStep(diagnostic, result),
      potentialModeledBenefit: buildPotentialBenefit(diagnostic, result),
    };
  });
}
```

### `src/lib/calculator/engine.ts`

```ts
import type { CalculatorInput, FullCalculatorAnalysis } from "@/types/calculator";
import { generateActionPlan } from "./action-plan";
import { calculateSalesCapacity } from "./capacity";
import { compareCurrentVsRequired } from "./comparison";
import { generateDiagnostics } from "./diagnostics";
import { calculateSalesEconomics } from "./economics";
import { calculateBothModes } from "./funnel";
import { calculateHistoricalAnalytics } from "./historical";
import { calculateRevenueSummary } from "./revenue";
import { analyzeSalesCycle } from "./sales-cycle";

/**
 * Orchestrates the complete pure-TypeScript funnel analysis for a validated
 * `CalculatorInput`, returning both planning modes, historical analytics,
 * stage comparison, economics, capacity, sales-cycle timing, diagnostics,
 * and a deterministic prioritized action plan.
 */
export function analyzeFunnel(input: CalculatorInput): FullCalculatorAnalysis {
  const revenueSummary = calculateRevenueSummary(input);
  const { totalTarget, incrementalGap } = calculateBothModes(input);
  const primaryResult = input.mode === "gap" ? incrementalGap : totalTarget;

  const historical = calculateHistoricalAnalytics(input);
  const comparison = compareCurrentVsRequired(input, primaryResult.requiredFunnel);
  const economics = calculateSalesEconomics(input, primaryResult);
  const capacity = calculateSalesCapacity(input, primaryResult);
  const salesCycle = analyzeSalesCycle(input);
  const diagnostics = generateDiagnostics({
    input,
    result: primaryResult,
    comparison,
    capacity,
    salesCycle,
  });
  const actionPlan = generateActionPlan(diagnostics, primaryResult);

  return {
    revenueSummary,
    totalTarget,
    incrementalGap,
    historical,
    comparison,
    economics,
    capacity,
    salesCycle,
    diagnostics,
    actionPlan,
  };
}
```

### `src/lib/calculator/formatters.ts`

```ts
import type { Currency } from "@/types/calculator";

const CURRENCY_LOCALES: Record<Currency, string> = {
  USD: "en-US",
  INR: "en-IN",
  GBP: "en-GB",
  EUR: "en-IE",
};

/**
 * Formats a numeric monetary value for display using the specified currency.
 */
export function formatCurrency(
  value: number | null | undefined,
  currency: Currency,
  maximumFractionDigits = 0
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return new Intl.NumberFormat(CURRENCY_LOCALES[currency], {
    style: "currency",
    currency,
    maximumFractionDigits,
  }).format(value);
}

/**
 * Formats a percentage value (already on a 0–100 scale) for display.
 */
export function formatPercentage(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return `${value.toFixed(decimals)}%`;
}

/**
 * Formats an integer count with grouping separators.
 */
export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}
```
