# Complete Formula Catalogue & Numerical Methods Audit — JAS Funnel (`JAS-TOOL-001`)

- **Audited Repository:** `/Users/aryankaundilya/Downloads/JAS_Funnel-main`
- **Git Commit:** `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`
- **Scope:** All calculation modules under `src/lib/calculator/*`, types/validation in `src/types/calculator.ts` and `src/lib/validation/calculator.ts`, visualization transforms under `src/lib/visualization/*`, and UI-embedded calculation helpers observed in `src/components/calculator/ScenarioSimulatorPanel.tsx` and `src/components/visualizations/RevenueDonutChart.tsx`.
- **Methodology:** Static inspection of every formula in source code combined with independent execution checks in Node.js (IEEE-754 double precision) and boundary-condition analysis. Mathematical correctness (arithmetic fidelity to implemented definitions) is strictly separated from business/statistical validity.

---

## 1. Executive Summary & Classification Distribution

Across the calculation engine, validation/types, visualization data builders, and UI calculation helpers, **67 distinct formulas** were extracted and verified.

### Classification Summary (Exact 7 Allowed Categories)

| Classification | Count | Formula IDs |
| --- | ---: | --- |
| `Standard arithmetic identity` | 15 | `F-CONV-01`, `F-CONV-02`, `F-REV-01`, `F-REV-02`, `F-REV-03`, `F-FUN-01`, `F-FUN-09`, `F-COMP-01`, `F-COMP-02`, `F-COMP-03`, `F-SCEN-01`, `F-SCEN-02`, `F-VIS-04`, `F-VIS-08`, `F-VIS-10` |
| `Established sales-planning calculation` | 18 | `F-REV-04`, `F-REV-05`, `F-FUN-02`, `F-FUN-03`, `F-FUN-04`, `F-FUN-05`, `F-FUN-06`, `F-FUN-07`, `F-FUN-08`, `F-HIST-01`, `F-HIST-02`, `F-HIST-03`, `F-HIST-04`, `F-HIST-05`, `F-HIST-06`, `F-HIST-07`, `F-HIST-08`, `F-HIST-09` |
| `Established financial or unit-economics calculation` | 9 | `F-ECON-01`, `F-ECON-02`, `F-ECON-03`, `F-ECON-04`, `F-ECON-05`, `F-ECON-06`, `F-ECON-07`, `F-ECON-08`, `F-ECON-09` |
| `Statistical estimate` | 0 | *(None — the engine performs zero stochastic, Bayesian, variance, confidence-interval, or regression estimation; all forward/reverse funnel outputs are deterministic point estimates)* |
| `Deterministic planning heuristic` | 19 | `F-CONV-03`, `F-CAP-01`, `F-CAP-02`, `F-CAP-03`, `F-CAP-04`, `F-CYCLE-01`, `F-SCEN-03`, `F-SCEN-04`, `F-SCEN-05`, `F-SCEN-06`, `F-SCEN-07`, `F-FMT-01`, `F-VIS-01`, `F-VIS-02`, `F-VIS-03`, `F-VIS-05`, `F-VIS-06`, `F-VIS-07`, `F-VIS-09` |
| `JAS-specific business rule` | 6 | `F-SCEN-08`, `F-DIAG-01`, `F-DIAG-02`, `F-DIAG-03`, `F-DIAG-04`, `F-ACT-01` |
| `Unsupported or unverified assumption` | 0 | *(Note: while no standalone formula uses fabricated external constants/benchmarks, **5 structural modeling assumptions** inside existing formulas are unverified or internally inconsistent—see Section 2)* |

