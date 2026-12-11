# Scenario Simulator, Sensitivity, Diagnostics & Action-Plan Audit — JAS Funnel (`JAS-TOOL-001`)

- **Audited Commit:** `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`
- **Primary Modules Audited:** `src/lib/calculator/scenarios.ts`, `src/lib/visualization/sensitivity-data.ts`, `src/lib/calculator/diagnostics.ts`, `src/lib/calculator/action-plan.ts`, `src/lib/requirements/diagnostic-summary.ts`, `src/lib/requirements/category-suggestions.ts`, `src/components/calculator/ScenarioSimulatorPanel.tsx`, `src/components/calculator/DiagnosticsActionPlanPanel.tsx`.

---

## 1. Scenario Simulator Audit (`scenarios.ts` & `ScenarioSimulatorPanel.tsx`)

### 1.1 Implemented Scenario Types & UI Presets

| Scenario Type | Variables Mutated in UI (`ScenarioSimulatorPanel.tsx:40-97`) | Variables Held Constant | Calculation Method | Audit Assessment |
| :--- | :--- | :--- | :--- | :--- |
| `BASELINE` | None (deep clone of baseline) | All inputs | `calculateBothModes` | Clean reference baseline (`deltaFromBaseline: null`). |
| `IMPROVED_CONVERSION` | `qualificationRate = min(100, round1(qual + 15))` | Revenue, deal value, 3 other rates | Recomputed via `calculateBothModes` | Additive `+15pp` is illustrative heuristic (4x jump from `5%->20%`, 1.25x from `60%->75%`). |
| `INCREASED_OUTREACH` | `contactToBookingRate = min(100, round1(booking * 1.5))` *(labeled "Improved booking")* | Revenue, deal value, 3 other rates | Recomputed via `calculateBothModes` | **Defect (`AUD-06`):** Preset mutates booking *rate* rather than outreach capacity (`prospectsCapacity`/`meetingCapacity`), causing `scenarios.ts:166-170` to emit a spurious missing-capacity warning on every run. |
| `IMPROVED_DEAL_VALUE` | `averageDealValue = round(dealValue * 1.25)` | Revenue, all 4 rates | Recomputed via `calculateBothModes` | Illustrative `+25%` ACV assumption; omits cycle lengthening & win-rate drag. |
| `CUSTOM` | User inputs for 4 rates + `averageDealValue` | Revenue, mode, economics | Recomputed via `calculateBothModes` | `prospectsCapacity`, `meetingCapacity`, and `acquisitionBudget` overrides exist in engine (`types/calculator.ts`) but are unreachable in UI. |

### 1.2 Scenario Engine Defects (`scenarios.ts`)
1. **Forward Modeling `Math.floor` IEEE-754 Drift (`AUD-05`, lines 113–119):** `computeForwardModeledOutcomes` uses raw `Math.floor(n * rate)` with no epsilon tolerance (`Math.floor(100 * 0.29) = 28`, expected `29`; `Math.floor(100 * 0.57) = 56`, expected `57`).
2. **Invalid Scenario Delta Pollution (`AUD-05`, lines 62–89, 198–199):** When a modified scenario returns `status !== "VALID"` (`requiredFunnel = {0,...,0}`), `computeDelta` subtracts `0 - baseFunnel`, emitting `bookedMeetingsReductionPct = 100` and negative deltas instead of `null`.
3. **Visualization Mode Mismatch (`AUD-07`, `scenario-data.ts:51-52`):** `buildScenarioVisualizationData` attaches `deltaFromBaseline` computed under `baseline.mode` even when queried for the opposite mode.
4. **Commercial Blind Spots:** Scenarios ignore S&M cost changes, rep ramp, and ACV-to-cycle elasticity; UI styling colors all negative deltas green regardless of operational feasibility.

---

## 2. Sensitivity Curve Audit (`sensitivity-data.ts` & `SensitivityCurveChart.tsx`)

- **Calculation Method:** Evaluates `calculateFunnelForMode` independently at `count = clamp(floor(steps), 3, 21)` (default `9`) evenly spaced points — **never interpolated**, accurately preserving stepwise `ceilActivity` jumps and non-linear `1/r` curvature.
- **Invalid Points Filtering:** `0%` rate and `$0` deal value points return `status !== "VALID"` and are filtered out (`validPoints = points.filter(p => p.status === "AVAILABLE")`) prior to Recharts rendering.
- **Minor Defects Found:**
  - `formatPointLabel("averageDealValue", v)` (`sensitivity-data.ts:63`) formats with `v.toLocaleString("en-US")` omitting the currency symbol (e.g. `12,500` vs `$12,500`).
  - Baseline exact value is only on the curve if it happens to coincide with one of the 9 evenly spaced ticks.
  - Univariate *ceteris paribus* sweeps only (cannot couple e.g. `+25% ACV` with `-5pp winRate`).

---

## 3. Diagnostic Rules Engine (`diagnostics.ts`)

### 3.1 Engine-Level Preconditions (`funnel.ts:89-192`)
- `SALES_CYCLE_EXCEEDS_HORIZON` (`warning`): `salesCycleDays > PLANNING_HORIZON_DAYS[planningPeriod]` (`30 / 90 / 365`). *(Misses `salesCycleDays <= horizonDays` carryover risk — `AUD-09`.)*
- `TARGET_ALREADY_MET` (`info`): `relevantRevenue === 0 && targetRevenue > 0 && mode === "gap"`. *(Not emitted in `total` mode.)*
- `ZERO_DEAL_VALUE` (`critical`, `UNAVAILABLE`): `relevantRevenue > 0 && averageDealValue <= 0`.
- `ZERO_CONVERSION_RATE` (`critical`, `IMPOSSIBLE`): `relevantRevenue > 0 && averageDealValue > 0 && anyRate <= 0`.