*(Note: While 0 standalone formulas invent external benchmark constants, several formulas embed unverified structural assumptions such as `revenueMeasurement` invariance, `repCapacityPerPeriod` unit ambiguity, `customerValueHorizonMonths` non-use, and `acquisitionSpend` numerator-denominator mismatch; these are flagged in Section 2 and under each affected formula's Business Limitations.)*

---

## 2. Critical Mathematical, Numerical & Statistical Findings

### 2.1 High-Severity Numerical & Logic Findings

1. **`ceilActivity` Sub-Epsilon Under-Rounding to Zero (`src/lib/calculator/conversions.ts:43-56`)**
   - `ceilActivity(value)` defines `epsilon = Math.max(1e-9, Math.abs(value) * 1e-14)` and returns `Math.floor(value)` whenever `value - Math.floor(value) <= epsilon`.
   - For any positive ratio $0 < x \le 10^{-9}$ (e.g., `relevantRevenue = 1`, `averageDealValue = 1e10` or `1e12`, both valid under `MAX_MONETARY_VALUE = 1e12`), $\lfloor x \rfloor = 0$ and $x - 0 \le 10^{-9}$, so `ceilActivity(x)` returns **`0`** instead of `1`.
   - Consequently, `wonDeals` becomes `0`, cascading to `qualifiedOpportunities = 0`, `attendedMeetings = 0`, `bookedMeetings = 0`, `prospects = 0`, and `nominalQualifiedPipelineValue = 0` even when `relevantRevenue > 0` and `status === "VALID"`.

2. **Underflow of Very Small Positive Rates in `percentageToDecimal` Causes Uncaught Throw (`src/lib/calculator/conversions.ts:15-21`, `src/lib/calculator/funnel.ts:82-85, 164-198`)**
   - `percentageToDecimal(pct)` rounds `(pct / 100).toFixed(12)`. Any positive rate $0 < \text{pct} < 5 \times 10^{-11}$ (for example `1e-11`, which passes `calculatorInputSchema` because `0 <= 1e-11 <= 100`) evaluates to `0`.
   - `findZeroConversionRates(input)` (`funnel.ts:48-64`) checks raw `input.assumptions.* <= 0` **before** checking the rounded decimals `rCb, rAtt, rQual, rWin`. Thus `findZeroConversionRates` returns `[]`, and line 195 executes `ceilActivity(wonDeals / 0)` = `ceilActivity(Infinity)`, which **throws** `CalculatorValidationError(UNSAFE_NUMBER)` instead of returning `status: "IMPOSSIBLE"`.

3. **Forward Modeling Uses Raw `Math.floor` Without IEEE-754 Epsilon Tolerance (`src/lib/calculator/scenarios.ts:113-119`)**
   - Reverse funnel calculation (`funnel.ts:194-198`) uses `ceilActivity` with epsilon tolerance (`1e-9` / `1e-14`), which correctly prevents IEEE-754 drift such as `21 / 0.35 = 60.00000000000001` from jumping to `61`.
   - In contrast, forward modeling (`scenarios.ts:113-119`) uses raw `Math.floor(n * rate)` with **no** epsilon guard. Independent Node verification confirms systematic off-by-one under-counting on exact integer multiples:
     - `100 * 0.29 = 28.999999999999996` $\implies$ `Math.floor` yields `28` (exact value is `29`).
     - `100 * 0.57 = 56.99999999999999` $\implies$ `Math.floor` yields `56` (exact value is `57`).
     - `50 * 0.58 = 28.999999999999996` $\implies$ `Math.floor` yields `28` (exact value is `29`).
     - `90 * 0.70 = 62.99999999999999` $\implies$ `Math.floor` yields `62` (exact value is `63`).

4. **Visualization Compatibility Bug on `gap` Mode (`src/lib/visualization/compatibility.ts:8-10`)**
   - `getPrimaryResult(analysis)` checks `analysis.totalTarget.mode === "gap" ? analysis.incrementalGap : analysis.totalTarget`.
   - Because `calculateBothModes(input)` (`funnel.ts:237`) sets `totalTarget` using `calculateFunnelForMode(input, "total")`, `analysis.totalTarget.mode` is **always** `"total"`. Hence `getPrimaryResult` never inspects `analysis.incrementalGap`, even when the user's active mode is `"gap"`.

5. **Pictorial Icon Scaling Non-Monotonicity (`src/lib/visualization/pictorial-data.ts:33-38`)**
   - `unitValue = Math.max(1, Math.ceil(exactValue / maxUnits))` causes `totalUnits` to jump discontinuously downward whenever `exactValue` crosses a multiple of `maxUnits` (e.g., for `maxUnits = 20`: `exactValue = 20` renders `20` icons at 1/icon, while `exactValue = 21` renders `11` icons at 2/icon; `exactValue = 40` renders `20` icons, while `exactValue = 41` renders `14` icons).

### 2.2 Domain-Specific Audit Summary

- **Revenue Calculations & Measurement Compatibility (`revenue.ts`, `funnel.ts`, `types/calculator.ts`):**
  - `revenueGap`, `revenueSurplus`, and `attainmentPercentage` are exact arithmetic identities (`max(0, T - E)`, `max(0, E - T)`, `(E / T) * 100`).
  - **Critical semantic gap:** `revenueMeasurement` (`"closed_won" | "booked_arr" | "recognized_revenue" | "gross_pipeline"`) is **never read** by any calculation module—it is purely a display label.
    - If a user selects `"gross_pipeline"`, the engine still divides `relevantRevenue / averageDealValue` to compute `wonDeals` (treating gross pipeline target as closed-won revenue) and then multiplies `qualifiedOpportunities * averageDealValue` to report `nominalQualifiedPipelineValue` ($1/\text{winRate}$ times the target), effectively compounding pipeline coverage on top of a gross-pipeline target.
    - If a user selects `"recognized_revenue"` vs `"booked_arr"` vs `"closed_won"`, no recognition schedule, ACV-to-ARR conversion, or cash-collected lag is applied. Weighted pipeline and cash collected are not modeled at all.
- **Funnel Model (`funnel.ts`):**
  - Backward-only 5-stage deterministic chain: `wonDeals` $\leftarrow$ `qualifiedOpportunities` $\leftarrow$ `attendedMeetings` $\leftarrow$ `bookedMeetings` $\leftarrow$ `prospects`.
  - Extended stages (`repliesReceived`, `positiveReplies`, `proposalsSent`) are evaluated **only** in `historical.ts` (forward ratios), never in the reverse planning funnel.
  - **Stage-by-stage `ceilActivity` amplification:** Rounding upward at each of the 5 stages (`wonDeals`, then `qualifiedOpportunities`, then `attendedMeetings`, then `bookedMeetings`, then `prospects`) creates compounding upward bias compared to a single end-to-end ceiling $\lceil (R / V) / (r_{cb} r_{att} r_{qual} r_{win}) \rceil$. For example, with $1$ deal and $60\%$ at each of the 4 rates: stage-by-stage yields $1 \to 2 \to 4 \to 7 \to 12$ prospects, whereas end-to-end yields $\lceil 1 / 0.6^4 \rceil = \lceil 7.716 \rceil = 8$ prospects (a **+50% inflation**).
  - **IEEE-754 division verification:** Tested divisions by `0.12`, `0.14`, `0.15`, `0.29`, `0.56`, `0.35`, `0.70` in Node.js.
    - `7 / 0.14 = 49.99999999999999` (`Math.ceil = 50`, `ceilActivity = 50`).
    - `56 / 0.56 = 99.99999999999999` (`Math.ceil = 100`, `ceilActivity = 100`).
    - `21 / 0.35 = 60.00000000000001` (`Math.ceil = 61`, **`ceilActivity = 60`** — epsilon guard prevents +1 error).
    - `21 / 0.70 = 30.000000000000004` (`Math.ceil = 31`, **`ceilActivity = 30`** — epsilon guard prevents +1 error).
    - `n / 0.12` and `n / 0.15` for integer multiples give exact integers in IEEE-754 (`3 / 0.12 = 25`, `3 / 0.15 = 20`).
  - **Expected-value vs. guaranteed outcome:** Division by conversion rate $r$ computes the **deterministic mean-equivalent volume** $N = \text{req} / r$ such that $\mathbb{E}[\text{Binomial}(N, r)] = \text{req}$. It is **not** a guaranteed outcome (under independent Bernoulli trials with $N = 120, r = 0.25$, $\mathbb{P}(\text{Binomial}(120, 0.25) \ge 30) \approx 54\%$, leaving ~46% shortfall risk).
- **Percentage vs. Decimal Handling (`conversions.ts`, `historical.ts`, `comparison.ts`, `diagnostics.ts`):**
  - Inputs in `assumptions` and `grossMarginRate` use `0–100` scale and are converted via `percentageToDecimal(pct) = Number((pct / 100).toFixed(12))`.
  - `overallConversionRate`, `attainmentPercentage`, `achievementPercentage`, and `bookedMeetingsReductionPct` are returned on `0–100` scale.
  - `historical.ts` returns `rate` on **`0–1` decimal scale** (and `> 1` when numerator > denominator, marked `INCOMPATIBLE`), which differs from `assumptions` (`0–100`) and `attainmentPercentage` (`0–100`).
  - Rate `= 100%` maps cleanly to `1.0`; rate `= 0%` correctly marks the reverse funnel `IMPOSSIBLE` (except for `0 < pct < 5e-11`, see Finding 2.1 #2).
- **Historical Performance (`historical.ts`):**
  - Computes 9 independent pairwise ratios $n / d$. Does not enforce funnel monotonicity across stages or verify cohort linkage unless `historicalCohortConfirmed === true`; flags `rate > 1` as `INCOMPATIBLE` (`status`).
  - `extendedActivity.revenueGenerated` is validated in Zod (`validation/calculator.ts:70`) and typed (`types/calculator.ts:35`), yet **never consumed** in `historical.ts` or any other calculation module.
- **Scenario & Sensitivity Curves (`scenarios.ts`, `sensitivity-data.ts`, `ScenarioSimulatorPanel.tsx`):**
  - Scenario reverse-funnel outputs are **recomputed** cleanly from scratch via `calculateBothModes(modifiedInput)`, not interpolated.
  - Sensitivity curves (`buildSensitivityVisualizationData`) **recompute** `calculateFunnelForMode` at `count = clamp(floor(steps), 3, 21)` evenly spaced grid points (`[0, upperBound]`). Because each evaluation applies `ceilActivity` at 5 stages, the resulting curves are **stepwise/piecewise-constant** rather than smooth hyperbolas, and the grid does not guarantee inclusion of the user's exact baseline value unless it happens to fall on `upperBound * i / (count - 1)`.
  - Forward modeling in `scenarios.ts` uses `Math.floor` stage-by-stage (`prospects -> booked -> attended -> qualified -> deals -> revenue`), which suffers from raw IEEE-754 underflow (Finding 2.1 #3) and multiplicative floor truncation bias.
- **Economics (`economics.ts`):**
  - **Denominator semantics contradiction:** `cac`, `costPerBookedMeeting`, `costPerAttendedMeeting`, and `costPerQualifiedOpportunity` divide `acquisitionSpend` (treated as *current* spend in `additionalAcquisitionBudget`) by **required** funnel counts (`funnel.wonDeals`, `funnel.bookedMeetings`, etc.). When both `acquisitionSpend` and `expectedCac` are supplied, `cac` reports `acquisitionSpend / wonDeals` while `estimatedRequiredAcquisitionSpend` computes `wonDeals * expectedCac`, producing mutually contradictory CAC and budget numbers.
  - **Precedence without cross-check:** `estimatedRequiredAcquisitionSpend` uses a hard priority cascade (`expectedCac` > `costPerQualifiedOpportunity` > `costPerBookedMeeting`) and ignores `acquisitionSpend` if none of the three unit costs are supplied.
  - **Single-deal break-even vs. LTV / Net Profit:** `grossProfitPerDeal = averageDealValue * grossMarginRate` is gross profit (not net profit; fixed overhead, sales comp/commissions, and non-acquisition opex are omitted). `breakEvenAcquisitionCost` equals single-deal `grossProfitPerDeal` rather than multi-period LTV; `customerValueHorizonMonths` (`1–120`) is validated in `calculator.ts:81` yet **never used anywhere in `economics.ts`**.
- **Capacity (`capacity.ts`):**
  - `prospectsPerRep`, `bookedMeetingsPerRep`, `attendedMeetingsPerRep`, `qualifiedOpportunitiesPerRep` divide required counts by `salesTeamSize`.
  - **Unit mismatch risk:** `types/calculator.ts:77` documents `repCapacityPerPeriod` as *"capacity per rep (meetings or prospects)"*, yet `capacity.ts:68-70` hardcodes comparison against `funnel.bookedMeetings` only.
- **Sales Cycle, Diagnostics & Action Plan (`sales-cycle.ts`, `diagnostics.ts`, `action-plan.ts`):**
  - `sales-cycle.ts` checks `salesCycleDays > PLANNING_HORIZON_DAYS[planningPeriod]` (`30 / 90 / 365`) purely as a boolean warning; it never adjusts required pipeline or revenue phasing (e.g., Little's Law / lag adjustment).
  - `diagnostics.ts` applies hardcoded severity/trigger thresholds (`pct < 50`, `pointGap >= 15 || relativeGapPct >= 30`, `wonDeals >= 20 && dealShareOfTarget < 0.05`, `requiredTeamSize >= teamSize * 1.5`).
  - `action-plan.ts` uses deterministic severity + static category-impact ranking (`CAPACITY_CONSTRAINT = 1` through `TARGET_ALREADY_ACHIEVED = 11`) rather than marginal sensitivity impact.

---

## 3. Complete Formula Catalogue (67 Formulas, All 14 Attributes)

### Group A — Numerical Primitives & Validation (`src/lib/calculator/conversions.ts`)

#### `F-CONV-01` — Percentage-to-Decimal Normalization (`percentageToDecimal`)
1. **Mathematical notation:** $d = \operatorname{round}_{12}\!\left(\frac{p}{100}\right)$, with $-0$ normalized to $+0$.
2. **Variable definitions:** $p$ (`pct`): rate or margin expressed as a percentage; $d$: equivalent decimal ratio.
3. **Units:** $p$ in `%` (`0–100`); $d$ dimensionless (`0–1`).
4. **Derivation/explanation:** Converts user-facing percentage points into decimal probabilities/ratios while rounding to 12 decimal places via `.toFixed(12)` to strip binary floating-point artifacts like `10 / 100` or `29 / 100`.
5. **Exact implemented code excerpt:**
```ts
export function percentageToDecimal(pct: number): number {
  if (!Number.isFinite(pct)) {
    throw new CalculatorValidationError(UNSAFE_NUMBER, "Percentage must be a finite number.");
  }
  const normalized = Number((pct / 100).toFixed(12));
  return normalized === 0 ? 0 : normalized;
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/conversions.ts:15-21`.
7. **Required assumptions:** $p$ is supplied on a `0–100` scale and requires at most 10 decimal places of percentage precision ($10^{-12}$ in decimal).
8. **Valid input domain:** Schema constrains `safeRatePercentage` to $p \in [0, 100]$, finite (`src/lib/validation/calculator.ts:18-22`); function itself accepts any finite real $p$.
9. **Rounding behavior:** Half-to-even / JS `Number.prototype.toFixed(12)` rounding to $10^{-12}$ decimal precision.
10. **Boundary conditions:**
    - `0` or `-0` $\to$ `0`.
    - `100` $\to$ `1`.
    - Missing / `NaN` / `±Infinity` $\to$ throws `CalculatorValidationError(UNSAFE_NUMBER)`.
    - Negative (if bypassing Zod) $\to$ returns negative decimal.
    - Very small positive $0 < p < 5 \times 10^{-11}$ (e.g., `1e-11`) $\to$ underflows to **`0`**.
11. **Worked numerical example:** $p = 33.333333 \implies p / 100 = 0.33333333000000004 \implies \text{toFixed}(12) \implies d = 0.33333333$.
12. **Independent verification result:** **Verified in Node.js.** Correctly cleans `33.333333 / 100`; however, `percentageToDecimal(1e-11) === 0` creates a divide-by-zero crash path in `funnel.ts:195-198` because `findZeroConversionRates` checks raw `pct <= 0` rather than `d <= 0`.
13. **Business limitations:** Silent underflow to `0` for sub-`5e-11` percentages contradicts `findZeroConversionRates`.
14. **Recommended improvements:** In `funnel.ts`, check `rCb <= 0 || rAtt <= 0 || rQual <= 0 || rWin <= 0` (post-normalization) in addition to `findZeroConversionRates`, or enforce a minimum positive rate threshold when non-zero.
- **Classification:** `Standard arithmetic identity`

---

#### `F-CONV-02` — Safe Finite Division (`safeDivide`)
1. **Mathematical notation:** $q = \begin{cases} a / b & \text{if } a, b \in \mathbb{R}_{\text{finite}},\; b \neq 0,\; a/b \in \mathbb{R}_{\text{finite}} \\ \text{null} & \text{otherwise} \end{cases}$ (normalizing `-0` to `0`).
2. **Variable definitions:** $a$ (`numerator`), $b$ (`denominator`), $q$ (quotient or `null`).
3. **Units:** Unit of $a$ divided by unit of $b$ (dimensionless when same units).
4. **Derivation/explanation:** Total wrapper over IEEE-754 division that converts division by zero, non-finite operands, and overflow to `null`.
5. **Exact implemented code excerpt:**
```ts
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
```
6. **Exact source file & line numbers:** `src/lib/calculator/conversions.ts:27-36`.
7. **Required assumptions:** Callers treat `null` as `UNAVAILABLE`.
8. **Valid input domain:** Any finite JS numbers (`numerator`, `denominator`).
9. **Rounding behavior:** Standard IEEE-754 binary64 round-to-nearest-even; no extra rounding.
10. **Boundary conditions:** `denominator = 0` or `-0` $\to$ `null`; `numerator = 0`, `denominator != 0` $\to$ `0`; `NaN`/`Infinity` $\to$ `null`; negative operands $\to$ signed quotient.
11. **Worked numerical example:** `safeDivide(125000, 500000) = 0.25`; `safeDivide(125000, 0) = null`.
12. **Independent verification result:** **Mathematically sound.** Verified all zero/non-finite branches.
13. **Business limitations:** None; note subnormal divisors could theoretically overflow to `Infinity`, which is caught by line 32.
14. **Recommended improvements:** None required.
- **Classification:** `Standard arithmetic identity`

---

#### `F-CONV-03` — Activity Ceiling with IEEE-754 Epsilon Tolerance (`ceilActivity`)
1. **Mathematical notation:**
   $$f(x) = \begin{cases} 0 & \text{if } x \le 0 \\ \lfloor x \rfloor & \text{if } x > 0 \text{ and } x - \lfloor x \rfloor \le \max\!\left(10^{-9},\; |x| \cdot 10^{-14}\right) \\ \lceil x \rceil & \text{otherwise} \end{cases}$$
2. **Variable definitions:** $x$ (`value`): real-valued unrounded activity/deal/headcount quantity; $f(x)$: non-negative integer count.
3. **Units:** Whole discrete units (deals, opportunities, meetings, prospects, reps).
4. **Derivation/explanation:** Whole-number planning requires rounding fractional required activities upward (`Math.ceil`) so modeled output is at least the target. Because IEEE-754 division by binary approximations of decimal fractions (e.g. `21 / 0.35 = 60.00000000000001`) can overshoot an exact integer by a few ULPs, an epsilon band snaps values within $\max(10^{-9}, |x| \cdot 10^{-14})$ above $\lfloor x \rfloor$ down to $\lfloor x \rfloor$.
5. **Exact implemented code excerpt:**
```ts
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
```
6. **Exact source file & line numbers:** `src/lib/calculator/conversions.ts:43-56`.
7. **Required assumptions:** Any fractional excess $\le 10^{-9}$ (or $\le 10^{-14} |x|$) is floating-point noise rather than a genuine fractional requirement.
8. **Valid input domain:** Finite real number $x \in (-\infty, \infty)$ (non-finite throws).
9. **Rounding behavior:** Ceiling integer rounding except inside the $(0, \epsilon]$ tolerance band above each integer.
10. **Boundary conditions:**
    - `value = 0` or `< 0` $\to$ `0`.
    - `value = NaN` / `Infinity` $\to$ throws `CalculatorValidationError(UNSAFE_NUMBER)`.
    - `value = 21 / 0.35 = 60.00000000000001` $\to$ `60` (whereas raw `Math.ceil` gives `61`).
    - **Defect at small positive fractions:** `0 < value <= 1e-9` (e.g., `1 / 1e10 = 1e-10` or `1 / 1e12 = 1e-12`) has `floored = 0`, `value - 0 <= 1e-9`, so `ceilActivity` returns **`0`** instead of `1`!
11. **Worked numerical example:**
    - `ceilActivity(125 / 0.8) = ceilActivity(156.25) = 157`.
    - `ceilActivity(21 / 0.35) = ceilActivity(60.00000000000001) = 60`.
    - `ceilActivity(1 / 1e12) = 0` (observed defect).
12. **Independent verification result:** **Partially verified with boundary defect.** Verified in Node.js that `21 / 0.35`, `42 / 0.35`, `21 / 0.70`, `42 / 0.70` are correctly snapped from `+1` ULP drift, whereas `ceilActivity(1 / 1e12)` and `ceilActivity(1 / 1e9)` erroneously return `0`.
13. **Business limitations:** Returning `0` won deals for positive `relevantRevenue <= 1e-9 * averageDealValue` violates conservation (zero deals cannot produce positive revenue).
14. **Recommended improvements:** Guard `if (floored === 0) return 1;` (or scale epsilon strictly relative to `value` via `value * 1e-12` when `floored >= 1`, never snapping `(0, 1)` down to `0`).
- **Classification:** `Deterministic planning heuristic`

---

### Group B — Revenue Summary & Deal Volume (`src/lib/calculator/revenue.ts`, `src/lib/calculator/funnel.ts`)

#### `F-REV-01` — Revenue Gap (`revenueGap`)
1. **Mathematical notation:** $G_{\text{rev}} = \max(0,\; R_{\text{target}} - R_{\text{expected}})$.
2. **Variable definitions:** $R_{\text{target}}$ (`targetRevenue`), $R_{\text{expected}}$ (`currentExpectedRevenue`), $G_{\text{rev}}$ (`revenueGap`).
3. **Units:** Selected `currency` (`USD`, `INR`, `GBP`, `EUR`) per `planningPeriod`.
4. **Derivation/explanation:** Uncovered revenue shortfall required to hit target; clamped at 0 when expected revenue meets or exceeds target.
5. **Exact implemented code excerpt:**
```ts
const revenueGap = Math.max(0, targetRevenue - currentExpectedRevenue);
```
6. **Exact source file & line numbers:** `src/lib/calculator/revenue.ts:23` (duplicated in `src/lib/calculator/funnel.ts:75`).
7. **Required assumptions:** $R_{\text{target}}$ and $R_{\text{expected}}$ share the same `currency`, `planningPeriod`, and `revenueMeasurement` basis.
8. **Valid input domain:** $R_{\text{target}}, R_{\text{expected}} \in [0, 10^{12}]$.
9. **Rounding behavior:** Exact binary64 subtraction; no rounding applied.
10. **Boundary conditions:** Target `0` $\to$ `0`; Expected $\ge$ Target $\to$ `0`; Expected `0` $\to$ `targetRevenue`.
11. **Worked numerical example:** $500{,}000 - 125{,}000 = 375{,}000$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Treats user-supplied `currentExpectedRevenue` as deterministic (unweighted for slip/loss risk) and ignores `revenueMeasurement` timing differences.
14. **Recommended improvements:** Document that expected revenue should be risk-adjusted/weighted by the user before input if forecasting uncertain pipeline.
- **Classification:** `Standard arithmetic identity`

---

#### `F-REV-02` — Revenue Surplus (`revenueSurplus`)
1. **Mathematical notation:** $S_{\text{rev}} = \max(0,\; R_{\text{expected}} - R_{\text{target}})$.
2. **Variable definitions:** $R_{\text{target}}$ (`targetRevenue`), $R_{\text{expected}}$ (`currentExpectedRevenue`), $S_{\text{rev}}$ (`revenueSurplus`).
3. **Units:** Selected `currency` per `planningPeriod`.
4. **Derivation/explanation:** Excess of current expected revenue over target revenue; mutually exclusive with $G_{\text{rev}} > 0$.
5. **Exact implemented code excerpt:**
```ts
const revenueSurplus = Math.max(0, currentExpectedRevenue - targetRevenue);
```
6. **Exact source file & line numbers:** `src/lib/calculator/revenue.ts:24`.
7. **Required assumptions:** Same currency, period, and measurement basis for both inputs.
8. **Valid input domain:** $[0, 10^{12}]$.
9. **Rounding behavior:** Exact binary64 subtraction.
10. **Boundary conditions:** Target `0`, Expected `50000` $\to$ `50000`; Expected $\le$ Target $\to$ `0`.
11. **Worked numerical example:** $R_{\text{target}} = 500{,}000,\; R_{\text{expected}} = 620{,}000 \implies S_{\text{rev}} = 120{,}000$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Same as `F-REV-01`.
14. **Recommended improvements:** None required.
- **Classification:** `Standard arithmetic identity`

---

#### `F-REV-03` — Revenue Attainment Percentage (`attainmentPercentage`)
1. **Mathematical notation:** $A_{\%} = \begin{cases} \operatorname{round}_{10}\!\left(\frac{R_{\text{expected}}}{R_{\text{target}}} \times 100\right) & \text{if } R_{\text{target}} \neq 0 \\ \text{null} & \text{if } R_{\text{target}} = 0 \end{cases}$
2. **Variable definitions:** $R_{\text{expected}}$, $R_{\text{target}}$, $A_{\%}$ (`attainmentPercentage`).
3. **Units:** Percentage (`%`, `0–100+` scale; can exceed `100` on surplus).
4. **Derivation/explanation:** Ratio of current expected revenue to target revenue scaled to 0–100+%. Rounded to 10 decimal places to prevent trailing `.00000000000001` noise.
5. **Exact implemented code excerpt:**
```ts
const attainmentRatio = safeDivide(currentExpectedRevenue, targetRevenue);
const attainmentPercentage =
  attainmentRatio === null ? null : Number((attainmentRatio * 100).toFixed(10));
```
6. **Exact source file & line numbers:** `src/lib/calculator/revenue.ts:26-28` (duplicated in `src/lib/calculator/funnel.ts:78-80`).
7. **Required assumptions:** $R_{\text{target}} > 0$.
8. **Valid input domain:** $R_{\text{expected}} \in [0, 10^{12}]$, $R_{\text{target}} \in (0, 10^{12}]$ (returns `null` at `0`).
9. **Rounding behavior:** `.toFixed(10)` rounding on the percentage value.
10. **Boundary conditions:** $R_{\text{target}} = 0 \to \text{null}$ (`UNAVAILABLE`); $R_{\text{expected}} = 0, R_{\text{target}} > 0 \to 0$; Surplus $R_{\text{expected}} = 1.25 R_{\text{target}} \to 125$.
11. **Worked numerical example:** $125{,}000 / 500{,}000 \times 100 = 25$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Point-in-time expected attainment does not reflect probability distribution of open deals.
14. **Recommended improvements:** Reuse a shared helper instead of duplicating lines 26–28 in both `revenue.ts` and `funnel.ts`.
- **Classification:** `Standard arithmetic identity`

---

#### `F-REV-04` — Required Total Deals (`requiredTotalDeals`)
1. **Mathematical notation:** $D_{\text{total}} = \begin{cases} 0 & \text{if } R_{\text{target}} \le 0 \\ \text{null} & \text{if } R_{\text{target}} > 0 \text{ and } V_{\text{deal}} \le 0 \\ \operatorname{ceilActivity}\!\left(\frac{R_{\text{target}}}{V_{\text{deal}}}\right) & \text{otherwise} \end{cases}$
2. **Variable definitions:** $R_{\text{target}}$ (`targetRevenue`), $V_{\text{deal}}$ (`averageDealValue`), $D_{\text{total}}$ (`requiredTotalDeals`).
3. **Units:** Whole deals (integer count $\ge 0$).
4. **Derivation/explanation:** Total number of average-sized deals needed to equal or exceed $R_{\text{target}}$.
5. **Exact implemented code excerpt:**
```ts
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
// line 31:
const requiredTotalDeals = computeRequiredDeals(targetRevenue, averageDealValue);
```
6. **Exact source file & line numbers:** `src/lib/calculator/revenue.ts:4-16, 31`.
7. **Required assumptions:** Uniform average deal value $V_{\text{deal}}$; `targetRevenue` is closed-deal-equivalent (broken for `gross_pipeline` measurement).
8. **Valid input domain:** $R_{\text{target}} \in [0, 10^{12}]$, $V_{\text{deal}} \in [0, 10^{12}]$.
9. **Rounding behavior:** `ceilActivity` upward integer rounding with $10^{-9}$ / $10^{-14}|x|$ epsilon.
10. **Boundary conditions:** `targetRevenue = 0` $\to$ `0`; `averageDealValue = 0` with positive target $\to$ `null`; $0 < R_{\text{target}} / V_{\text{deal}} \le 10^{-9} \to 0$ (inherits `F-CONV-03` bug).
11. **Worked numerical example:** $500{,}000 / 25{,}000 = 20$ deals.
12. **Independent verification result:** **Verified**, subject to `ceilActivity` sub-$10^{-9}$ edge defect and `revenueMeasurement` insensitivity.
13. **Business limitations:** Assumes homogeneous deal sizes; for skewed enterprise ACVs, $E[\text{revenue}] = D \cdot \bar{V}$ still holds in expectation, but integer ceiling on $\bar{V}$ misestimates small-N variance.
14. **Recommended improvements:** Fix `ceilActivity` sub-1 underflow; clarify measurement semantics when `revenueMeasurement === "gross_pipeline"`.
- **Classification:** `Established sales-planning calculation`

---

#### `F-REV-05` — Additional Deals Required (`additionalDealsRequired`)
1. **Mathematical notation:** $D_{\text{add}} = \operatorname{computeRequiredDeals}(G_{\text{rev}}, V_{\text{deal}})$.
2. **Variable definitions:** $G_{\text{rev}}$ (`revenueGap`), $V_{\text{deal}}$ (`averageDealValue`), $D_{\text{add}}$ (`additionalDealsRequired`).
3. **Units:** Whole deals (integer count $\ge 0$).
4. **Derivation/explanation:** Incremental deals required to cover only the remaining revenue gap $G_{\text{rev}}$.
5. **Exact implemented code excerpt:**
```ts
const additionalDealsRequired = computeRequiredDeals(revenueGap, averageDealValue);
```
6. **Exact source file & line numbers:** `src/lib/calculator/revenue.ts:4-16, 32`.
7. **Required assumptions:** Same as `F-REV-04`; existing expected revenue closes independently without cannibalization.
8. **Valid input domain:** $G_{\text{rev}} \in [0, 10^{12}]$, $V_{\text{deal}} \in [0, 10^{12}]$.
9. **Rounding behavior:** `ceilActivity` upward integer rounding.
10. **Boundary conditions:** Surplus/covered ($G_{\text{rev}} = 0$) $\to$ `0`; $G_{\text{rev}} > 0, V_{\text{deal}} = 0$ $\to$ `null`.
11. **Worked numerical example:** $G_{\text{rev}} = 375{,}000,\; V_{\text{deal}} = 25{,}000 \implies D_{\text{add}} = 15$ deals.
12. **Independent verification result:** **Verified.** Note: when `targetRevenue` and `currentExpectedRevenue` are not exact multiples of $V_{\text{deal}}$, `requiredTotalDeals` may differ from `ceil(expected / V_deal) + additionalDealsRequired` by 1 due to subadditivity of ceiling ($\lceil a+b \rceil \le \lceil a \rceil + \lceil b \rceil$).
13. **Business limitations:** Same as `F-REV-04`.
14. **Recommended improvements:** Same as `F-REV-04`.
- **Classification:** `Established sales-planning calculation`

---

### Group C — Reverse-Engineered Sales Funnel (`src/lib/calculator/funnel.ts`)

#### `F-FUN-01` — Mode-Dependent Relevant Revenue (`relevantRevenue`)
1. **Mathematical notation:** $R_{\text{rel}} = \begin{cases} R_{\text{target}} & \text{if } \text{mode} = \text{"total"} \\ G_{\text{rev}} = \max(0, R_{\text{target}} - R_{\text{expected}}) & \text{if } \text{mode} = \text{"gap"} \end{cases}$
2. **Variable definitions:** $\text{mode} \in \{\text{"total"}, \text{"gap"}\}$, $R_{\text{target}}$, $R_{\text{expected}}$, $R_{\text{rel}}$.
3. **Units:** Selected `currency` per `planningPeriod`.
4. **Derivation/explanation:** Selects whether the reverse funnel plans for total period revenue (`total`) or only the uncovered gap (`gap`).
5. **Exact implemented code excerpt:**
```ts
const revenueGap = Math.max(0, input.targetRevenue - input.currentExpectedRevenue);
const relevantRevenue = mode === "total" ? input.targetRevenue : revenueGap;
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:75-76`.
7. **Required assumptions:** Consistent measurement basis across target and expected revenue.
8. **Valid input domain:** `mode` $\in \{\text{"total"}, \text{"gap"}\}$; revenues $\in [0, 10^{12}]$.
9. **Rounding behavior:** Exact.
10. **Boundary conditions:** `mode = "gap"` with surplus $\to$ `0` (triggers all-zero `VALID` funnel).
11. **Worked numerical example:** `total` $\to 500{,}000$; `gap` $\to 375{,}000$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Does not support weighted-pipeline discounting of `currentExpectedRevenue`.
14. **Recommended improvements:** Consider optional confidence weighting for expected revenue in future versions.
- **Classification:** `Standard arithmetic identity`

---

#### `F-FUN-02` — Overall End-to-End Conversion Rate (`overallConversionRate`)
1. **Mathematical notation:** $C_{\text{overall}} = \operatorname{round}_{12}\!\left(r_{cb} \cdot r_{att} \cdot r_{qual} \cdot r_{win} \times 100\right)$.
2. **Variable definitions:** $r_{cb}, r_{att}, r_{qual}, r_{win} \in [0, 1]$ (normalized decimals of `contactToBookingRate`, `meetingAttendanceRate`, `qualificationRate`, `opportunityWinRate`); $C_{\text{overall}}$ (`overallConversionRate`).
3. **Units:** Percentage (`0–100`%).
4. **Derivation/explanation:** Under conditional independence across sequential funnel stages, $\mathbb{P}(\text{Won} \mid \text{Prospect}) = \mathbb{P}(\text{Booked} \mid \text{Prospect}) \cdot \mathbb{P}(\text{Attended} \mid \text{Booked}) \cdot \mathbb{P}(\text{Qualified} \mid \text{Attended}) \cdot \mathbb{P}(\text{Won} \mid \text{Qualified})$.
5. **Exact implemented code excerpt:**
```ts
const rCb = percentageToDecimal(input.assumptions.contactToBookingRate);
const rAtt = percentageToDecimal(input.assumptions.meetingAttendanceRate);
const rQual = percentageToDecimal(input.assumptions.qualificationRate);
const rWin = percentageToDecimal(input.assumptions.opportunityWinRate);

const overallConversionRate = Number((rCb * rAtt * rQual * rWin * 100).toFixed(12));
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:82-87`.
7. **Required assumptions:** Sequential conditional independence; Markovian stage progression without stage-skipping or multi-deal splitting per prospect.
8. **Valid input domain:** Each input rate $\in [0, 100]$.
9. **Rounding behavior:** `.toFixed(12)` on the percentage (14 decimal places as a probability).
10. **Boundary conditions:** Any rate `= 0` $\to$ `0`; all rates `= 100` $\to$ `100`; small rates e.g. `1%, 10%, 10%, 10%` $\to$ `0.001%`; very tiny rates e.g. `0.01%` each $\to$ $10^{-16} \times 100 = 10^{-14}$ which rounds to **`0`** under `.toFixed(12)` even when all 4 rates are positive!
11. **Worked numerical example:** $12\% \times 75\% \times 50\% \times 25\% \implies 0.12 \times 0.75 \times 0.50 \times 0.25 \times 100 = 1.125\%$.
12. **Independent verification result:** **Exact** for typical commercial rates; rounds to `0` for `rCb*rAtt*rQual*rWin < 5e-15`.
13. **Business limitations:** Ignores multi-threading (multiple stakeholders per account) and multi-product expansion deals; note `funnel.ts` does NOT divide by `overallConversionRate`—it uses stage-by-stage `ceilActivity` instead.
14. **Recommended improvements:** Use `Number((rCb * rAtt * rQual * rWin * 100).toPrecision(12))` to preserve significant digits for small composite conversion rates.
- **Classification:** `Established sales-planning calculation`

---

#### `F-FUN-03` — Required Won Deals (`wonDeals`)
1. **Mathematical notation:** $W = \operatorname{ceilActivity}\!\left(\frac{R_{\text{rel}}}{V_{\text{deal}}}\right)$ when $R_{\text{rel}} > 0,\, V_{\text{deal}} > 0,\, r_{\min} > 0$; else $0$.
2. **Variable definitions:** $R_{\text{rel}}$, $V_{\text{deal}}$, $W$ (`requiredFunnel.wonDeals`).
3. **Units:** Whole deals (integer).
4. **Derivation/explanation:** Minimum integer deals of average value $V_{\text{deal}}$ needed to cover $R_{\text{rel}}$.
5. **Exact implemented code excerpt:**
```ts
const wonDeals = ceilActivity(relevantRevenue / input.averageDealValue);
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:194` (early returns at `103-192`).
7. **Required assumptions:** $V_{\text{deal}} > 0$ and all 4 conversion rates $> 0$.
8. **Valid input domain:** $R_{\text{rel}} \in (0, 10^{12}]$, $V_{\text{deal}} \in (0, 10^{12}]$.
9. **Rounding behavior:** `ceilActivity`.
10. **Boundary conditions:** $R_{\text{rel}} = 0 \to 0$ (`VALID`); $V_{\text{deal}} = 0 \to 0$ (`UNAVAILABLE`); any rate $= 0 \to 0$ (`IMPOSSIBLE`); $0 < R_{\text{rel}} / V_{\text{deal}} \le 10^{-9} \to 0$ (`ceilActivity` defect).
11. **Worked numerical example:** $375{,}000 / 25{,}000 = 15$ won deals.
12. **Independent verification result:** **Verified**, subject to `F-CONV-03` sub-$10^{-9}$ bug.
13. **Business limitations:** Assumes deals close in-period (violated when `salesCycleDays > planningHorizonDays`).
14. **Recommended improvements:** Fix `ceilActivity` sub-1 underflow.
- **Classification:** `Established sales-planning calculation`

---

#### `F-FUN-04` — Required Qualified Opportunities (`qualifiedOpportunities`)
1. **Mathematical notation:** $Q = \operatorname{ceilActivity}\!\left(\frac{W}{r_{win}}\right)$.
2. **Variable definitions:** $W$ (`wonDeals`), $r_{win} = \operatorname{percentageToDecimal}(\text{opportunityWinRate}) \in (0, 1]$, $Q$ (`qualifiedOpportunities`).
3. **Units:** Whole qualified opportunities (integer).
4. **Derivation/explanation:** Expected-value inversion of $W = Q \cdot r_{win}$, rounded up to whole opportunities.
5. **Exact implemented code excerpt:**
```ts
const qualifiedOpportunities = ceilActivity(wonDeals / rWin);
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:195`.
7. **Required assumptions:** Stationary win rate $r_{win} > 0$; win probability independent of volume.
8. **Valid input domain:** $W \ge 0$, `opportunityWinRate` $\in (0, 100]$.
9. **Rounding behavior:** `ceilActivity` (stages compounding ceiling bias).
10. **Boundary conditions:** `opportunityWinRate = 0` $\to$ `IMPOSSIBLE`; `opportunityWinRate = 100%` $\to Q = W$; `opportunityWinRate = 1e-11` $\to$ crashes with `UNSAFE_NUMBER` (Finding 2.1 #2).
11. **Worked numerical example:** $W = 15,\; r_{win} = 0.25 \implies Q = \operatorname{ceilActivity}(15 / 0.25) = 60$.
12. **Independent verification result:** **Verified** in Node.js (including `21 / 0.35 -> 60`, `21 / 0.70 -> 30`, `7 / 0.14 -> 50`).
13. **Business limitations:** Point estimate ($50\%$–$55\%$ achievement probability under Binomial variance); compounding ceiling bias with upstream stages.
14. **Recommended improvements:** Guard `rWin <= 0` post-`percentageToDecimal`; optionally report unrounded vs stage-ceiled sensitivity or confidence interval.
- **Classification:** `Established sales-planning calculation`

---

#### `F-FUN-05` — Required Attended Meetings (`attendedMeetings`)
1. **Mathematical notation:** $M_{\text{att}} = \operatorname{ceilActivity}\!\left(\frac{Q}{r_{qual}}\right)$.
2. **Variable definitions:** $Q$ (`qualifiedOpportunities`), $r_{qual} = \operatorname{percentageToDecimal}(\text{qualificationRate})$, $M_{\text{att}}$ (`attendedMeetings`).
3. **Units:** Whole attended meetings (integer).
4. **Derivation/explanation:** Reverse-engineers attended discovery/sales meetings required to yield $Q$ qualified opportunities.
5. **Exact implemented code excerpt:**
```ts
const attendedMeetings = ceilActivity(qualifiedOpportunities / rQual);
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:196`.
7. **Required assumptions:** Constant qualification rate $r_{qual} > 0$; 1:1 mapping from attended meeting to qualification decision.
8. **Valid input domain:** $Q \ge 0$, `qualificationRate` $\in (0, 100]$.
9. **Rounding behavior:** `ceilActivity`.
10. **Boundary conditions:** `100%` $\to M_{\text{att}} = Q$; `0%` $\to$ `IMPOSSIBLE`; `< 5e-11%` $\to$ throws `UNSAFE_NUMBER`.
11. **Worked numerical example:** $Q = 60,\; r_{qual} = 0.50 \implies M_{\text{att}} = 120$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Stage-by-stage ceiling inflates upstream counts relative to exact inverse.
14. **Recommended improvements:** Guard post-decimal zero; document stage-by-stage vs end-to-end rounding choice.
- **Classification:** `Established sales-planning calculation`

---

#### `F-FUN-06` — Required Booked Meetings (`bookedMeetings`)
1. **Mathematical notation:** $M_{\text{book}} = \operatorname{ceilActivity}\!\left(\frac{M_{\text{att}}}{r_{att}}\right)$.
2. **Variable definitions:** $M_{\text{att}}$ (`attendedMeetings`), $r_{att} = \operatorname{percentageToDecimal}(\text{meetingAttendanceRate})$, $M_{\text{book}}$ (`bookedMeetings`).
3. **Units:** Whole booked meetings (integer).
4. **Derivation/explanation:** Accounts for meeting no-shows/cancellations by dividing required attended meetings by attendance rate.
5. **Exact implemented code excerpt:**
```ts
const bookedMeetings = ceilActivity(attendedMeetings / rAtt);
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:197`.
7. **Required assumptions:** Constant attendance rate $r_{att} > 0$; reschedules do not double-count booked vs attended.
8. **Valid input domain:** $M_{\text{att}} \ge 0$, `meetingAttendanceRate` $\in (0, 100]$.
9. **Rounding behavior:** `ceilActivity`.
10. **Boundary conditions:** `100%` $\to M_{\text{book}} = M_{\text{att}}$; `0%` $\to$ `IMPOSSIBLE`.
11. **Worked numerical example:** $M_{\text{att}} = 120,\; r_{att} = 0.75 \implies M_{\text{book}} = 160$ (in total mode: $160 / 0.75 = 213.\overline{3} \to 214$).
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Same stage-by-stage ceiling amplification.
14. **Recommended improvements:** Same as `F-FUN-04`.
- **Classification:** `Established sales-planning calculation`

---

#### `F-FUN-07` — Required Prospects Contacted (`prospects`)
1. **Mathematical notation:** $P = \operatorname{ceilActivity}\!\left(\frac{M_{\text{book}}}{r_{cb}}\right)$.
2. **Variable definitions:** $M_{\text{book}}$ (`bookedMeetings`), $r_{cb} = \operatorname{percentageToDecimal}(\text{contactToBookingRate})$, $P$ (`prospects`).
3. **Units:** Whole prospects / accounts contacted (integer).
4. **Derivation/explanation:** Top-of-funnel outreach volume needed to generate $M_{\text{book}}$ booked meetings.
5. **Exact implemented code excerpt:**
```ts
const prospects = ceilActivity(bookedMeetings / rCb);
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:198`.
7. **Required assumptions:** Constant booking rate $r_{cb} > 0$; unlimited addressable market (TAM) at constant quality.
8. **Valid input domain:** $M_{\text{book}} \ge 0$, `contactToBookingRate` $\in (0, 100]$.
9. **Rounding behavior:** `ceilActivity`.
10. **Boundary conditions:** `100%` $\to P = M_{\text{book}}$; `0%` $\to$ `IMPOSSIBLE`; very small rate e.g. $0.01\%$ with $M_{\text{book}} = 160 \implies P = 1{,}600{,}000$.
11. **Worked numerical example:** $M_{\text{book}} = 160,\; r_{cb} = 0.12 \implies 160 / 0.12 = 1333.\overline{3} \implies P = 1{,}334$ (total mode: $214 / 0.12 = 1783.\overline{3} \to 1{,}784$, whereas single-stage $\lceil 20 / 0.01125 \rceil = 1{,}778$).
12. **Independent verification result:** **Verified** in Node.js; confirmed $+6$ prospect difference in total mode vs single end-to-end ceiling, and up to $+50\%$ inflation on small counts (e.g., $W=1$, all rates $60\%$: $12$ vs $8$).
13. **Business limitations:** Ignores TAM saturation and diminishing marginal booking rates at high outreach scale.
14. **Recommended improvements:** Guard post-decimal zero; optionally display exact unrounded continuous equivalents or note stage-by-stage ceiling conservatism.
- **Classification:** `Established sales-planning calculation`

---

#### `F-FUN-08` — Nominal Qualified Pipeline Value (`nominalQualifiedPipelineValue`)
1. **Mathematical notation:** $V_{\text{pipe}} = Q \times V_{\text{deal}}$.
2. **Variable definitions:** $Q$ (`qualifiedOpportunities`), $V_{\text{deal}}$ (`averageDealValue`), $V_{\text{pipe}}$ (`nominalQualifiedPipelineValue`).
3. **Units:** Selected `currency`.
4. **Derivation/explanation:** Unweighted total face value of required qualified opportunities, equal to $(W / r_{win}) \cdot V_{\text{deal}}$ (up to `ceilActivity` rounding).
5. **Exact implemented code excerpt:**
```ts
const nominalQualifiedPipelineValue = qualifiedOpportunities * input.averageDealValue;
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:208` (returns `0` on `125, 155, 185`).
7. **Required assumptions:** `averageDealValue` represents unweighted face value of a qualified opportunity and `relevantRevenue` is closed-won revenue (not gross pipeline).
8. **Valid input domain:** $Q \in \mathbb{Z}_{\ge 0}$, $V_{\text{deal}} \in [0, 10^{12}]$.
9. **Rounding behavior:** Exact binary64 product (subject to `Number.MAX_SAFE_INTEGER` precision loss only if $Q \cdot V_{\text{deal}} > 9 \times 10^{15}$, possible if $V_{\text{deal}} = 10^{12}$ and $Q > 9007$).
10. **Boundary conditions:** `relevantRevenue = 0` or invalid status $\to 0$.
11. **Worked numerical example:** $Q = 60,\; V_{\text{deal}} = 25{,}000 \implies V_{\text{pipe}} = 1{,}500{,}000$.
12. **Independent verification result:** **Verified** arithmetic; **semantically incompatible** when `revenueMeasurement === "gross_pipeline"`.
13. **Business limitations:** If `revenueMeasurement === "gross_pipeline"`, multiplying `qualifiedOpportunities` (derived by dividing by `rWin`) by `averageDealValue` inflates an already-gross pipeline target by $1/r_{win}$.
14. **Recommended improvements:** Adjust calculation semantics when `revenueMeasurement === "gross_pipeline"` (where target revenue already equals pipeline value, so `rWin` should not inflate `nominalQualifiedPipelineValue`).
- **Classification:** `Established sales-planning calculation`

---

#### `F-FUN-09` — Funnel Stage Shortfall Delta (`FunnelStage.delta`)
1. **Mathematical notation:** $\delta_k = \max(0,\; \text{required}_k - \text{current}_k)$ when `currentComparisonConfirmed === true` and $\text{current}_k$ is defined; else `undefined`.
2. **Variable definitions:** $\text{required}_k$: required count at stage $k$; $\text{current}_k$: confirmed current activity count at stage $k$.
3. **Units:** Whole stage units.
4. **Derivation/explanation:** Clamped shortfall per funnel stage for `stages[]` in `CalculatorResult`.
5. **Exact implemented code excerpt:**
```ts
const delta = current !== undefined ? Math.max(0, required - current) : undefined;
```
6. **Exact source file & line numbers:** `src/lib/calculator/funnel.ts:29-35`.
7. **Required assumptions:** `currentComparisonConfirmed === true` confirms current counts are comparable to the active planning period/mode.
8. **Valid input domain:** `required` $\ge 0$, `current` $\in \mathbb{Z}_{\ge 0}$.
9. **Rounding behavior:** Exact integer subtraction.
10. **Boundary conditions:** `current >= required` $\to 0$; unconfirmed or missing $\to$ `undefined`.
11. **Worked numerical example:** `required = 160`, `current = 110` $\implies \delta = 50$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Clamping hides surplus (`current > required`), though `comparison.ts` separately exposes signed `absoluteGap`.
14. **Recommended improvements:** None required.
- **Classification:** `Standard arithmetic identity`

---

### Group D — Historical Funnel Analytics (`src/lib/calculator/historical.ts`)

All 9 metrics in `historical.ts` share `evaluateHistoricalMetric` (`lines 18–111`), which computes `safeDivide(numerator, denominator)` on a **0–1 decimal scale** (unlike `assumptions` on `0–100`) and classifies `rate > 1` as `status: "INCOMPATIBLE"` (indicating carryover/non-cohort activity), `denominator <= 0` or missing/non-finite/negative as `UNAVAILABLE`, and $0 \le \text{rate} \le 1$ as `AVAILABLE`.

#### `F-HIST-01` — Historical Reply Rate (`replyRate`)
1. **Mathematical notation:** $r_{\text{reply}} = \frac{N_{\text{replies}}}{N_{\text{prospects}}}$.
2. **Variable definitions:** $N_{\text{replies}}$ (`extendedActivity.repliesReceived`), $N_{\text{prospects}}$ (`currentActivity.prospects`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Proportion of contacted prospects who sent any reply.
5. **Exact implemented code excerpt:**
```ts
const rate = safeDivide(numerator, denominator);
// spec:
{
  key: "replyRate",
  label: "Reply Rate",
  numerator: extended?.repliesReceived,
  denominator: activity?.prospects,
  numeratorLabel: "Replies Received",
  denominatorLabel: "Prospects",
  definition: "Replies Received / Prospects Contacted",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 123-131`.
7. **Required assumptions:** `repliesReceived` counts unique replying prospects from the same cohort as `prospects` (multiple replies from one prospect can push ratio $> 1$).
8. **Valid input domain:** $N_{\text{replies}} \in \mathbb{Z}_{\ge 0}$, $N_{\text{prospects}} \in \mathbb{Z}_{>0}$.
9. **Rounding behavior:** Unrounded IEEE-754 float.
10. **Boundary conditions:** Missing either $\to$ `UNAVAILABLE`; `prospects = 0` $\to$ `UNAVAILABLE`; `replies = 0, prospects > 0` $\to 0$; `replies > prospects` $\to$ `INCOMPATIBLE` (returns `rate > 1`).
11. **Worked numerical example:** $200 / 1000 = 0.2$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Period-level reply counts often mix prior-period sequences or multi-reply threads.
14. **Recommended improvements:** Clarify unit (unique prospects replied vs total email replies); consider `toFixed(10)` consistency with `attainmentPercentage`.
- **Classification:** `Established sales-planning calculation`

---

#### `F-HIST-02` — Historical Positive Reply Rate (`positiveReplyRate`)
1. **Mathematical notation:** $r_{\text{pos}} = \frac{N_{\text{pos\_replies}}}{N_{\text{replies}}}$.
2. **Variable definitions:** $N_{\text{pos\_replies}}$ (`extendedActivity.positiveReplies`), $N_{\text{replies}}$ (`extendedActivity.repliesReceived`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Share of total replies classified as positive/interested.
5. **Exact implemented code excerpt:**
```ts
{
  key: "positiveReplyRate",
  label: "Positive Reply Rate",
  numerator: extended?.positiveReplies,
  denominator: extended?.repliesReceived,
  numeratorLabel: "Positive Replies",
  denominatorLabel: "Replies Received",
  definition: "Positive Replies / Replies Received",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 132-140`.
7. **Required assumptions:** `positiveReplies` is a subset of `repliesReceived` within the same cohort.
8. **Valid input domain:** $N_{\text{pos\_replies}} \ge 0,\; N_{\text{replies}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** Missing/`replies = 0` $\to$ `UNAVAILABLE`; `positiveReplies > repliesReceived` $\to$ `INCOMPATIBLE`.
11. **Worked numerical example:** $50 / 200 = 0.25$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Subjective classification of "positive" reply; not coupled to forward funnel `contactToBookingRate`.
14. **Recommended improvements:** None required beyond cohort disclosure.
- **Classification:** `Established sales-planning calculation`

---

#### `F-HIST-03` — Historical Contact-to-Booking Rate (`contactToBookingRate`)
1. **Mathematical notation:** $\hat{r}_{cb} = \frac{N_{\text{booked}}}{N_{\text{prospects}}}$.
2. **Variable definitions:** $N_{\text{booked}}$ (`currentActivity.bookedMeetings`), $N_{\text{prospects}}$ (`currentActivity.prospects`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Observed period/cohort conversion from prospects contacted to meetings booked.
5. **Exact implemented code excerpt:**
```ts
{
  key: "contactToBookingRate",
  label: "Contact-to-Booking Rate",
  numerator: activity?.bookedMeetings,
  denominator: activity?.prospects,
  numeratorLabel: "Booked Meetings",
  denominatorLabel: "Prospects",
  definition: "Booked Meetings / Prospects Contacted",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 141-149`.
7. **Required assumptions:** Booked meetings originated from the reported `prospects` cohort.
8. **Valid input domain:** $N_{\text{booked}} \ge 0,\; N_{\text{prospects}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `prospects = 0` $\to$ `UNAVAILABLE`; `booked > prospects` $\to$ `INCOMPATIBLE`.
11. **Worked numerical example:** $120 / 1000 = 0.12$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Returned on `0–1` scale while planning `assumptions.contactToBookingRate` is `0–100`; downstream UI must multiply by 100 for comparison.
14. **Recommended improvements:** Consider exposing `ratePct` or documenting `0–1` vs `0–100` contract prominently.
- **Classification:** `Established sales-planning calculation`

---

#### `F-HIST-04` — Historical Meeting Attendance Rate (`attendanceRate`)
1. **Mathematical notation:** $\hat{r}_{att} = \frac{N_{\text{attended}}}{N_{\text{booked}}}$.
2. **Variable definitions:** $N_{\text{attended}}$ (`currentActivity.attendedMeetings`), $N_{\text{booked}}$ (`currentActivity.bookedMeetings`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Observed show rate for booked meetings.
5. **Exact implemented code excerpt:**
```ts
{
  key: "attendanceRate",
  label: "Meeting Attendance Rate",
  numerator: activity?.attendedMeetings,
  denominator: activity?.bookedMeetings,
  numeratorLabel: "Attended Meetings",
  denominatorLabel: "Booked Meetings",
  definition: "Attended Meetings / Booked Meetings",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 150-158`.
7. **Required assumptions:** Attended meetings correspond to the booked meetings cohort (cross-period rescheduled meetings can cause `rate > 1`).
8. **Valid input domain:** $N_{\text{attended}} \ge 0,\; N_{\text{booked}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `booked = 0` $\to$ `UNAVAILABLE`; `attended > booked` $\to$ `INCOMPATIBLE`.
11. **Worked numerical example:** $90 / 120 = 0.75$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Period-end carryovers (booked late Q1, attended early Q2) distort period ratios.
14. **Recommended improvements:** None beyond existing cohort warning.
- **Classification:** `Established sales-planning calculation`

---

#### `F-HIST-05` — Historical Qualification Rate (`qualificationRate`)
1. **Mathematical notation:** $\hat{r}_{qual} = \frac{N_{\text{qualified}}}{N_{\text{attended}}}$.
2. **Variable definitions:** $N_{\text{qualified}}$ (`currentActivity.qualifiedOpportunities`), $N_{\text{attended}}$ (`currentActivity.attendedMeetings`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Observed conversion of attended meetings into qualified sales opportunities.
5. **Exact implemented code excerpt:**
```ts
{
  key: "qualificationRate",
  label: "Qualification Rate",
  numerator: activity?.qualifiedOpportunities,
  denominator: activity?.attendedMeetings,
  numeratorLabel: "Qualified Opportunities",
  denominatorLabel: "Attended Meetings",
  definition: "Qualified Opportunities / Attended Meetings",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 159-167`.
7. **Required assumptions:** At most 1 qualified opportunity per attended meeting in cohort.
8. **Valid input domain:** $N_{\text{qualified}} \ge 0,\; N_{\text{attended}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `attended = 0` $\to$ `UNAVAILABLE`; `qualified > attended` $\to$ `INCOMPATIBLE`.
11. **Worked numerical example:** $45 / 90 = 0.5$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Multi-opportunity deals or expansion deals from one meeting trigger `INCOMPATIBLE` even in a valid cohort.
14. **Recommended improvements:** Clarify 1:1 opportunity-to-meeting assumption.
- **Classification:** `Established sales-planning calculation`

---

#### `F-HIST-06` — Historical Proposal Conversion Rate (`proposalConversionRate`)
1. **Mathematical notation:** $\hat{r}_{prop} = \frac{N_{\text{proposals}}}{N_{\text{qualified}}}$.
2. **Variable definitions:** $N_{\text{proposals}}$ (`extendedActivity.proposalsSent`), $N_{\text{qualified}}$ (`currentActivity.qualifiedOpportunities`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Proportion of qualified opportunities that reach the proposal-sent stage.
5. **Exact implemented code excerpt:**
```ts
{
  key: "proposalConversionRate",
  label: "Proposal Conversion Rate",
  numerator: extended?.proposalsSent,
  denominator: activity?.qualifiedOpportunities,
  numeratorLabel: "Proposals Sent",
  denominatorLabel: "Qualified Opportunities",
  definition: "Proposals Sent / Qualified Opportunities",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 168-176`.
7. **Required assumptions:** At most 1 proposal counted per qualified opportunity.
8. **Valid input domain:** $N_{\text{proposals}} \ge 0,\; N_{\text{qualified}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `qualified = 0` $\to$ `UNAVAILABLE`; `proposals > qualified` $\to$ `INCOMPATIBLE`.
11. **Worked numerical example:** $10 / 45 = 0.2222222222222222$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Sending revised proposals on the same opportunity violates `proposals <= qualified`.
14. **Recommended improvements:** Document that `proposalsSent` means opportunities reaching proposal stage, not document revision count.
- **Classification:** `Established sales-planning calculation`

---

#### `F-HIST-07` — Historical Proposal Win Rate (`proposalWinRate`)
1. **Mathematical notation:** $\hat{r}_{pwin} = \frac{N_{\text{won}}}{N_{\text{proposals}}}$.
2. **Variable definitions:** $N_{\text{won}}$ (`currentActivity.wonDeals`), $N_{\text{proposals}}$ (`extendedActivity.proposalsSent`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Close rate conditioned on having sent a proposal.
5. **Exact implemented code excerpt:**
```ts
{
  key: "proposalWinRate",
  label: "Proposal Win Rate",
  numerator: activity?.wonDeals,
  denominator: extended?.proposalsSent,
  numeratorLabel: "Won Deals",
  denominatorLabel: "Proposals Sent",
  definition: "Won Deals / Proposals Sent",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 177-185`.
7. **Required assumptions:** Every won deal received a counted proposal in the same cohort.
8. **Valid input domain:** $N_{\text{won}} \ge 0,\; N_{\text{proposals}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `proposalsSent = 0` $\to$ `UNAVAILABLE`; `wonDeals > proposalsSent` $\to$ `INCOMPATIBLE`.
11. **Worked numerical example:** $5 / 10 = 0.5$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Self-serve or direct-close deals bypassing formal proposals cause `rate > 1`.
14. **Recommended improvements:** None beyond existing warnings.
- **Classification:** `Established sales-planning calculation`

---

#### `F-HIST-08` — Historical Opportunity Win Rate (`opportunityWinRate`)
1. **Mathematical notation:** $\hat{r}_{win} = \frac{N_{\text{won}}}{N_{\text{qualified}}}$.
2. **Variable definitions:** $N_{\text{won}}$ (`currentActivity.wonDeals`), $N_{\text{qualified}}$ (`currentActivity.qualifiedOpportunities`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Overall win rate from qualified opportunity to closed-won deal.
5. **Exact implemented code excerpt:**
```ts
{
  key: "opportunityWinRate",
  label: "Opportunity Win Rate",
  numerator: activity?.wonDeals,
  denominator: activity?.qualifiedOpportunities,
  numeratorLabel: "Won Deals",
  denominatorLabel: "Qualified Opportunities",
  definition: "Won Deals / Qualified Opportunities",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 186-194`.
7. **Required assumptions:** Won deals originate from the same cohort of qualified opportunities (especially sensitive to sales cycle lag).
8. **Valid input domain:** $N_{\text{won}} \ge 0,\; N_{\text{qualified}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `qualified = 0` $\to$ `UNAVAILABLE`; `wonDeals > qualified` $\to$ `INCOMPATIBLE`.
11. **Worked numerical example:** $11 / 45 = 0.24444444444444444$.
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Ignores open/in-flight opportunities (treating unresolved opps as losses if cohort isn't fully matured).
14. **Recommended improvements:** Warn that immature cohorts understate true eventual win rate.
- **Classification:** `Established sales-planning calculation`

---

#### `F-HIST-09` — Historical Overall Prospect-to-Deal Rate (`overallProspectToDealRate`)
1. **Mathematical notation:** $\hat{r}_{\text{overall}} = \frac{N_{\text{won}}}{N_{\text{prospects}}}$.
2. **Variable definitions:** $N_{\text{won}}$ (`currentActivity.wonDeals`), $N_{\text{prospects}}$ (`currentActivity.prospects`).
3. **Units:** Decimal ratio (`0–1`, or `>1` if `INCOMPATIBLE`).
4. **Derivation/explanation:** Direct end-to-end historical yield from top-of-funnel prospects to closed-won deals.
5. **Exact implemented code excerpt:**
```ts
{
  key: "overallProspectToDealRate",
  label: "Overall Prospect-to-Deal Rate",
  numerator: activity?.wonDeals,
  denominator: activity?.prospects,
  numeratorLabel: "Won Deals",
  denominatorLabel: "Prospects",
  definition: "Won Deals / Prospects Contacted",
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/historical.ts:70-107, 195-203`.
7. **Required assumptions:** Single-cohort linkage across the full sales cycle.
8. **Valid input domain:** $N_{\text{won}} \ge 0,\; N_{\text{prospects}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `prospects = 0` $\to$ `UNAVAILABLE`; `wonDeals > prospects` $\to$ `INCOMPATIBLE`.
11. **Worked numerical example:** $11 / 1000 = 0.011$ (`1.1%`).
12. **Independent verification result:** **Verified.**
13. **Business limitations:** Highly sensitive to sales cycle lag when `salesCycleDays > planningHorizonDays`.
14. **Recommended improvements:** Cross-reference `salesCycle.exceedsHorizon` in historical warnings when `isCohortConfirmed` is false.
- **Classification:** `Established sales-planning calculation`

---

### Group E — Current vs. Required Stage Comparison (`src/lib/calculator/comparison.ts`)

#### `F-COMP-01` — Confirmed Stage Absolute Gap (`absoluteGap`)
1. **Mathematical notation:** $\Delta_k^{\text{abs}} = \text{required}_k - \text{current}_k$ (gated by `currentComparisonConfirmed === true`).
2. **Variable definitions:** $\text{required}_k$: required stage count; $\text{current}_k$: confirmed current stage count; $\Delta_k^{\text{abs}}$ (`absoluteGap`).
3. **Units:** Whole stage units (signed integer; positive = shortfall, negative = surplus).
4. **Derivation/explanation:** Signed difference between modeled requirement and observed current volume for stage $k$.
5. **Exact implemented code excerpt:**
```ts
const absoluteGap = required - rawCurrent;
```
6. **Exact source file & line numbers:** `src/lib/calculator/comparison.ts:51`.
7. **Required assumptions:** `currentComparisonConfirmed === true` and `currentActivity[stage]` is comparable to the active mode (`total` or `gap`).
8. **Valid input domain:** $\text{required}_k \in \mathbb{Z}_{\ge 0}$, $\text{current}_k \in \mathbb{Z}_{\ge 0}$.
9. **Rounding behavior:** Exact integer subtraction.
10. **Boundary conditions:** Unconfirmed $\to$ `null` (`INCOMPATIBLE` if current supplied, `UNAVAILABLE` otherwise); missing/invalid current $\to$ `null`; surplus (`current > required`) $\to$ negative integer.
11. **Worked numerical example:** `required = 160`, `current = 180` $\implies \Delta_k^{\text{abs}} = -20$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** When `mode === "gap"`, `required` is incremental activity for the gap while `currentActivity` may represent total period activity to date, creating a potential apples-to-oranges comparison unless the user confirms incremental comparability.
14. **Recommended improvements:** Explicitly clarify in UI confirmation prompt whether `currentActivity` is being compared against `totalTarget` or `incrementalGap`.
- **Classification:** `Standard arithmetic identity`

---

#### `F-COMP-02` — Confirmed Stage Additional Volume Needed (`additionalNeeded`)
1. **Mathematical notation:** $\Delta_k^+ = \max(0,\; \Delta_k^{\text{abs}}) = \max(0,\; \text{required}_k - \text{current}_k)$.
2. **Variable definitions:** $\Delta_k^{\text{abs}}$, $\Delta_k^+$ (`additionalNeeded`).
3. **Units:** Whole stage units ($\ge 0$).
4. **Derivation/explanation:** Non-negative remaining activity deficit per stage.
5. **Exact implemented code excerpt:**
```ts
const additionalNeeded = Math.max(0, absoluteGap);
```
6. **Exact source file & line numbers:** `src/lib/calculator/comparison.ts:52`.
7. **Required assumptions:** Same as `F-COMP-01`.
8. **Valid input domain:** $\Delta_k^{\text{abs}} \in \mathbb{Z}$.
9. **Rounding behavior:** Exact integer.
10. **Boundary conditions:** Surplus (`absoluteGap < 0`) $\to 0$; unconfirmed/missing $\to$ `null`.
11. **Worked numerical example:** $\max(0, -20) = 0$; $\max(0, 50) = 50$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Same as `F-COMP-01`.
14. **Recommended improvements:** Same as `F-COMP-01`.
- **Classification:** `Standard arithmetic identity`

---

#### `F-COMP-03` — Confirmed Stage Achievement Percentage (`achievementPercentage`)
1. **Mathematical notation:** $P_k^{\text{ach}} = \begin{cases} \operatorname{round}_{10}\!\left(\frac{\text{current}_k}{\text{required}_k} \times 100\right) & \text{if } \text{required}_k > 0 \\ \text{null} & \text{if } \text{required}_k \le 0 \end{cases}$
2. **Variable definitions:** $\text{current}_k$, $\text{required}_k$, $P_k^{\text{ach}}$ (`achievementPercentage`).
3. **Units:** Percentage (`%`, `0–100+`).
4. **Derivation/explanation:** Share of required stage count already achieved by confirmed current activity.
5. **Exact implemented code excerpt:**
```ts
const ratio = required > 0 ? safeDivide(rawCurrent, required) : null;
const achievementPercentage = ratio === null ? null : Number((ratio * 100).toFixed(10));
```
6. **Exact source file & line numbers:** `src/lib/calculator/comparison.ts:53-54`.
7. **Required assumptions:** Same as `F-COMP-01`.
8. **Valid input domain:** $\text{current}_k \in \mathbb{Z}_{\ge 0}$, $\text{required}_k \in \mathbb{Z}_{>0}$.
9. **Rounding behavior:** `.toFixed(10)` on the percentage.
10. **Boundary conditions:** `required = 0` (e.g., `gap` mode when target covered) $\to$ `null` with explanatory warning; `current = 0, required > 0` $\to 0$; surplus $\to >100$.
11. **Worked numerical example:** $120 / 160 \times 100 = 75$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Does not adjust for timing/stage velocity.
14. **Recommended improvements:** None required.
- **Classification:** `Standard arithmetic identity`

---

### Group F — Sales Unit Economics (`src/lib/calculator/economics.ts`)

#### `F-ECON-01` — Implied or Supplied Customer Acquisition Cost (`cac`)
1. **Mathematical notation:**
   $$\text{CAC} = \begin{cases} \frac{S_{\text{acq}}}{W} & \text{if } S_{\text{acq}} \text{ supplied},\; \text{valid},\; W > 0 \\ \text{CAC}_{\text{exp}} & \text{else if } \text{CAC}_{\text{exp}} \text{ supplied} \\ \text{null} & \text{otherwise} \end{cases}$$
2. **Variable definitions:** $S_{\text{acq}}$ (`economics.acquisitionSpend`), $W$ (`requiredFunnel.wonDeals`), $\text{CAC}_{\text{exp}}$ (`economics.expectedCac`).
3. **Units:** Selected `currency` per won deal.
4. **Derivation/explanation:** Computes implied CAC if total `acquisitionSpend` delivers the required `wonDeals`; falls back to user-supplied `expectedCac`.
5. **Exact implemented code excerpt:**
```ts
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
  ...
}
// lines 73-80:
const cac = computeUnitCostFromSpend(spend, funnel.wonDeals, "won deal", resultValid, econ?.expectedCac, "expectedCac");
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:26-58, 73-80`.
7. **Required assumptions:** `acquisitionSpend` is the total acquisition spend attributable to producing `funnel.wonDeals` (not just historical spend for already-closed deals, and aligned with `mode`).
8. **Valid input domain:** $S_{\text{acq}} \in [0, 10^{12}]$, $W \in \mathbb{Z}_{>0}$, $\text{CAC}_{\text{exp}} \in [0, 10^{12}]$.
9. **Rounding behavior:** Unrounded IEEE-754 float.
10. **Boundary conditions:** `spend = 0, W > 0` $\to 0$; `spend` supplied and `W = 0` (`relevantRevenue = 0`) with no fallback $\to$ `UNAVAILABLE`; `spend` supplied and `W = 0` with `expectedCac` supplied $\to$ returns `expectedCac`; invalid funnel with `expectedCac` $\to$ returns `expectedCac`.
11. **Worked numerical example:** $S_{\text{acq}} = 30{,}000,\; W = 15 \implies \text{CAC} = 2{,}000$.
12. **Independent verification result:** **Arithmetically exact**, **semantically flawed** when combined with `F-ECON-06`/`F-ECON-07`: `additionalAcquisitionBudget` treats `spend` as *current* spend while `cac` divides `spend` by *future required* `wonDeals`, and ignores `expectedCac` if `spend` is present.
13. **Business limitations:** Only reflects direct `acquisitionSpend` (excludes SDR/AE salaries, software, overhead unless user includes them in `acquisitionSpend`); creates internal contradiction when both `acquisitionSpend` and `expectedCac` are entered.
14. **Recommended improvements:** Separate `impliedCacAtCurrentSpend` from `expectedCac`, or only divide `spend` by *current observed* `wonDeals` (when confirmed) rather than future *required* `wonDeals`.
- **Classification:** `Established financial or unit-economics calculation`

---

#### `F-ECON-02` — Cost per Booked Meeting (`costPerBookedMeeting`)
1. **Mathematical notation:**
   $$c_{\text{book}} = \begin{cases} \frac{S_{\text{acq}}}{M_{\text{book}}} & \text{if } S_{\text{acq}} \text{ supplied},\; \text{valid},\; M_{\text{book}} > 0 \\ c_{\text{book,sup}} & \text{else if } c_{\text{book,sup}} \text{ supplied} \\ \text{null} & \text{otherwise} \end{cases}$$
2. **Variable definitions:** $S_{\text{acq}}$ (`acquisitionSpend`), $M_{\text{book}}$ (`requiredFunnel.bookedMeetings`), $c_{\text{book,sup}}$ (`economics.costPerBookedMeeting`).
3. **Units:** Selected `currency` per booked meeting.
4. **Derivation/explanation:** Average acquisition spend per required booked meeting, or user-supplied unit cost fallback.
5. **Exact implemented code excerpt:**
```ts
const costPerBookedMeeting = computeUnitCostFromSpend(
  spend,
  funnel.bookedMeetings,
  "booked meeting",
  resultValid,
  econ?.costPerBookedMeeting,
  "costPerBookedMeeting"
);
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:26-58, 82-89`.
7. **Required assumptions:** `acquisitionSpend` covers the full funnel up to `bookedMeetings` without lag mismatch.
8. **Valid input domain:** $S_{\text{acq}} \in [0, 10^{12}]$, $M_{\text{book}} \in \mathbb{Z}_{>0}$, fallback $\in [0, 10^{12}]$.
9. **Rounding behavior:** Unrounded IEEE-754 float.
10. **Boundary conditions:** `M_book = 0` without fallback $\to$ `UNAVAILABLE`; `spend` absent with fallback $\to$ fallback.
11. **Worked numerical example:** $30{,}000 / 160 = 187.50$.
12. **Independent verification result:** **Exact arithmetic**; same spend/target attribution limitation as `F-ECON-01`.
13. **Business limitations:** Direct outreach spend only unless fully loaded by user.
14. **Recommended improvements:** Same as `F-ECON-01`.
- **Classification:** `Established financial or unit-economics calculation`

---

#### `F-ECON-03` — Cost per Attended Meeting (`costPerAttendedMeeting`)
1. **Mathematical notation:** $c_{\text{att}} = \begin{cases} \frac{S_{\text{acq}}}{M_{\text{att}}} & \text{if } S_{\text{acq}} \text{ supplied},\; \text{valid},\; M_{\text{att}} > 0 \\ \text{null} & \text{otherwise} \end{cases}$
2. **Variable definitions:** $S_{\text{acq}}$, $M_{\text{att}}$ (`requiredFunnel.attendedMeetings`).
3. **Units:** Selected `currency` per attended meeting.
4. **Derivation/explanation:** Spend divided by required attended meetings (no user fallback field exists in `OptionalEconomicsInput`).
5. **Exact implemented code excerpt:**
```ts
const costPerAttendedMeeting = computeUnitCostFromSpend(
  spend,
  funnel.attendedMeetings,
  "attended meeting",
  resultValid
);
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:26-58, 91-96`.
7. **Required assumptions:** Same as `F-ECON-01`.
8. **Valid input domain:** $S_{\text{acq}} \in [0, 10^{12}]$, $M_{\text{att}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `spend` missing or $M_{\text{att}} = 0$ $\to$ `UNAVAILABLE`.
11. **Worked numerical example:** $30{,}000 / 120 = 250$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Same as `F-ECON-01`.
14. **Recommended improvements:** Same as `F-ECON-01`.
- **Classification:** `Established financial or unit-economics calculation`

---

#### `F-ECON-04` — Cost per Qualified Opportunity (`costPerQualifiedOpportunity`)
1. **Mathematical notation:**
   $$c_{\text{qual}} = \begin{cases} \frac{S_{\text{acq}}}{Q} & \text{if } S_{\text{acq}} \text{ supplied},\; \text{valid},\; Q > 0 \\ c_{\text{qual,sup}} & \text{else if } c_{\text{qual,sup}} \text{ supplied} \\ \text{null} & \text{otherwise} \end{cases}$$
2. **Variable definitions:** $S_{\text{acq}}$, $Q$ (`requiredFunnel.qualifiedOpportunities`), $c_{\text{qual,sup}}$ (`economics.costPerQualifiedOpportunity`).
3. **Units:** Selected `currency` per qualified opportunity.
4. **Derivation/explanation:** Spend per required qualified opportunity, with optional user-supplied fallback.
5. **Exact implemented code excerpt:**
```ts
const costPerQualifiedOpportunity = computeUnitCostFromSpend(
  spend,
  funnel.qualifiedOpportunities,
  "qualified opportunity",
  resultValid,
  econ?.costPerQualifiedOpportunity,
  "costPerQualifiedOpportunity"
);
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:26-58, 98-105`.
7. **Required assumptions:** Same as `F-ECON-01`.
8. **Valid input domain:** $S_{\text{acq}} \in [0, 10^{12}]$, $Q > 0$, fallback $\in [0, 10^{12}]$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** `Q = 0` without fallback $\to$ `UNAVAILABLE`.
11. **Worked numerical example:** $30{,}000 / 60 = 500$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Same as `F-ECON-01`.
14. **Recommended improvements:** Same as `F-ECON-01`.
- **Classification:** `Established financial or unit-economics calculation`

---

#### `F-ECON-05` — Gross Profit per Deal (`grossProfitPerDeal`)
1. **Mathematical notation:** $\text{GP}_{\text{deal}} = V_{\text{deal}} \times \operatorname{percentageToDecimal}(m_{\text{gross}})$.
2. **Variable definitions:** $V_{\text{deal}}$ (`averageDealValue`), $m_{\text{gross}}$ (`economics.grossMarginRate`, `%`).
3. **Units:** Selected `currency` per deal.
4. **Derivation/explanation:** Single-deal gross contribution margin before acquisition, selling, and general administrative overhead.
5. **Exact implemented code excerpt:**
```ts
const marginDecimal = percentageToDecimal(econ.grossMarginRate);
grossProfitPerDeal = availableMetric(input.averageDealValue * marginDecimal, [
  `Average deal value (${input.averageDealValue}) * grossMarginRate (${econ.grossMarginRate}%).`,
]);
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:107-119`.
7. **Required assumptions:** `averageDealValue` is recognized/contracted revenue per deal (fails if `revenueMeasurement === "gross_pipeline"`), and `grossMarginRate` represents COGS/service-delivery margin.
8. **Valid input domain:** $V_{\text{deal}} > 0$, $m_{\text{gross}} \in [0, 100]$.
9. **Rounding behavior:** `percentageToDecimal` at 12 decimals; product unrounded.
10. **Boundary conditions:** $V_{\text{deal}} \le 0$ or `grossMarginRate` missing $\to$ `UNAVAILABLE`; `grossMarginRate = 0` $\to 0$; `100` $\to V_{\text{deal}}$.
11. **Worked numerical example:** $25{,}000 \times 0.70 = 17{,}500$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** **Gross profit $\ne$ net profit** (excludes fixed opex, sales payroll/commissions, and CAC); for recurring ARR (`booked_arr`), single-year gross profit ignores multi-year lifetime (`customerValueHorizonMonths` is unused!).
14. **Recommended improvements:** Label clearly as single-period gross contribution margin; either utilize `customerValueHorizonMonths` for multi-month LTV (if churn/retention are added) or remove the unused input field.
- **Classification:** `Established financial or unit-economics calculation`

---

#### `F-ECON-06` — Estimated Required Acquisition Spend (`estimatedRequiredAcquisitionSpend`)
1. **Mathematical notation:**
   $$S_{\text{req}} = \begin{cases} 0 & \text{if valid and } R_{\text{rel}} = 0 \\ W \cdot \text{CAC}_{\text{exp}} & \text{else if } \text{CAC}_{\text{exp}} \text{ defined} \\ Q \cdot c_{\text{qual,sup}} & \text{else if } c_{\text{qual,sup}} \text{ defined} \\ M_{\text{book}} \cdot c_{\text{book,sup}} & \text{else if } c_{\text{book,sup}} \text{ defined} \\ \text{null} & \text{otherwise} \end{cases}$$
2. **Variable definitions:** $W, Q, M_{\text{book}}$ (required funnel counts), $\text{CAC}_{\text{exp}}, c_{\text{qual,sup}}, c_{\text{book,sup}}$ (supplied unit costs).
3. **Units:** Selected `currency`.
4. **Derivation/explanation:** Multiplies the required funnel volume at the deepest supplied unit-cost stage by that unit cost.
5. **Exact implemented code excerpt:**
```ts
  } else if (result.relevantRevenue === 0) {
    estimatedRequiredAcquisitionSpend = availableMetric(0, [ ... ]);
  } else if (econ?.expectedCac !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(funnel.wonDeals * econ.expectedCac, [ ... ]);
  } else if (econ?.costPerQualifiedOpportunity !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(
      funnel.qualifiedOpportunities * econ.costPerQualifiedOpportunity, [ ... ]);
  } else if (econ?.costPerBookedMeeting !== undefined) {
    estimatedRequiredAcquisitionSpend = availableMetric(
      funnel.bookedMeetings * econ.costPerBookedMeeting, [ ... ]);
  } else {
    estimatedRequiredAcquisitionSpend = unavailableMetric( ... );
  }
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:121-152`.
7. **Required assumptions:** Linear unit cost scaling (zero diminishing returns or volume discounts); highest-priority supplied unit cost is authoritative.
8. **Valid input domain:** Valid funnel; unit costs $\in [0, 10^{12}]$.
9. **Rounding behavior:** Exact product of integer count and float unit cost.
10. **Boundary conditions:** `relevantRevenue = 0` $\to 0$; invalid funnel $\to$ `UNAVAILABLE`; only `acquisitionSpend` supplied $\to$ `UNAVAILABLE`.
11. **Worked numerical example:** $W = 15,\; \text{CAC}_{\text{exp}} = 2{,}500 \implies S_{\text{req}} = 37{,}500$.
12. **Independent verification result:** **Exact** relative to its priority cascade.
13. **Business limitations:** Silently ignores `costPerQualifiedOpportunity` and `costPerBookedMeeting` if `expectedCac` is also supplied, without validating consistency ($c_{\text{book}} / (r_{att} r_{qual} r_{win}) \approx \text{CAC}_{\text{exp}}$). Also, due to `ceilActivity` rounding at intermediate stages, `wonDeals * expectedCac` can differ slightly from `bookedMeetings * (expectedCac * rAtt * rQual * rWin)`.
14. **Recommended improvements:** Warn if multiple conflicting unit-cost assumptions are provided simultaneously.
- **Classification:** `Established financial or unit-economics calculation`

---

#### `F-ECON-07` — Additional Acquisition Budget (`additionalAcquisitionBudget`)
1. **Mathematical notation:** $B_{\text{add}} = \max(0,\; S_{\text{req}} - S_{\text{acq}})$.
2. **Variable definitions:** $S_{\text{req}}$ (`estimatedRequiredAcquisitionSpend`), $S_{\text{acq}}$ (`economics.acquisitionSpend`).
3. **Units:** Selected `currency`.
4. **Derivation/explanation:** Incremental acquisition budget needed beyond already-allocated/current `acquisitionSpend`.
5. **Exact implemented code excerpt:**
```ts
additionalAcquisitionBudget = availableMetric(
  Math.max(0, estimatedRequiredAcquisitionSpend.value - spend),
  [`max(0, estimatedRequiredAcquisitionSpend (${estimatedRequiredAcquisitionSpend.value}) - current acquisitionSpend (${spend})).`]
);
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:154-172`.
7. **Required assumptions:** `acquisitionSpend` is *current* budget toward the active mode's required funnel (which conflicts with `F-ECON-01..04`).
8. **Valid input domain:** Both $S_{\text{req}}$ and $S_{\text{acq}}$ available and $\ge 0$.
9. **Rounding behavior:** Exact subtraction.
10. **Boundary conditions:** $S_{\text{acq}} \ge S_{\text{req}} \to 0$; either unavailable $\to$ `UNAVAILABLE`.
11. **Worked numerical example:** $\max(0,\; 37{,}500 - 30{,}000) = 7{,}500$.
12. **Independent verification result:** **Exact** subtraction; suffers from numerator-semantics conflict with `F-ECON-01`.
13. **Business limitations:** If `mode === "gap"`, `acquisitionSpend` may represent total-period budget rather than gap-only budget.
14. **Recommended improvements:** Clarify whether `acquisitionSpend` applies to `totalTarget` or `incrementalGap`.
- **Classification:** `Established financial or unit-economics calculation`

---

#### `F-ECON-08` — Nominal Pipeline Coverage Ratio (`nominalPipelineCoverage`)
1. **Mathematical notation:** $\text{Cov}_{\text{pipe}} = \begin{cases} \frac{V_{\text{pipe}}}{R_{\text{rel}}} & \text{if valid and } R_{\text{rel}} \neq 0 \\ \text{null} & \text{otherwise} \end{cases}$
2. **Variable definitions:** $V_{\text{pipe}}$ (`nominalQualifiedPipelineValue` $= Q \cdot V_{\text{deal}}$), $R_{\text{rel}}$ (`relevantRevenue`).
3. **Units:** Dimensionless multiple (e.g., `4.0` = `4.0x`).
4. **Derivation/explanation:** Approximately $1 / r_{win}$ (exact $1/r_{win}$ modulo integer `ceilActivity` rounding on $W$ and $Q$).
5. **Exact implemented code excerpt:**
```ts
const coverage = safeDivide(result.nominalQualifiedPipelineValue, result.relevantRevenue);
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:174-190`.
7. **Required assumptions:** `relevantRevenue` is closed-won revenue (not gross pipeline); uniform `averageDealValue`.
8. **Valid input domain:** Valid funnel with $R_{\text{rel}} > 0$.
9. **Rounding behavior:** Unrounded float.
10. **Boundary conditions:** $R_{\text{rel}} = 0$ or invalid funnel $\to$ `UNAVAILABLE`; `opportunityWinRate = 100%` with exact multiple $\to 1.0$.
11. **Worked numerical example:** $1{,}500{,}000 / 375{,}000 = 4.0$ (`4.0x`).
12. **Independent verification result:** **Exact.** Note: for small deals/revenues where `ceilActivity` rounds up, coverage can be significantly larger than $1/r_{win}$ (e.g., $R_{\text{rel}} = 10{,}000, V_{\text{deal}} = 25{,}000, r_{win} = 0.25 \implies W=1, Q=4, V_{\text{pipe}} = 100{,}000 \implies \text{Cov} = 10.0\text{x}$).
13. **Business limitations:** Semantically meaningless if `revenueMeasurement === "gross_pipeline"`.
14. **Recommended improvements:** Gate or adapt when `revenueMeasurement === "gross_pipeline"`.
- **Classification:** `Established financial or unit-economics calculation`

---

#### `F-ECON-09` — Single-Deal Break-Even Acquisition Cost (`breakEvenAcquisitionCost`)
1. **Mathematical notation:** $\text{CAC}_{\text{BE}} = \text{GP}_{\text{deal}} = V_{\text{deal}} \cdot \operatorname{percentageToDecimal}(m_{\text{gross}})$.
2. **Variable definitions:** $\text{GP}_{\text{deal}}$ (`grossProfitPerDeal`).
3. **Units:** Selected `currency` per deal.
4. **Derivation/explanation:** Maximum CAC at which single-deal gross margin covers direct acquisition cost (explicitly avoids fabricating LTV).
5. **Exact implemented code excerpt:**
```ts
const breakEvenAcquisitionCost: EconomicsMetricResult =
  grossProfitPerDeal.status === "AVAILABLE" && grossProfitPerDeal.value !== null
    ? availableMetric(grossProfitPerDeal.value, [
        "Single-deal break-even CAC equals gross profit per deal (no LTV fabricated).",
      ])
    : unavailableMetric(
        "Gross profit per deal is unavailable to determine break-even acquisition cost."
      );
```
6. **Exact source file & line numbers:** `src/lib/calculator/economics.ts:192-199`.
7. **Required assumptions:** Single-transaction payback horizon (1 period / 1 contract term); zero non-COGS variable selling costs.
8. **Valid input domain:** Same as `F-ECON-05`.
9. **Rounding behavior:** Inherited from `F-ECON-05`.
10. **Boundary conditions:** `grossProfitPerDeal` unavailable $\to$ `UNAVAILABLE`; `grossMarginRate = 0` $\to 0$.
11. **Worked numerical example:** $\text{GP}_{\text{deal}} = 17{,}500 \implies \text{CAC}_{\text{BE}} = 17{,}500$.
12. **Independent verification result:** **Exact** identity relative to stated single-deal scope.
13. **Business limitations:** Understates break-even CAC for high-retention SaaS (`booked_arr`) if multi-year LTV applies, and overstates true net break-even because variable commissions/AE comp are excluded.
14. **Recommended improvements:** Explicitly distinguish gross-margin break-even from fully-loaded contribution-margin break-even.
- **Classification:** `Established financial or unit-economics calculation`

---

### Group G — Sales Capacity & Headcount (`src/lib/calculator/capacity.ts`)

#### `F-CAP-01` — Per-Rep Stage Workload (`prospectsPerRep`, `bookedMeetingsPerRep`, `attendedMeetingsPerRep`, `qualifiedOpportunitiesPerRep`)
1. **Mathematical notation:**
   $$w_k = \frac{\text{required}_k}{N_{\text{team}}}, \quad k \in \{\text{prospects}, \text{bookedMeetings}, \text{attendedMeetings}, \text{qualifiedOpportunities}\}$$
2. **Variable definitions:** $N_{\text{team}}$ (`businessContext.salesTeamSize`), $\text{required}_k$ (`requiredFunnel[k]`).
3. **Units:** Activity units per rep per `planningPeriod`.
4. **Derivation/explanation:** Uniform workload allocation across the active sales team.
5. **Exact implemented code excerpt:**
```ts
const prospectsPerRep = safeDivide(funnel.prospects, teamSize);
const bookedMeetingsPerRep = safeDivide(funnel.bookedMeetings, teamSize);
const attendedMeetingsPerRep = safeDivide(funnel.attendedMeetings, teamSize);
const qualifiedOpportunitiesPerRep = safeDivide(funnel.qualifiedOpportunities, teamSize);
```
6. **Exact source file & line numbers:** `src/lib/calculator/capacity.ts:46-49`.
7. **Required assumptions:** Homogeneous rep roles (ignores SDR vs AE specialization split) and full-period availability (no ramp/PTO adjustment).
8. **Valid input domain:** $N_{\text{team}} \in \mathbb{Z}_{>0}$ (max $100{,}000$), valid funnel.
9. **Rounding behavior:** Unrounded IEEE-754 float (fractional per-rep averages allowed).
10. **Boundary conditions:** `teamSize` missing or `<= 0` $\to$ `UNAVAILABLE`; invalid funnel $\to$ `UNAVAILABLE`.
11. **Worked numerical example:** $N_{\text{team}} = 4$, `prospects = 1334`, `booked = 160`, `attended = 120`, `qualified = 60` $\implies$ `333.5`, `40`, `30`, `15` per rep.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Assumes every rep executes every funnel stage equally.
14. **Recommended improvements:** Allow optional SDR vs AE role split in future versions.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-CAP-02` — Total Supplied Team Capacity (`totalSuppliedCapacity`)
1. **Mathematical notation:** $K_{\text{total}} = N_{\text{team}} \times K_{\text{rep}}$.
2. **Variable definitions:** $N_{\text{team}}$ (`salesTeamSize`), $K_{\text{rep}}$ (`businessContext.repCapacityPerPeriod`).
3. **Units:** Booked meetings per `planningPeriod` (assumed by `capacity.ts:68`, despite type doc allowing meetings or prospects).
4. **Derivation/explanation:** Aggregate team capacity implied by headcount and per-rep throughput.
5. **Exact implemented code excerpt:**
```ts
const totalSuppliedCapacity = teamSize * reportedCapacityPerRep;
```
6. **Exact source file & line numbers:** `src/lib/calculator/capacity.ts:67`.
7. **Required assumptions:** Linear scaling without coordination overhead; `repCapacityPerPeriod` measures **booked meetings** per rep.
8. **Valid input domain:** $N_{\text{team}} \in \mathbb{Z}_{>0}$, $K_{\text{rep}} \in \mathbb{Z}_{>0}$.
9. **Rounding behavior:** Exact integer product.
10. **Boundary conditions:** $K_{\text{rep}}$ missing or $\le 0$ $\to$ omitted (`additionalCapacityNeeded = null`).
11. **Worked numerical example:** $4 \times 20 = 80$ booked meetings capacity.
12. **Independent verification result:** **Exact arithmetic**, **unit-ambiguity bug** relative to `src/types/calculator.ts:77` (`"capacity per rep (meetings or prospects)"`).
13. **Business limitations:** If a user enters prospects per rep (e.g., `500`), `capacity.ts` compares `teamSize * 500` against `bookedMeetings`, vastly overstating meeting capacity.
14. **Recommended improvements:** Add an explicit `repCapacityUnit?: "bookedMeetings" | "prospects"` field or restrict the label/type strictly to booked meetings.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-CAP-03` — Additional Meeting Capacity Needed (`additionalCapacityNeeded`)
1. **Mathematical notation:** $K_{\text{add}} = \max(0,\; M_{\text{book}} - K_{\text{total}})$.
2. **Variable definitions:** $M_{\text{book}}$ (`requiredFunnel.bookedMeetings`), $K_{\text{total}}$ (`totalSuppliedCapacity`).
3. **Units:** Booked meetings per `planningPeriod`.
4. **Derivation/explanation:** Capacity shortfall in booked meetings between modeled requirement and team capacity.
5. **Exact implemented code excerpt:**
```ts
const additionalCapacityNeeded = Math.max(0, funnel.bookedMeetings - totalSuppliedCapacity);
```
6. **Exact source file & line numbers:** `src/lib/calculator/capacity.ts:68`.
7. **Required assumptions:** Same as `F-CAP-02`.
8. **Valid input domain:** $M_{\text{book}} \ge 0,\; K_{\text{total}} > 0$.
9. **Rounding behavior:** Exact integer subtraction.
10. **Boundary conditions:** $K_{\text{total}} \ge M_{\text{book}} \to 0$; missing `repCapacityPerPeriod` $\to$ `null`.
11. **Worked numerical example:** $\max(0,\; 160 - 80) = 80$ additional booked meetings needed.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Same unit ambiguity as `F-CAP-02`.
14. **Recommended improvements:** Same as `F-CAP-02`.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-CAP-04` — Required Team Size at Supplied Productivity (`requiredTeamSizeAtSuppliedProductivity`)
1. **Mathematical notation:** $N_{\text{req}} = \begin{cases} 0 & \text{if } M_{\text{book}} = 0 \\ \operatorname{ceilActivity}\!\left(\frac{M_{\text{book}}}{K_{\text{rep}}}\right) & \text{if } M_{\text{book}} > 0 \end{cases}$
2. **Variable definitions:** $M_{\text{book}}$ (`requiredFunnel.bookedMeetings`), $K_{\text{rep}}$ (`repCapacityPerPeriod`), $N_{\text{req}}$.
3. **Units:** Whole sales reps (integer headcount).
4. **Derivation/explanation:** Minimum integer number of reps needed at productivity $K_{\text{rep}}$ to absorb $M_{\text{book}}$.
5. **Exact implemented code excerpt:**
```ts
const requiredTeamSizeAtSuppliedProductivity =
  funnel.bookedMeetings === 0 ? 0 : ceilActivity(funnel.bookedMeetings / reportedCapacityPerRep);
```
6. **Exact source file & line numbers:** `src/lib/calculator/capacity.ts:69-70`.
7. **Required assumptions:** Instantaneous ramp (ignores hiring/onboarding lag) and `K_rep` measured in booked meetings.
8. **Valid input domain:** $M_{\text{book}} \in \mathbb{Z}_{\ge 0}$, $K_{\text{rep}} \in \mathbb{Z}_{>0}$ (max $10^9$).
9. **Rounding behavior:** `ceilActivity`.
10. **Boundary conditions:** $M_{\text{book}} = 0 \to 0$; `0 < M_book / K_rep <= 1e-9` (e.g. `1 / 1e9` if `repCapacityPerPeriod = 1e9`, `M_book = 1`) $\to$ returns **`0`** via `F-CONV-03` sub-epsilon bug!
11. **Worked numerical example:** $M_{\text{book}} = 160,\; K_{\text{rep}} = 20 \implies N_{\text{req}} = 8$ reps.
12. **Independent verification result:** **Verified**, subject to `ceilActivity` sub-$10^{-9}$ bug (possible if `M_book = 1` and `K_rep = 1e9`).
13. **Business limitations:** Ignores hiring/ramp time and unit ambiguity on `repCapacityPerPeriod`.
14. **Recommended improvements:** Fix `ceilActivity` sub-1 underflow and disambiguate capacity units.
- **Classification:** `Deterministic planning heuristic`

---

### Group H — Sales Cycle & Planning Horizon (`src/lib/calculator/sales-cycle.ts`, `src/lib/calculator/constants.ts`, `src/lib/calculator/funnel.ts`)

#### `F-CYCLE-01` — Planning Horizon Days & Exceeds-Horizon Timing Check (`PLANNING_HORIZON_DAYS`, `exceedsHorizon`)
1. **Mathematical notation:**
   $$H(\text{period}) = \begin{cases} 30 & \text{monthly} \\ 90 & \text{quarterly} \\ 365 & \text{annual} \end{cases}, \qquad \text{exceedsHorizon} = (T_{\text{cycle}} > H(\text{period}))$$
2. **Variable definitions:** $T_{\text{cycle}}$ (`businessContext.salesCycleDays`), $H$ (`planningHorizonDays`).
3. **Units:** Calendar days.
4. **Derivation/explanation:** Compares average deal cycle duration against fixed nominal period length to flag whether newly sourced prospects can realistically close within the reporting period.
5. **Exact implemented code excerpt:**
```ts
export const PLANNING_HORIZON_DAYS: Record<PlanningPeriod, number> = {
  monthly: 30,
  quarterly: 90,
  annual: 365,
};
// sales-cycle.ts:37
const exceedsHorizon = rawCycleDays > planningHorizonDays;
```
6. **Exact source file & line numbers:** `src/lib/calculator/constants.ts:6-10`, `src/lib/calculator/sales-cycle.ts:10, 20-37`, `src/lib/calculator/funnel.ts:90-93`.
7. **Required assumptions:** Nominal 30/90/365-day horizons (ignores leap years and 28/31-day months); cycle length measured from initial contact to close.
8. **Valid input domain:** `salesCycleDays` $\in \mathbb{Z} \cap [0, 3650]$ (`sales-cycle.ts` treats `<= 0` as `UNAVAILABLE`; `funnel.ts:91-93` only checks `> horizonDays`).
9. **Rounding behavior:** Exact integer comparison.
10. **Boundary conditions:** `salesCycleDays = 0` or missing $\to$ `UNAVAILABLE` (`exceedsHorizon = false`); `salesCycleDays === planningHorizonDays` $\to$ `exceedsHorizon = false`; `salesCycleDays > planningHorizonDays` $\to$ `exceedsHorizon = true`.
11. **Worked numerical example:** `planningPeriod = "quarterly"` ($H = 90$), $T_{\text{cycle}} = 120 \implies \text{exceedsHorizon} = \text{true}$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Strictly a binary warning—even if $T_{\text{cycle}} = 89$ days in a 90-day quarter, practically zero newly sourced prospects on days 2–90 will close in-quarter, yet `exceedsHorizon` is `false`. No pipeline lag / Little's Law adjustment is computed.
14. **Recommended improvements:** Consider adding an informational in-period capture fraction indicator (e.g., $\max(0, 1 - T_{\text{cycle}} / H)$ under uniform arrival) to warn even when $0 < T_{\text{cycle}} \le H$.
- **Classification:** `Deterministic planning heuristic`

---

### Group I — Scenario Modeling & Forward Projection (`src/lib/calculator/scenarios.ts`, `src/components/calculator/ScenarioSimulatorPanel.tsx`)

#### `F-SCEN-01` — Scenario Stage Volume, Pipeline Value & Gap Deltas (`computeDelta`)
1. **Mathematical notation:**
   $$\Delta_k = \text{modFunnel}[k] - \text{baseFunnel}[k], \quad \Delta V_{\text{pipe}} = V_{\text{pipe}}^{\text{mod}} - V_{\text{pipe}}^{\text{base}}, \quad \Delta G_{\text{rev}} = G_{\text{rev}}^{\text{mod}} - G_{\text{rev}}^{\text{base}}$$
   for $k \in \{\text{wonDeals}, \text{qualifiedOpportunities}, \text{attendedMeetings}, \text{bookedMeetings}, \text{prospects}\}$.
2. **Variable definitions:** `baselineResult`, `modifiedResult` (for active `baseline.mode`), corresponding `requiredFunnel` fields, `nominalQualifiedPipelineValue`, `revenueGap`.
3. **Units:** Stage deltas in whole units; `pipelineValueDelta` and `revenueGapDelta` in selected `currency`.
4. **Derivation/explanation:** Signed difference (`scenario - baseline`), so negative values indicate activity/pipeline savings when conversion or deal value improves.
5. **Exact implemented code excerpt:**
```ts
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
```
6. **Exact source file & line numbers:** `src/lib/calculator/scenarios.ts:62-89, 145-148, 198-199`.
7. **Required assumptions:** Both baseline and modified calculations are `VALID` (if modified is `IMPOSSIBLE`/`UNAVAILABLE`, `modFunnel` is all zeros, producing misleading negative deltas equal to `-baseFunnel` despite warnings!).
8. **Valid input domain:** `CalculatorResult` outputs from `calculateBothModes`.
9. **Rounding behavior:** Exact integer/float subtraction.
10. **Boundary conditions:** `type === "BASELINE"` $\to$ `deltaFromBaseline = null`; `modifiedResult.status !== "VALID"` $\to$ `modFunnel` is `{0,...,0}` so `dealsDelta = -baseFunnel.wonDeals` (not nulled out!).
11. **Worked numerical example:** Baseline `prospects = 1334`, improved `qualificationRate` ($50\% \to 65\%$) $\implies \text{attended} = \lceil 60 / 0.65 \rceil = 93$, $\text{booked} = \lceil 93 / 0.75 \rceil = 124$, $\text{prospects} = \lceil 124 / 0.12 \rceil = 1034 \implies \text{prospectsDelta} = 1034 - 1334 = -300$.
12. **Independent verification result:** **Verified**, with **status-guard defect**: when `modifiedResult.status !== "VALID"`, `computeDelta` still subtracts `0 - baseFunnel` rather than returning `null`.
13. **Business limitations:** UI (`ScenarioSimulatorPanel.tsx:522`) gates display on `isBaselineValid && isScenarioValid`, masking the engine-level zero-funnel delta issue in direct API callers.
14. **Recommended improvements:** Return `null` for `deltaFromBaseline` in `scenarios.ts` whenever `activeBaseline.status !== "VALID" || activeModified.status !== "VALID"`.
- **Classification:** `Standard arithmetic identity`

---

#### `F-SCEN-02` — Scenario Booked Meetings Reduction Percentage (`bookedMeetingsReductionPct`)
1. **Mathematical notation:**
   $$R_{\text{book}\%} = \begin{cases} \frac{\operatorname{round}\!\left(\frac{M_{\text{book}}^{\text{base}} - M_{\text{book}}^{\text{mod}}}{M_{\text{book}}^{\text{base}}} \times 10000\right)}{100} & \text{if } M_{\text{book}}^{\text{base}} > 0 \\ \text{null} & \text{otherwise} \end{cases}$$
2. **Variable definitions:** $M_{\text{book}}^{\text{base}}$ (`baseFunnel.bookedMeetings`), $M_{\text{book}}^{\text{mod}}$ (`modFunnel.bookedMeetings`).
3. **Units:** Percentage (`%`, positive = reduction, negative = increase).
4. **Derivation/explanation:** Percentage reduction in required booked meetings relative to baseline, rounded to 2 decimal places (`* 10000 / 100`).
5. **Exact implemented code excerpt:**
```ts
const bookedMeetingsReductionPct =
  baseFunnel.bookedMeetings > 0
    ? Math.round(
        ((baseFunnel.bookedMeetings - modFunnel.bookedMeetings) / baseFunnel.bookedMeetings) *
          10000
      ) / 100
    : null;
```
6. **Exact source file & line numbers:** `src/lib/calculator/scenarios.ts:69-75`.
7. **Required assumptions:** Both baseline and modified results are `VALID` and $M_{\text{book}}^{\text{base}} > 0$.
8. **Valid input domain:** $M_{\text{book}}^{\text{base}} \in \mathbb{Z}_{\ge 0}$, $M_{\text{book}}^{\text{mod}} \in \mathbb{Z}_{\ge 0}$.
9. **Rounding behavior:** `Math.round(x * 10000) / 100` (2 decimal places; half-up for positive, half-toward-$+\infty$ for negative!).
10. **Boundary conditions:** `baseFunnel.bookedMeetings === 0` $\to$ `null`; `modFunnel.bookedMeetings === 0` (including invalid modified scenario!) $\to$ `100%`; `mod > base` $\to$ negative `%`.
11. **Worked numerical example:** $(160 - 124) / 160 \times 100 = 22.5\%$.
12. **Independent verification result:** **Exact arithmetic**, inherits the `status !== "VALID"` defect (`100%` reduction when modified scenario has a 0% rate).
13. **Business limitations:** Sign convention (`(base - mod) / base` = positive reduction) is opposite to `bookedMeetingsDelta` (`mod - base` = negative delta).
14. **Recommended improvements:** Gate on both results being `VALID`.
- **Classification:** `Standard arithmetic identity`

---

#### `F-SCEN-03` — Forward-Modeled Expected Booked Meetings (`expectedBookedMeetings`)
1. **Mathematical notation:**
   $$\hat{M}_{\text{book}} = \begin{cases} \left\lfloor C_{\text{prosp}} \cdot r_{cb} \right\rfloor & \text{if } C_{\text{prosp}} \text{ supplied} \\ \left\lfloor C_{\text{meet}} \right\rfloor & \text{else if } C_{\text{meet}} \text{ supplied} \end{cases}$$
2. **Variable definitions:** $C_{\text{prosp}}$ (`overrides.prospectsCapacity`), $C_{\text{meet}}$ (`overrides.meetingCapacity`), $r_{cb} = \operatorname{percentageToDecimal}(\text{contactToBookingRate})$.
3. **Units:** Whole booked meetings (integer).
4. **Derivation/explanation:** Forward-propagates outreach volume through booking conversion (or takes meeting capacity directly), truncating down via `Math.floor` to avoid overstating whole deals/meetings.
5. **Exact implemented code excerpt:**
```ts
const expectedBookedMeetings = hasProspectCap
  ? Math.floor((overrides.prospectsCapacity as number) * bookingRate)
  : Math.floor(overrides.meetingCapacity as number);
```
6. **Exact source file & line numbers:** `src/lib/calculator/scenarios.ts:95-115`.
7. **Required assumptions:** `prospectsCapacity` overrides `meetingCapacity` if both are given; linear booking rate without saturation.
8. **Valid input domain:** $C_{\text{prosp}}, C_{\text{meet}} \ge 0$, finite.
9. **Rounding behavior:** Raw `Math.floor` **without** IEEE-754 epsilon tolerance.
10. **Boundary conditions:** Neither capacity given $\to$ `undefined`; capacity `= 0` or `bookingRate = 0` $\to 0$; exact product `100 * 0.29 = 28.999999999999996` $\to$ **`28` instead of `29`** (Finding 2.1 #3).
11. **Worked numerical example:** $1000 \times 0.12 = 120 \implies \lfloor 120 \rfloor = 120$. Counterexample: $100 \times 0.29 = 28.999999999999996 \implies \lfloor \cdot \rfloor = 28$ (should be `29`).
12. **Independent verification result:** **IEEE-754 underflow bug confirmed in Node.js** (`floorUnderflows` on `100*29%`, `100*57%`, `50*58%`, `90*70%`, etc.).
13. **Business limitations:** Deterministic floor truncation discards partial expected meetings, underestimating mean output on small capacities.
14. **Recommended improvements:** Replace raw `Math.floor(x)` with an epsilon-tolerant `floorActivity(x)` (snapping `Math.ceil(x) - x <= max(1e-9, |x| * 1e-14)` upward to `Math.ceil(x)`).
- **Classification:** `Deterministic planning heuristic`

---

#### `F-SCEN-04` — Forward-Modeled Expected Attended Meetings (`expectedAttendedMeetings`)
1. **Mathematical notation:** $\hat{M}_{\text{att}} = \left\lfloor \hat{M}_{\text{book}} \cdot r_{att} \right\rfloor$.
2. **Variable definitions:** $\hat{M}_{\text{book}}$ (`expectedBookedMeetings`), $r_{att} = \operatorname{percentageToDecimal}(\text{meetingAttendanceRate})$.
3. **Units:** Whole attended meetings (integer).
4. **Derivation/explanation:** Forward stage propagation with downward integer truncation.
5. **Exact implemented code excerpt:**
```ts
const expectedAttendedMeetings = Math.floor(expectedBookedMeetings * attendanceRate);
```
6. **Exact source file & line numbers:** `src/lib/calculator/scenarios.ts:117`.
7. **Required assumptions:** Conditional independence and stationary attendance rate.
8. **Valid input domain:** $\hat{M}_{\text{book}} \in \mathbb{Z}_{\ge 0}$, $r_{att} \in [0, 1]$.
9. **Rounding behavior:** Raw `Math.floor` without epsilon tolerance.
10. **Boundary conditions:** `0` if either factor `0`; `100%` $\to \hat{M}_{\text{book}}$; suffers from same IEEE-754 `Math.floor` underflow (e.g., $\hat{M}_{\text{book}} = 100, r_{att} = 0.57 \to 56$).
11. **Worked numerical example:** $\lfloor 120 \times 0.75 \rfloor = 90$.
12. **Independent verification result:** **Verified** with IEEE-754 `Math.floor` underflow defect.
13. **Business limitations:** Stage-by-stage `Math.floor` compounds downward bias (mirror image of stage-by-stage `ceilActivity` upward bias in reverse mode).
14. **Recommended improvements:** Add IEEE-754 epsilon tolerance to `Math.floor` and consider rounding only at final `expectedDeals` or documenting conservative stage flooring.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-SCEN-05` — Forward-Modeled Expected Qualified Opportunities (`expectedQualifiedOpportunities`)
1. **Mathematical notation:** $\hat{Q} = \left\lfloor \hat{M}_{\text{att}} \cdot r_{qual} \right\rfloor$.
2. **Variable definitions:** $\hat{M}_{\text{att}}$ (`expectedAttendedMeetings`), $r_{qual} = \operatorname{percentageToDecimal}(\text{qualificationRate})$.
3. **Units:** Whole qualified opportunities (integer).
4. **Derivation/explanation:** Forward propagation from attended meetings to qualified opportunities.
5. **Exact implemented code excerpt:**
```ts
const expectedQualifiedOpportunities = Math.floor(expectedAttendedMeetings * qualificationRate);
```
6. **Exact source file & line numbers:** `src/lib/calculator/scenarios.ts:118`.
7. **Required assumptions:** Stationary qualification rate; independent trials.
8. **Valid input domain:** $\hat{M}_{\text{att}} \in \mathbb{Z}_{\ge 0}$, $r_{qual} \in [0, 1]$.
9. **Rounding behavior:** Raw `Math.floor`.
10. **Boundary conditions:** Same as `F-SCEN-04`.
11. **Worked numerical example:** $\lfloor 90 \times 0.50 \rfloor = 45$.
12. **Independent verification result:** **Verified** with IEEE-754 `Math.floor` underflow defect.
13. **Business limitations:** Stage-by-stage compounding downward truncation.
14. **Recommended improvements:** Same as `F-SCEN-04`.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-SCEN-06` — Forward-Modeled Expected Won Deals (`expectedDeals`)
1. **Mathematical notation:** $\hat{W} = \left\lfloor \hat{Q} \cdot r_{win} \right\rfloor$.
2. **Variable definitions:** $\hat{Q}$ (`expectedQualifiedOpportunities`), $r_{win} = \operatorname{percentageToDecimal}(\text{opportunityWinRate})$.
3. **Units:** Whole won deals (integer).
4. **Derivation/explanation:** Forward propagation from qualified opportunities to closed-won deals.
5. **Exact implemented code excerpt:**
```ts
const expectedDeals = Math.floor(expectedQualifiedOpportunities * winRate);
```
6. **Exact source file & line numbers:** `src/lib/calculator/scenarios.ts:119`.
7. **Required assumptions:** Stationary win rate; deals close without horizon lag.
8. **Valid input domain:** $\hat{Q} \in \mathbb{Z}_{\ge 0}$, $r_{win} \in [0, 1]$.
9. **Rounding behavior:** Raw `Math.floor`.
10. **Boundary conditions:** For small $\hat{Q}$ (e.g., $\hat{Q} = 3, r_{win} = 0.25$), $\lfloor 0.75 \rfloor = 0$ deals even though expected value is $0.75$ deals.
11. **Worked numerical example:** $\lfloor 45 \times 0.25 \rfloor = \lfloor 11.25 \rfloor = 11$ deals.
12. **Independent verification result:** **Verified** with IEEE-754 `Math.floor` underflow defect.
13. **Business limitations:** Compounding 4 stages of `Math.floor` can understate expected deals substantially vs $\lfloor C_{\text{prosp}} \cdot r_{cb} r_{att} r_{qual} r_{win} \rfloor$.
14. **Recommended improvements:** Same as `F-SCEN-04`.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-SCEN-07` — Forward-Modeled Expected Revenue (`expectedRevenue`)
1. **Mathematical notation:** $\hat{R}_{\text{modeled}} = \hat{W} \times V_{\text{deal}}$.
2. **Variable definitions:** $\hat{W}$ (`expectedDeals`), $V_{\text{deal}}$ (`modifiedInput.averageDealValue`).
3. **Units:** Selected `currency`.
4. **Derivation/explanation:** Converts truncated expected deals into modeled revenue.
5. **Exact implemented code excerpt:**
```ts
const expectedRevenue = expectedDeals * modifiedInput.averageDealValue;
```
6. **Exact source file & line numbers:** `src/lib/calculator/scenarios.ts:120`.
7. **Required assumptions:** Uniform deal size; `averageDealValue` matches `revenueMeasurement`.
8. **Valid input domain:** $\hat{W} \in \mathbb{Z}_{\ge 0}$, $V_{\text{deal}} \in [0, 10^{12}]$.
9. **Rounding behavior:** Exact binary64 product.
10. **Boundary conditions:** $\hat{W} = 0$ or $V_{\text{deal}} = 0 \to 0$.
11. **Worked numerical example:** $11 \times 25{,}000 = 275{,}000$.
12. **Independent verification result:** **Exact** product; inherits `F-SCEN-03..06` floor truncation.
13. **Business limitations:** Ignores revenue variance and timing lag across planning periods.
14. **Recommended improvements:** Same as `F-SCEN-04`.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-SCEN-08` — UI Scenario Presets & Delta Percentage Display (`ScenarioSimulatorPanel.tsx`)
1. **Mathematical notation:**
   - Improved Qualification preset: $r_{\text{qual}}^{\text{preset}} = \min(100,\; \operatorname{round}_1(r_{\text{qual}} + 15))$
   - Increased Outreach / Improved Booking preset: $r_{cb}^{\text{preset}} = \min(100,\; \operatorname{round}_1(r_{cb} \times 1.5))$
   - Improved Deal Value preset: $V_{\text{deal}}^{\text{preset}} = \operatorname{round}(V_{\text{deal}} \times 1.25)$
   - Table delta %: $\Delta_{\%} = \begin{cases} \operatorname{round}_1\!\left(\frac{\text{scenario} - \text{baseline}}{\text{baseline}} \times 100\right) & \text{if } \text{baseline} > 0 \\ 0.0 & \text{otherwise} \end{cases}$
2. **Variable definitions:** `input.assumptions.qualificationRate`, `contactToBookingRate`, `averageDealValue`; table `delta`, `baseline`.
3. **Units:** Presets in `%` / `currency`; `formatDelta` in integer count and `%`.
4. **Derivation/explanation:** Hardcoded UI preset scenario deltas (`+15 pp` qualification, `1.5x` booking, `+25%` deal value) and UI percentage-change formatter.
5. **Exact implemented code excerpt:**
```ts
const qual = Math.min(100, Number((input.assumptions.qualificationRate + 15).toFixed(1)));
// ...
const booking = Math.min(100, Number((input.assumptions.contactToBookingRate * 1.5).toFixed(1)));
// ...
const dealVal = Math.round(input.averageDealValue * 1.25);
// formatDelta:
const pct = baseline > 0 ? ((delta / baseline) * 100).toFixed(1) : "0.0";
```
6. **Exact source file & line numbers:** `src/components/calculator/ScenarioSimulatorPanel.tsx:54, 65-68, 79, 103, 291, 295`.
7. **Required assumptions:** Arbitrary preset magnitudes are illustrative only; note `INCREASED_OUTREACH` preset in UI modifies `contactToBookingRate` rather than `prospectsCapacity`!
8. **Valid input domain:** Non-negative finite rates (`0–100`) and deal values.
9. **Rounding behavior:** `.toFixed(1)` for rates and `%`; `Math.round` for deal value.
10. **Boundary conditions:** `qualificationRate >= 85` $\to$ capped at `100`; `contactToBookingRate >= 66.7` $\to$ capped at `100`; `averageDealValue = 1` $\to \text{round}(1.25) = 1$ (no change!).
11. **Worked numerical example:** `qualificationRate = 50% -> 65%`; `contactToBookingRate = 12% -> 18%`; `averageDealValue = 25000 -> 31250`.
12. **Independent verification result:** **Verified**; note semantic mismatch between `ScenarioType = "INCREASED_OUTREACH"` and its preset label/override (`Improved booking` modifying `contactToBookingRate` instead of outreach volume `prospectsCapacity`).
13. **Business limitations:** Presets are arbitrary UI defaults, not statistically derived lift bounds.
14. **Recommended improvements:** Align `INCREASED_OUTREACH` preset naming or add a preset using `prospectsCapacity` so `forwardModeledOutcomes` is exercised by the preset.
- **Classification:** `JAS-specific business rule`

---

### Group J — Deterministic Diagnostics, Action Plan & Formatters (`diagnostics.ts`, `action-plan.ts`, `formatters.ts`)

#### `F-DIAG-01` — Volume Shortfall Severity Rule (`checkVolumeShortfalls`)
1. **Mathematical notation:**
   $$\text{trigger} \iff \text{confirmed} \land (\Delta_k^+ > 0), \qquad \text{severity} = \begin{cases} \text{"critical"} & \text{if } P_k^{\text{ach}} < 50 \\ \text{"warning"} & \text{otherwise} \end{cases}$$
   (for `bookedMeetings` & `attendedMeetings`, uses $\min(P_{\text{booked}}^{\text{ach}}, P_{\text{attended}}^{\text{ach}})$).
2. **Variable definitions:** $\Delta_k^+$ (`additionalNeeded`), $P_k^{\text{ach}}$ (`achievementPercentage`).
3. **Units:** Counts and `%` (`0–100`).
4. **Derivation/explanation:** Deterministic rule classifying confirmed volume shortfalls below 50% of target as `critical`.
5. **Exact implemented code excerpt:**
```ts
const pct = prospectsStage.achievementPercentage;
// ...
severity: pct !== null && pct < 50 ? "critical" : "warning",
// meetingShortfalls:
const minAchievement = meetingShortfalls.reduce<number | null>((min, item) => {
  if (item.achievementPercentage === null) return min;
  if (min === null) return item.achievementPercentage;
  return Math.min(min, item.achievementPercentage);
}, null);
// ...
severity: minAchievement !== null && minAchievement < 50 ? "critical" : "warning",
```
6. **Exact source file & line numbers:** `src/lib/calculator/diagnostics.ts:170-233`.
7. **Required assumptions:** `50%` attainment threshold distinguishes critical vs warning shortfalls.
8. **Valid input domain:** Valid `StageComparison` with `status === "AVAILABLE"`.
9. **Rounding behavior:** Exact comparison against `50`; evidence string formats `.toFixed(1)`.
10. **Boundary conditions:** `pct === 50` $\to$ `"warning"`; `pct === 0` $\to$ `"critical"`; `pct === null` $\to$ `"warning"`.
11. **Worked numerical example:** `current = 60, required = 160` $\implies P^{\text{ach}} = 37.5\% < 50\% \implies \text{"critical"}$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Heuristic `50%` threshold ignores remaining time in period (50% mid-quarter is on-pace, not critical!).
14. **Recommended improvements:** Document that `currentActivity` is compared against full-period requirement, or allow elapsed-period pacing adjustment.
- **Classification:** `JAS-specific business rule`

---

#### `F-DIAG-02` — Conversion Rate Gap & Relative Gap Rule (`checkConversionGaps`)
1. **Mathematical notation:**
   $$g_{\text{pt}} = r_{\text{target}} - r_{\text{current}}, \qquad g_{\text{rel}\%} = \begin{cases} \frac{g_{\text{pt}}}{r_{\text{target}}} \times 100 & \text{if } r_{\text{target}} > 0 \\ 0 & \text{otherwise} \end{cases}$$
   $$\text{trigger} \iff g_{\text{pt}} > 0, \qquad \text{severity} = \begin{cases} \text{"critical"} & \text{if } g_{\text{pt}} \ge 15 \;\lor\; g_{\text{rel}\%} \ge 30 \\ \text{"warning"} & \text{otherwise} \end{cases}$$
2. **Variable definitions:** $r_{\text{target}}$ (`targetAssumptions[k]`), $r_{\text{current}}$ (`assumptions[k]`).
3. **Units:** $g_{\text{pt}}$ in percentage points (`pp`); $g_{\text{rel}\%}$ in `%`.
4. **Derivation/explanation:** Flags stages where modeled/observed rate trails user-supplied target rate; triggers `critical` at $\ge 15$ pp absolute or $\ge 30\%$ relative shortfall.
5. **Exact implemented code excerpt:**
```ts
const pointGap = targetRate - currentRate;
if (pointGap <= 0) {
  continue;
}
const relativeGapPct = targetRate > 0 ? (pointGap / targetRate) * 100 : 0;
const severity: DiagnosticSeverity =
  pointGap >= 15 || relativeGapPct >= 30 ? "critical" : "warning";
```
6. **Exact source file & line numbers:** `src/lib/calculator/diagnostics.ts:252-260`.
7. **Required assumptions:** User-supplied `targetAssumptions` are realistic internal targets.
8. **Valid input domain:** $r_{\text{current}}, r_{\text{target}} \in [0, 100]$.
9. **Rounding behavior:** Exact comparison; display rounded via `.toFixed(1)`.
10. **Boundary conditions:** `target <= current` $\to$ not triggered; `pointGap = 15` or `relativeGapPct = 30` $\to$ `"critical"`. Note: for small-rate stages like `contactToBookingRate` ($r_{\text{current}} = 2\%, r_{\text{target}} = 3\%$), $g_{\text{pt}} = 1$ pp yields $g_{\text{rel}\%} = 33.3\% \ge 30\% \implies \text{"critical"}$.
11. **Worked numerical example:** `current = 50%, target = 65%` $\implies g_{\text{pt}} = 15\text{ pp},\; g_{\text{rel}\%} = 23.08\% \implies \text{"critical"}$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Relative gap is equally sensitive to 1%->1.5% ($33\%$ relative) vs 50%->75% ($33\%$ relative), even though funnel impact is strictly multiplicative ($\Delta P / P \approx g_{\text{rel}\%}$ when $g_{\text{pt}}$ is small, actually making relative gap mathematically well-aligned with upstream prospect leverage!).
14. **Recommended improvements:** None required; relative-gap criterion is mathematically sound for multiplicative funnels.
- **Classification:** `JAS-specific business rule`

---

#### `F-DIAG-03` — Deal Value Pressure Rule (`checkDealValuePressure`)
1. **Mathematical notation:**
   $$s_{\text{deal}} = \frac{V_{\text{deal}}}{R_{\text{rel}}}, \qquad \text{trigger} \iff W \ge 20 \;\land\; s_{\text{deal}} < 0.05$$
2. **Variable definitions:** $W$ (`requiredFunnel.wonDeals`), $V_{\text{deal}}$ (`averageDealValue`), $R_{\text{rel}}$ (`relevantRevenue`), $s_{\text{deal}}$ (`dealShareOfTarget`).
3. **Units:** $W$ in deals; $s_{\text{deal}}$ dimensionless fraction (`0.05` = `5%`).
4. **Derivation/explanation:** Flags high transaction-volume models requiring $\ge 20$ deals where each deal contributes $< 5\%$ of target revenue.
5. **Exact implemented code excerpt:**
```ts
const wonDeals = result.requiredFunnel.wonDeals;
const dealShareOfTarget = input.averageDealValue / result.relevantRevenue;

if (wonDeals < 20 || dealShareOfTarget >= 0.05) {
  return null;
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/diagnostics.ts:298-303`.
7. **Required assumptions:** `20` deals per period and `< 5%` share indicate high operational volume pressure.
8. **Valid input domain:** Valid funnel with $R_{\text{rel}} > 0$, $V_{\text{deal}} > 0$.
9. **Rounding behavior:** Exact float comparison; display `(dealShareOfTarget * 100).toFixed(1)`.
10. **Boundary conditions:** Note algebraic coupling: since $W = \lceil R_{\text{rel}} / V_{\text{deal}} \rceil$, $s_{\text{deal}} < 0.05 \iff R_{\text{rel}} / V_{\text{deal}} > 20 \implies W \ge 21$. Thus `wonDeals >= 20` is almost redundant with `dealShareOfTarget < 0.05` (only at exact $R_{\text{rel}}/V_{\text{deal}} = 20$, $s_{\text{deal}} = 0.05$ so NOT triggered!).
11. **Worked numerical example:** $R_{\text{rel}} = 500{,}000,\; V_{\text{deal}} = 20{,}000 \implies W = 25 \ge 20,\; s_{\text{deal}} = 0.04 < 0.05 \implies$ triggered (`"warning"`).
12. **Independent verification result:** **Exact.**
13. **Business limitations:** High-velocity SMB/PLG models naturally close $>20$ deals/quarter; fixed `20` threshold ignores `planningPeriod` (annual vs monthly!).
14. **Recommended improvements:** Scale deal-count threshold by `planningPeriod` (e.g., 20/month vs 20/year are completely different velocities).
- **Classification:** `JAS-specific business rule`

---

#### `F-DIAG-04` — Capacity Constraint Rule (`checkCapacityConstraint`)
1. **Mathematical notation:**
   $$\text{trigger} \iff (K_{\text{add}} > 0) \;\lor\; (N_{\text{req}} > N_{\text{team}}), \qquad \text{severity} = \begin{cases} \text{"critical"} & \text{if } N_{\text{req}} \ge 1.5 \cdot N_{\text{team}} \\ \text{"warning"} & \text{otherwise} \end{cases}$$
2. **Variable definitions:** $K_{\text{add}}$ (`additionalCapacityNeeded`), $N_{\text{req}}$ (`requiredTeamSizeAtSuppliedProductivity`), $N_{\text{team}}$ (`teamSize`).
3. **Units:** $K_{\text{add}}$ in meetings; $N_{\text{req}}, N_{\text{team}}$ in reps.
4. **Derivation/explanation:** Triggers whenever required meeting load exceeds supplied capacity, escalating to `critical` at $\ge 50\%$ headcount deficit.
5. **Exact implemented code excerpt:**
```ts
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
```
6. **Exact source file & line numbers:** `src/lib/calculator/diagnostics.ts:328-342`.
7. **Required assumptions:** Inherited from `F-CAP-02..04` (booked-meetings capacity unit).
8. **Valid input domain:** `capacity.status === "AVAILABLE"`.
9. **Rounding behavior:** Exact comparison.
10. **Boundary conditions:** `N_team = 4, N_req = 6` $\to 6 \ge 4 \times 1.5 = 6 \implies \text{"critical"}$; `N_team = 4, N_req = 5` $\to \text{"warning"}$.
11. **Worked numerical example:** $N_{\text{team}} = 4,\; N_{\text{req}} = 8 \ge 6 \implies \text{"critical"}$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Inherits `repCapacityPerPeriod` unit ambiguity from `capacity.ts`.
14. **Recommended improvements:** Same as `F-CAP-02`.
- **Classification:** `JAS-specific business rule`

---

#### `F-ACT-01` — Deterministic Diagnostic & Action Plan Priority Ranking (`generateDiagnostics`, `generateActionPlan`)
1. **Mathematical notation:** Lexicographic sort key $(\text{SEVERITY\_RANK}[s],\; \text{CATEGORY\_IMPACT\_RANK}[c])$, with priority $p_i = i + 1$.
2. **Variable definitions:** `SEVERITY_RANK`: `critical=0, warning=1, info=2`; `CATEGORY_IMPACT_RANK`: `CAPACITY_CONSTRAINT=1` ... `TARGET_ALREADY_ACHIEVED=11`.
3. **Units:** Ordinal integer ranks.
4. **Derivation/explanation:** Orders diagnostics by severity first, then by a fixed JAS domain-impact order (distinct from `CATEGORY_ORDER` in `diagnostics.ts:29-31`!).
5. **Exact implemented code excerpt:**
```ts
const sorted = [...diagnostics].sort((a, b) => {
  const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
  if (sevDiff !== 0) return sevDiff;
  return CATEGORY_IMPACT_RANK[a.category] - CATEGORY_IMPACT_RANK[b.category];
});
// priority: index + 1
```
6. **Exact source file & line numbers:** `src/lib/calculator/action-plan.ts:10-28, 131-144` (and `src/lib/calculator/diagnostics.ts:23-31, 435-439`).
7. **Required assumptions:** Static category ranking reflects typical B2B leverage order.
8. **Valid input domain:** Non-empty or empty `SalesDiagnostic[]`.
9. **Rounding behavior:** Exact integer rank difference.
10. **Boundary conditions:** Empty diagnostics $\to$ empty action plan `[]`.
11. **Worked numerical example:** Two `critical` findings (`CAPACITY_CONSTRAINT`, `BOOKING_CONVERSION_GAP`) sort as priority `1` (`CAPACITY_CONSTRAINT`, rank 1) then priority `2` (`BOOKING_CONVERSION_GAP`, rank 4).
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Static ranking rather than marginal elasticity (e.g., $\partial P / \partial r_k$); all 4 conversion rates actually have identical first-order elasticity on unrounded prospects ($-1 / r_k$), though `ceilActivity` causes slight discrete differences.
14. **Recommended improvements:** Consider ranking conversion gaps by modeled prospect reduction $\Delta P$ if `targetAssumptions` are supplied.
- **Classification:** `JAS-specific business rule`

---

#### `F-FMT-01` — Display Rounding in Output Formatters (`formatCurrency`, `formatPercentage`, `formatInteger`)
1. **Mathematical notation:**
   - `formatCurrency`: `Intl.NumberFormat(locale, { maximumFractionDigits })` (default `0`).
   - `formatPercentage`: `value.toFixed(decimals) + "%"` (default `decimals = 1`).
   - `formatInteger`: `Intl.NumberFormat("en-US").format(Math.round(value))`.
2. **Variable definitions:** `value` (`number | null | undefined`), `currency`, `maximumFractionDigits`, `decimals`.
3. **Units:** Formatted currency string, `%` string, grouped integer string.
4. **Derivation/explanation:** Presentation-only rounding; never alters underlying engine values.
5. **Exact implemented code excerpt:**
```ts
export function formatCurrency(value: number | null | undefined, currency: Currency, maximumFractionDigits = 0): string { ... }
export function formatPercentage(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `${value.toFixed(decimals)}%`;
}
export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(value));
}
```
6. **Exact source file & line numbers:** `src/lib/calculator/formatters.ts:13-48`.
7. **Required assumptions:** `formatPercentage` assumes caller passes value on `0–100` scale (NOT `0–1` historical decimal!).
8. **Valid input domain:** Any finite JS number, `null`, `undefined`, or `NaN`.
9. **Rounding behavior:** Half-to-even/browser ICU rounding for currency; `.toFixed(decimals)` for `%`; `Math.round` for integers.
10. **Boundary conditions:** `null`/`undefined`/`NaN`/`Infinity` $\to$ `"—"`; `formatCurrency(value, "USD", 0)` rounds sub-dollar values (e.g., `0.4` $\to$ `"$0"`).
11. **Worked numerical example:** `formatPercentage(1.125, 1) = "1.1%"`; `formatInteger(333.5) = "334"`.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Passing `historical.rate` (`0–1` scale) directly to `formatPercentage` without `* 100` would display `0.12` as `"0.1%"` instead of `"12.0%"`.
14. **Recommended improvements:** Rename or document `formatPercentage` parameter as `pct0To100` to prevent accidental `0–1` misuse.
- **Classification:** `Deterministic planning heuristic`

---

### Group K — Visualization Data Transformations (`src/lib/visualization/*` & `RevenueDonutChart.tsx`)

#### `F-VIS-01` — Sensitivity Sample Grid Generation (`buildSampleValues`)
1. **Mathematical notation:**
   $$n = \min(21,\; \max(3,\; \lfloor \text{steps} \rfloor)), \qquad r_i = \frac{i}{n - 1} \;\; (i = 0, \dots, n-1)$$
   - If `variable === "averageDealValue"`: $U = \begin{cases} 2 V_{\text{deal}} & \text{if } V_{\text{deal}} > 0 \\ 10{,}000 & \text{otherwise} \end{cases}$, $x_i = \operatorname{round}(U \cdot r_i)$.
   - Else (conversion rate $b$): $U = \min(100,\; \max(40,\; 2 b,\; b + 20))$, $x_i = \operatorname{round}_2(U \cdot r_i)$.
2. **Variable definitions:** `steps` (default `9`), `baseline` ($V_{\text{deal}}$ or rate $b$), $U$ (`upperBound` / `maxVal`), $x_i$ (`sampleValues[i]`).
3. **Units:** `currency` for `averageDealValue`; `%` (`0–100`) for conversion rates.
4. **Derivation/explanation:** Generates `3–21` uniformly spaced grid points from `0` to an adaptive upper bound $U$.
5. **Exact implemented code excerpt:**
```ts
const count = Math.max(3, Math.min(21, Math.floor(steps)));
if (variable === "averageDealValue") {
  const baseline = input.averageDealValue;
  const maxVal = baseline > 0 ? baseline * 2 : 10000;
  for (let i = 0; i < count; i++) {
    const ratio = i / (count - 1);
    values.push(Math.round(maxVal * ratio));
  }
  return values;
}
const baseline = input.assumptions[variable];
const upperBound = Math.min(100, Math.max(40, baseline * 2, baseline + 20));
for (let i = 0; i < count; i++) {
  const ratio = i / (count - 1);
  values.push(Number((upperBound * ratio).toFixed(2)));
}
```
6. **Exact source file & line numbers:** `src/lib/visualization/sensitivity-data.ts:12-38`.
7. **Required assumptions:** Linear sampling across $[0, U]$ captures the sensitivity curve shape.
8. **Valid input domain:** `steps` $\in \mathbb{R}_{\text{finite}}$ (clamped to `[3, 21]`), `baseline >= 0`.
9. **Rounding behavior:** `Math.round` for deal value; `.toFixed(2)` for conversion rates.
10. **Boundary conditions:** $i = 0$ always yields $0$ (producing `UNAVAILABLE` whenever $R_{\text{rel}} > 0$); `baseline` is NOT guaranteed to be one of the grid points (e.g. `baseline = 12`, `upperBound = 40`, `steps = 9` gives `[0, 5, 10, 15, 20, 25, 30, 35, 40]`—omitting `12`!).
11. **Worked numerical example:** `contactToBookingRate = 12`, `steps = 9` $\implies U = 40 \implies [0, 5, 10, 15, 20, 25, 30, 35, 40]$.
12. **Independent verification result:** **Verified** in Node.js.
13. **Business limitations:** Uniform grid starting at `0` wastes 1 point on `UNAVAILABLE` (`0%` / `$0`) and frequently omits the user's exact baseline value; for `1/x` hyperbolic curves, uniform grids undersample the steep low-rate region (e.g. `0%` to `5%`).
14. **Recommended improvements:** Inject the exact `baseline` value into `sampleValues` (sorted & deduplicated) so the baseline point is always plotted accurately on the curve.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-VIS-02` — Sensitivity Curve Point Re-evaluation (`buildSensitivityVisualizationData`)
1. **Mathematical notation:** $Y(x_i) = \operatorname{calculateFunnelForMode}(\text{input}[v \leftarrow x_i], \text{mode})$ for each $x_i$ in `sampleValues`.
2. **Variable definitions:** $v$ (`variable`), $x_i$ (`variableValue`), `mode`.
3. **Units:** Stage counts in integers; `nominalPipelineValue` in `currency`.
4. **Derivation/explanation:** **Exact engine recomputation** (not linear interpolation) at each sample point, preserving stage-by-stage `ceilActivity` step changes.
5. **Exact implemented code excerpt:**
```ts
const points: SensitivityPoint[] = sampleValues.map((variableValue) => {
  const modifiedInput = applyVariableValue(input, variable, variableValue);
  const result = calculateFunnelForMode(modifiedInput, mode);
  if (result.status !== "VALID") { return { ..., status: "UNAVAILABLE", requiredProspects: null, ... }; }
  return {
    variableValue,
    label: formatPointLabel(variable, variableValue),
    status: "AVAILABLE",
    requiredProspects: result.requiredFunnel.prospects,
    requiredBookedMeetings: result.requiredFunnel.bookedMeetings,
    requiredQualifiedOpportunities: result.requiredFunnel.qualifiedOpportunities,
    requiredDeals: result.requiredFunnel.wonDeals,
    nominalPipelineValue: result.nominalQualifiedPipelineValue,
  };
});
```
6. **Exact source file & line numbers:** `src/lib/visualization/sensitivity-data.ts:67-112`.
7. **Required assumptions:** Ceteris paribus (only $v$ varies; all other rates, deal value, and revenue stay fixed).
8. **Valid input domain:** Any valid `CalculatorInput`, `SensitivityVariable`, `CalculationMode`.
9. **Rounding behavior:** Inherited from `calculateFunnelForMode` (`ceilActivity` at each stage).
10. **Boundary conditions:** At $x_0 = 0$ with $R_{\text{rel}} > 0$, `status === "UNAVAILABLE"`; if $R_{\text{rel}} = 0$, all points return `0` (`AVAILABLE`).
11. **Worked numerical example:** Varying `contactToBookingRate` across `[5, 10, 15, 20]` with `bookedMeetings = 160` gives `prospects = [3200, 1600, 1067, 800]`.
12. **Independent verification result:** **Exact** re-evaluation.
13. **Business limitations:** Stepwise ceiling plateaus appear when `averageDealValue` or high conversion rates vary slightly without crossing an integer deal/opp boundary; linear chart segments connecting discrete points interpolate across hyperbolic curvature.
14. **Recommended improvements:** None critical; keep ceteris paribus disclaimer visible.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-VIS-03` — Revenue Progress Donut Attainment & Visual Ring Cap (`buildRevenueProgressData`)
1. **Mathematical notation:**
   $$A_{\text{disp}} = \begin{cases} \operatorname{round}_2(A_{\%}) & \text{if } R_{\text{target}} > 0 \\ \text{null} & \text{otherwise} \end{cases}, \qquad A_{\text{ring}} = \min(100,\; \max(0,\; A_{\text{disp}}))$$
2. **Variable definitions:** $A_{\%}$ (`attainmentPercentage`), $A_{\text{disp}}$ (`actualAttainmentPct`), $A_{\text{ring}}$ (`ringCompletionPct`).
3. **Units:** Percentage (`%`).
4. **Derivation/explanation:** Rounds attainment to 2 decimals for display while capping the circular SVG ring at `100%` when expected revenue exceeds target.
5. **Exact implemented code excerpt:**
```ts
function roundPct(value: number): number {
  return Number(value.toFixed(2));
}
// lines 52-57:
const rawAttainment =
  attainmentPercentage !== null
    ? attainmentPercentage
    : (currentExpectedRevenue / targetRevenue) * 100;
const actualAttainmentPct = roundPct(rawAttainment);
const ringCompletionPct = Math.min(100, Math.max(0, actualAttainmentPct));
```
6. **Exact source file & line numbers:** `src/lib/visualization/revenue-data.ts:9-11, 23-57`.
7. **Required assumptions:** $R_{\text{target}} > 0$ for available ring attainment.
8. **Valid input domain:** $R_{\text{target}}, R_{\text{expected}} \ge 0$.
9. **Rounding behavior:** `.toFixed(2)`.
10. **Boundary conditions:** $R_{\text{target}} = 0 \to$ `ringCompletionPct = 0`, `actualAttainmentPct = null`, `status = "UNAVAILABLE"`; Surplus (`125%`) $\to$ `actualAttainmentPct = 125`, `ringCompletionPct = 100`.
11. **Worked numerical example:** `expected = 625000, target = 500000` $\implies$ `actualAttainmentPct = 125`, `ringCompletionPct = 100`.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** None.
14. **Recommended improvements:** None required.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-VIS-04` — Revenue Progress Donut Segment Shares (`coveredPct`, `gapPct`, `surplusPct`)
1. **Mathematical notation:**
   - When $R_{\text{expected}} = 0,\; R_{\text{target}} > 0$: `expected = 0%`, `gap = 100%`.
   - When $G_{\text{rev}} > 0,\; R_{\text{expected}} > 0$: $p_{\text{cov}} = \operatorname{round}_2\!\left(\frac{R_{\text{expected}}}{R_{\text{target}}} \times 100\right)$, $p_{\text{gap}} = \max(0, \operatorname{round}_2(100 - p_{\text{cov}}))$.
   - When $G_{\text{rev}} = 0,\; R_{\text{target}} > 0$: `target_covered = 100%`; if $S_{\text{rev}} > 0$, $p_{\text{surplus}} = \operatorname{round}_2\!\left(\frac{S_{\text{rev}}}{R_{\text{target}}} \times 100\right)$.
2. **Variable definitions:** $R_{\text{target}}, R_{\text{expected}}, G_{\text{rev}}, S_{\text{rev}}$.
3. **Units:** Percentage (`%`).
4. **Derivation/explanation:** Complement rounding (`100 - coveredPct`) ensures covered + gap segments sum cleanly to `100.00%`.
5. **Exact implemented code excerpt:**
```ts
const coveredPct = roundPct((currentExpectedRevenue / targetRevenue) * 100);
const gapPct = Math.max(0, roundPct(100 - coveredPct));
// surplus:
percentage: roundPct((revenueSurplus / targetRevenue) * 100),
```
6. **Exact source file & line numbers:** `src/lib/visualization/revenue-data.ts:61-114`.
7. **Required assumptions:** $R_{\text{target}} > 0$ (when `targetRevenue <= 0` and `currentExpectedRevenue > 0`, emits a single 100% segment).
8. **Valid input domain:** $R_{\text{target}}, R_{\text{expected}} \ge 0$.
9. **Rounding behavior:** `.toFixed(2)` with complement identity.
10. **Boundary conditions:** When `currentExpectedRevenue = 999999, targetRevenue = 1000000`, `coveredPct = 100`, `gapPct = 0` despite `revenueGap = 1`.
11. **Worked numerical example:** $125{,}000 / 500{,}000 \implies p_{\text{cov}} = 25,\; p_{\text{gap}} = 75$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Tiny sub-$0.005\%$ gaps round to `0%` in segment labels.
14. **Recommended improvements:** None required.
- **Classification:** `Standard arithmetic identity`

---

#### `F-VIS-05` — Revenue Waterfall Bridge & Residual Gap / Modeled Surplus (`buildWaterfallVisualizationData`)
1. **Mathematical notation:**
   - Base step: $T_0 = R_{\text{expected}}$.
   - With `scenario.forwardModeledOutcomes`: $M = \max(0, \hat{R}_{\text{modeled}})$, $T_1 = T_0 + M$;
     - Residual gap: $G_{\text{res}} = \max(0, R_{\text{target}} - T_1)$ (if $>0$, $T_2 = T_1 + G_{\text{res}} = R_{\text{target}}$);
     - Modeled surplus: $S_{\text{mod}} = T_1 - R_{\text{target}}$ (if $T_1 > R_{\text{target}}$).
   - Without scenario: adds $G_{\text{rev}}$ (if $>0$) or $S_{\text{rev}}$ (if $>0$), ending at `targetRevenue`.
2. **Variable definitions:** $R_{\text{expected}}, R_{\text{target}}, G_{\text{rev}}, S_{\text{rev}}, \hat{R}_{\text{modeled}}$.
3. **Units:** Selected `currency`.
4. **Derivation/explanation:** Accounting bridge from current expected revenue through modeled scenario contribution to target revenue.
5. **Exact implemented code excerpt:**
```ts
const modeledRevenue = Math.max(0, scenario.forwardModeledOutcomes.expectedRevenue);
running += modeledRevenue;
// ...
const residualGap = Math.max(0, targetRevenue - running);
if (residualGap > 0) {
  running += residualGap;
  ...
} else if (running > targetRevenue) {
  steps.push({ id: "modeled_surplus", ..., value: running - targetRevenue, runningTotal: running, ... });
}
```
6. **Exact source file & line numbers:** `src/lib/visualization/revenue-data.ts:130-225`.
7. **Required assumptions:** Scenario `forwardModeledOutcomes.expectedRevenue` is *incremental* to `currentExpectedRevenue` (not overlapping existing pipeline).
8. **Valid input domain:** Non-negative finite revenues.
9. **Rounding behavior:** Exact float arithmetic.
10. **Boundary conditions:** `revenueSurplus > 0` without scenario pushes `value: revenueSurplus` with `runningTotal: currentExpectedRevenue` before final `target_revenue` step (`runningTotal: targetRevenue`).
11. **Worked numerical example:** $R_{\text{expected}} = 125{,}000,\; M = 275{,}000,\; R_{\text{target}} = 500{,}000 \implies T_1 = 400{,}000,\; G_{\text{res}} = 100{,}000,\; T_2 = 500{,}000$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Visually stacking `forwardModeledOutcomes.expectedRevenue` on top of `currentExpectedRevenue` assumes zero cannibalization and zero overlap with `prospectsCapacity`/`meetingCapacity` already in flight.
14. **Recommended improvements:** Retain existing disclaimer; ensure UI notes incremental capacity assumption.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-VIS-06` — Funnel Proportional Width & Illustrative Taper (`buildFunnelVisualizationData`)
1. **Mathematical notation:**
   $$w_k^{\text{prop}} = \begin{cases} \operatorname{round}_2\!\left(\frac{\text{required}_k}{\text{required}_{\text{prospects}}} \times 100\right) & \text{if } \text{required}_{\text{prospects}} > 0 \\ 0 & \text{otherwise} \end{cases}, \qquad w^{\text{illus}} = [100, 82, 66, 52, 40]$$
2. **Variable definitions:** `stage.required`, `topRequired` (`requiredFunnel.prospects`), `index` $\in \{0..4\}$.
3. **Units:** Percentage (`0–100%`).
4. **Derivation/explanation:** Computes true proportional bar width relative to top-of-funnel prospects alongside a fixed non-proportional visual taper for legibility when end-to-end conversion is tiny (e.g., $1\%$).
5. **Exact implemented code excerpt:**
```ts
const ILLUSTRATIVE_STAGE_WIDTHS = [100, 82, 66, 52, 40] as const;
// ...
const proportionalWidthPct =
  topRequired > 0 ? Number(((stage.required / topRequired) * 100).toFixed(2)) : 0;
const illustrativeWidthPct: number = ILLUSTRATIVE_STAGE_WIDTHS[index] ?? 40;
```
6. **Exact source file & line numbers:** `src/lib/visualization/funnel-data.ts:9, 44-46`.
7. **Required assumptions:** `prospects` is always the widest stage ($\ge$ downstream stages since rates $\le 100\%$).
8. **Valid input domain:** `requiredFunnel` non-negative integers.
9. **Rounding behavior:** `.toFixed(2)`.
10. **Boundary conditions:** `topRequired === 0` $\to 0$; all conversion rates $= 100\%$ $\to$ all stages have `proportionalWidthPct = 100`.
11. **Worked numerical example:** `prospects = 1334, booked = 160` $\implies w_{\text{booked}}^{\text{prop}} = \operatorname{round}_2(160/1334 \times 100) = 11.99\%$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Fixed illustrative taper (`[100, 82, 66, 52, 40]`) does not reflect actual drop-off ratios; properly disclosed via `widthScalingNote`.
14. **Recommended improvements:** None required.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-VIS-07` — Pictorial Icon Unit Scaling & Partial Fraction (`createPictorialSeries`)
1. **Mathematical notation:**
   - $M = \min(50,\; \max(1,\; \lfloor \text{maxUnits} \rfloor))$ (default `20`).
   - If `exactValue <= 0`: `unitValue = 1, totalUnits = 0, filledUnits = 0, partialFraction = 0`.
   - Else:
     $$u = \max\!\left(1,\; \left\lceil \frac{v}{M} \right\rceil\right), \quad q = \frac{v}{u}, \quad f = \lfloor q \rfloor, \quad r_{\text{raw}} = \operatorname{round}_4(q - f)$$
     $$p = \begin{cases} r_{\text{raw}} & \text{if } r_{\text{raw}} > 0.0001 \\ 0 & \text{otherwise} \end{cases}, \qquad T = \min(M,\; f + \mathbf{1}_{p > 0})$$
2. **Variable definitions:** $v$ (`exactValue`), $M$ (`boundedMaxUnits`), $u$ (`unitValue`), $f$ (`filledUnits`), $p$ (`partialFraction`), $T$ (`totalUnits`).
3. **Units:** $v, u$ in stage count units; $f, T$ in icon counts; $p$ dimensionless fraction (`0` or `(0.0001, 1)`).
4. **Derivation/explanation:** Scales an arbitrary integer count to at most $M$ icons per row by choosing the smallest integer `unitValue` $u \ge 1$ such that $v / u \le M$.
5. **Exact implemented code excerpt:**
```ts
const unitValue = Math.max(1, Math.ceil(exactValue / maxUnits));
const exactUnits = exactValue / unitValue;
const filledUnits = Math.floor(exactUnits);
const rawFraction = Number((exactUnits - filledUnits).toFixed(4));
const partialFraction = rawFraction > 0.0001 ? rawFraction : 0;
const totalUnits = Math.min(maxUnits, filledUnits + (partialFraction > 0 ? 1 : 0));
```
6. **Exact source file & line numbers:** `src/lib/visualization/pictorial-data.ts:12-58`.
7. **Required assumptions:** `exactValue` is non-negative integer; `maxUnits` $\in [1, 50]$.
8. **Valid input domain:** $v \ge 0$, `maxUnits` finite (`default 20`).
9. **Rounding behavior:** `Math.ceil` for `unitValue`; `Math.floor` for `filledUnits`; `.toFixed(4)` with `0.0001` deadband for `partialFraction`.
10. **Boundary conditions:**
    - `exactValue = 0` $\to T = 0$.
    - **Non-monotonic icon count jump (Finding 2.1 #5):** At $M=20$: $v = 20 \implies u=1, T=20$; $v = 21 \implies u=2, q=10.5, f=10, p=0.5, T=11$.
    - **IEEE-754 near-integer check:** Wait—what if `exactUnits = 19.99999999`? `filledUnits = 19`, `rawFraction = 1`, `partialFraction = 1`, `totalUnits = min(20, 20) = 20` (displays 19 filled + 1 partial with fraction 1.0, rather than `filledUnits = 20, partialFraction = 0`).
11. **Worked numerical example:** $v = 1334,\; M = 20 \implies u = \lceil 1334/20 \rceil = 67,\; q = 19.91044776,\; f = 19,\; p = 0.9104,\; T = 20$.
12. **Independent verification result:** **Verified** in Node.js; confirmed non-monotonic `totalUnits` jumps across `k * maxUnits` boundaries and potential `rawFraction === 1` when `0.99995 <= q - f < 1`.
13. **Business limitations:** Comparing icon counts visually *across* stages (`prospects` with $u=67$ vs `wonDeals` with $u=1$) can mislead viewers if `scaleDisclosure` is overlooked.
14. **Recommended improvements:** Handle `rawFraction >= 1` (`if (rawFraction >= 1) { filledUnits++; partialFraction = 0; }`); optionally allow a shared scale or prominent per-row scale badge.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-VIS-08` — Comparison Chart Achievement Percentage (`buildComparisonVisualizationData`)
1. **Mathematical notation:**
   $$\Delta_k^+ = \max(0,\; \text{required}_k - \text{current}_k), \qquad P_k^{\text{vis}} = \begin{cases} \operatorname{round}_2\!\left(\frac{\text{current}_k}{\text{required}_k} \times 100\right) & \text{if } \text{required}_k > 0 \\ \text{null} & \text{otherwise} \end{cases}$$
2. **Variable definitions:** `stage.required`, `comp.current`.
3. **Units:** Integer counts; `%` (`0–100+`).
4. **Derivation/explanation:** Recomputes `additionalNeeded` and 2-decimal `achievementPercentage` from `stage.required` (matching active `mode` passed to visualization) and `comp.current`.
5. **Exact implemented code excerpt:**
```ts
const additionalNeeded = Math.max(0, stage.required - comp.current);
const achievementPercentage =
  stage.required > 0 ? Number(((comp.current / stage.required) * 100).toFixed(2)) : null;
```
6. **Exact source file & line numbers:** `src/lib/visualization/comparison-data.ts:26-28`.
7. **Required assumptions:** `analysis.comparison` was computed for the same `mode` as `result` (note: in `engine.ts:24`, `analysis.comparison` is only computed for `input.mode`, so if `buildComparisonVisualizationData(analysis, otherMode)` is called for the *other* mode, `comp.status` reflects `input.mode` while `stage.required` reflects `otherMode`—which works fine because `additionalNeeded` and `achievementPercentage` are recomputed here using `stage.required`!).
8. **Valid input domain:** `comp.status === "AVAILABLE"`, `comp.current >= 0`.
9. **Rounding behavior:** `.toFixed(2)`.
10. **Boundary conditions:** `stage.required === 0` $\to$ `achievementPercentage = null`.
11. **Worked numerical example:** `current = 120, required = 160` $\implies \Delta^+ = 40,\; P^{\text{vis}} = 75$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Same as `F-COMP-01`.
14. **Recommended improvements:** None required.
- **Classification:** `Standard arithmetic identity`

---

#### `F-VIS-09` — Scenario Comparison & Conversion Radar Mapping (`buildScenarioVisualizationData`, `buildRadarVisualizationData`)
1. **Mathematical notation:** Direct mode-selected projection of `requiredFunnel`, `nominalQualifiedPipelineValue`, `deltaFromBaseline.bookedMeetingsDelta`, `bookedMeetingsReductionPct`, and conditional stage rates `baselinePct = input.assumptions[axisKey]`, `comparisonPct = modifiedAssumptions[axisKey]`.
2. **Variable definitions:** `scenarios: ScenarioComparisonResult[]`, `mode`, `axisKey` $\in$ 4 conversion rate keys.
3. **Units:** Integer counts, `currency`, `%` (`0–100`).
4. **Derivation/explanation:** Projects scenario results for bar charting and maps conditional (non-cumulative) stage rates onto 4 radar axes (`0–100%`).
5. **Exact implemented code excerpt:**
```ts
const res = mode === "gap" ? scenario.incrementalGapResult : scenario.totalTargetResult;
// ...
const axes: RadarAxisDatum[] = axisDefinitions.map(({ axisKey, label }) => ({
  axisKey,
  label,
  baselinePct: input.assumptions[axisKey],
  comparisonPct: comparisonScenario ? comparisonScenario.modifiedAssumptions[axisKey] : null,
}));
```
6. **Exact source file & line numbers:** `src/lib/visualization/scenario-data.ts:39-54, 88-93`.
7. **Required assumptions:** Radar axes represent conditional per-stage probabilities, not cumulative funnel shares.
8. **Valid input domain:** Valid `ScenarioComparisonResult[]` and `CalculatorInput`.
9. **Rounding behavior:** None added beyond source calculations.
10. **Boundary conditions:** Empty `scenarios` $\to$ `status: "UNAVAILABLE"`; all scenarios invalid $\to$ `status: "UNAVAILABLE"`.
11. **Worked numerical example:** `qualificationRate: 50 -> 65` plots `baselinePct = 50, comparisonPct = 65`.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** Note subtle `bookedMeetingsDelta` mismatch when `mode !== baseline.mode`: `ScenarioComparisonResult.deltaFromBaseline` (`scenarios.ts:145-148`) is computed only for `baseline.mode`, whereas `buildScenarioVisualizationData` accepts an arbitrary `mode` parameter and reads `scenario.deltaFromBaseline?.bookedMeetingsDelta` without checking if `mode === baseline.mode`!
14. **Recommended improvements:** Compute `bookedMeetingsDelta` directly from `res.requiredFunnel.bookedMeetings - baselineRes.requiredFunnel.bookedMeetings` inside `buildScenarioVisualizationData` for the requested `mode`.
- **Classification:** `Deterministic planning heuristic`

---

#### `F-VIS-10` — SVG Donut Ring Stroke Dashoffset (`RevenueDonutChart.tsx`)
1. **Mathematical notation:**
   $$C = 2 \pi r \;\; (r = 48), \qquad \rho = \frac{\min(100, \max(0, A_{\text{ring}}))}{100}, \qquad d_{\text{offset}} = C \cdot (1 - \rho)$$
2. **Variable definitions:** $r = 48$ (`RING_RADIUS`), $C$ (`RING_CIRCUMFERENCE`), $A_{\text{ring}}$ (`dataset.ringCompletionPct`), $d_{\text{offset}}$ (`strokeDashoffset`).
3. **Units:** SVG user units (`px` in `viewBox="0 0 120 120"`).
4. **Derivation/explanation:** Standard SVG `stroke-dasharray` / `stroke-dashoffset` arc-length parameterization.
5. **Exact implemented code excerpt:**
```ts
const RING_RADIUS = 48;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
// lines 19-20:
const completionRatio = Math.min(100, Math.max(0, dataset.ringCompletionPct)) / 100;
const strokeDashoffset = RING_CIRCUMFERENCE * (1 - completionRatio);
```
6. **Exact source file & line numbers:** `src/components/visualizations/RevenueDonutChart.tsx:10-11, 19-20, 43-44`.
7. **Required assumptions:** `ringCompletionPct` $\in [0, 100]$.
8. **Valid input domain:** Finite real number.
9. **Rounding behavior:** `.toFixed(2)` on SVG attributes (`strokeDasharray`, `strokeDashoffset`).
10. **Boundary conditions:** `0%` $\to d_{\text{offset}} = 301.59$ (empty arc); `100%` $\to d_{\text{offset}} = 0.00$ (full circle); `>100%` $\to$ clamped to `0.00`.
11. **Worked numerical example:** $r = 48 \implies C = 301.59289... \implies$ at $25\%$, $d_{\text{offset}} = 301.59289 \times 0.75 = 226.19$.
12. **Independent verification result:** **Exact.**
13. **Business limitations:** None.
14. **Recommended improvements:** None required.
- **Classification:** `Standard arithmetic identity`

---

## 4. Unused Validated Inputs & Cross-Module Discrepancy Matrix

| Item | Location | Observed Behavior | Mathematical / Business Risk |
| --- | --- | --- | --- |
| `revenueMeasurement` (`closed_won`, `booked_arr`, `recognized_revenue`, `gross_pipeline`) | `types/calculator.ts:9-15`, `validation/calculator.ts:89` | Never referenced by any formula; only rendered as text in `PrintableReportView.tsx` & `report-export.ts` | Selecting `gross_pipeline` double-inflates pipeline by $1/r_{win}$; `recognized_revenue` vs `booked_arr` ignores timing/ACV differences |
| `customerValueHorizonMonths` (`1..120`) | `types/calculator.ts:45`, `validation/calculator.ts:81` | Validated by Zod, never read in `economics.ts` or anywhere else | Multi-month LTV / payback cannot be computed despite collecting horizon input |
| `extendedActivity.revenueGenerated` | `types/calculator.ts:35`, `validation/calculator.ts:70` | Validated by Zod, never read in `historical.ts` or `revenue.ts` | Historical realized ACV (`revenueGenerated / wonDeals`) is not computed |
| `businessContext.repCapacityPerPeriod` | `types/calculator.ts:77`, `capacity.ts:67-70` | Type doc says `(meetings or prospects)`, but `capacity.ts` divides `bookedMeetings` only | Entering prospects-per-rep produces silent unit-mismatch capacity metrics |
| `compatibility.ts:getPrimaryResult` | `src/lib/visualization/compatibility.ts:8-10` | Checks `analysis.totalTarget.mode === "gap"` (always `"total"`) | Always checks `totalTarget` validity instead of `incrementalGap` when `mode === "gap"` |
| `buildScenarioVisualizationData` | `src/lib/visualization/scenario-data.ts:51-52` | Reads `scenario.deltaFromBaseline` computed only for `baseline.mode` | Misaligned delta if chart `mode` differs from `baseline.mode` |

---

---

> **Machine-Readable Inventory:** All 67 formulas are exported in [`formula-inventory.json`](./formula-inventory.json).