### 3.2 All 11 Application Diagnostic Rules (`diagnostics.ts:81-440`)

| ID / Category | Exact Trigger | Severity Threshold Rule | Data Source / Heuristic Class | Valid Limits & Observed Bugs |
| :--- | :--- | :--- | :--- | :--- |
| `TARGET_ALREADY_ACHIEVED` | `VALID && mode === "gap" && revenueGap <= 0` | Always `info` | User targets | Does not trigger in `total` mode; co-fires with `INSUFFICIENT_DATA` & timing warnings. |
| `INSUFFICIENT_PROSPECT_VOLUME` | `currentComparisonConfirmed && prospects.AVAILABLE && additionalNeeded > 0` | `critical` if `achievement < 50%`, else `warning` | User counts + **50% heuristic** | Requires `currentComparisonConfirmed === true`; ignores `gap` vs `total` double-count if total YTD entered. |
| `INSUFFICIENT_MEETING_VOLUME` | `currentComparisonConfirmed && (booked or attended additionalNeeded > 0)` | `critical` if `min(achievement) < 50%`, else `warning` | User counts + **50% heuristic** | **False negative (`AUD-08`):** `qualifiedOpportunities` and `wonDeals` volume shortfalls are never checked. |
| `BOOKING_CONVERSION_GAP` | `targetAssumptions.contactToBookingRate - assumptions > 0` | `critical` if `pointGap >= 15 \|\| relativeGap >= 30%`, else `warning` | User target rates + **15pp / 30% heuristics** | **Unreachable from UI (`AUD-08`)**; mislabeled `"Observed"` if `historicalCohortConfirmed === true` without reading `historical.ts`. |
| `ATTENDANCE_CONVERSION_GAP` | `targetAssumptions.meetingAttendanceRate - assumptions > 0` | Same `>= 15pp \|\| >= 30%` heuristic | Same as above | Unreachable from UI (`AUD-08`). |
| `QUALIFICATION_CONVERSION_GAP` | `targetAssumptions.qualificationRate - assumptions > 0` | Same `>= 15pp \|\| >= 30%` heuristic | Same as above | Unreachable from UI (`AUD-08`). |
| `OPPORTUNITY_WIN_RATE_GAP` | `targetAssumptions.opportunityWinRate - assumptions > 0` | Same `>= 15pp \|\| >= 30%` heuristic | Same as above | Unreachable from UI (`AUD-08`). |
| `LOW_DEAL_VALUE_RELATIVE_TO_TARGET` | `VALID && wonDeals >= 20 && averageDealValue / relevantRevenue < 0.05` | Always `warning` | **Pure JAS heuristic** | **False positive (`AUD-12`)** on healthy high-velocity SMB / PLG motions; redundant `>= 20` & `< 5%` condition. |
| `CAPACITY_CONSTRAINT` | `capacity.AVAILABLE && (additionalCapacityNeeded > 0 \|\| requiredTeamSize > teamSize)` | `critical` if `requiredTeamSize >= teamSize * 1.5`, else `warning` | User rep capacity + **1.5x heuristic** | Checks `bookedMeetings` only; omits ramp, PTO/utilization (~28% selling), existing pipeline load (`AUD-09`). |
| `SALES_CYCLE_TIMING_RISK` | `salesCycle.AVAILABLE && salesCycleDays > horizonDays` | Always `warning` | User `salesCycleDays` vs `30/90/365` | **False negative (`AUD-09`)** for cycles `0.5x–1.0x` of horizon (e.g. `60–90d` in `90d` quarter). |
| `INSUFFICIENT_DATA` | Any of: `!VALID`, `!currentComparisonConfirmed`, all `comparison` != `AVAILABLE`, `capacity` != `AVAILABLE`, `salesCycle` != `AVAILABLE`, or `!targetAssumptions` | `warning` if `!VALID`, else `info` | Completeness gate | **Chronic UI false positive (`AUD-08`)** because `targetAssumptions` has no UI inputs. |

---

## 4. Action-Plan Framework & Contextual Enquiry Audit (`action-plan.ts`, `diagnostic-summary.ts`)

- **Ranking Rule (`action-plan.ts:16-28, 131-144`):** Sorted by `SEVERITY_RANK` (`critical: 0, warning: 1, info: 2`), then static `CATEGORY_IMPACT_RANK` (`CAPACITY_CONSTRAINT=1`, `QUALIFICATION_CONVERSION_GAP=2`, `OPPORTUNITY_WIN_RATE_GAP=3`, `BOOKING_CONVERSION_GAP=4`, `ATTENDANCE_CONVERSION_GAP=5`, `INSUFFICIENT_MEETING_VOLUME=6`, `INSUFFICIENT_PROSPECT_VOLUME=7`, `LOW_DEAL_VALUE_RELATIVE_TO_TARGET=8`, `SALES_CYCLE_TIMING_RISK=9`, `INSUFFICIENT_DATA=10`, `TARGET_ALREADY_ACHIEVED=11`).
  - **Limitation:** Static ranking ignores which lever yields the greatest modeled activity reduction for the user's specific funnel.
- **Commercial Suggestion & Zero-Gap Safety:** When `revenueGap === 0` (`gap` mode), `TARGET_ALREADY_ACHIEVED` suppresses `suggestedRequirementCategory` (`undefined`) and emits zero unnecessary activity prescriptions. External JAS support suggestions remain optional, non-preselected, and privacy-banded (`SafeDiagnosticSummary`), though `CAPACITY_CONSTRAINT -> "Recruitment"` reflects a staffing-centric taxonomy bias, and `bandRevenueGap`/`bandDealValue` apply USD thresholds to `INR` (`AUD-10`).
