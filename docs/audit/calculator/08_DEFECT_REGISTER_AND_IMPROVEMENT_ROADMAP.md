# Consolidated Defect Register & Prioritized Improvement Roadmap — JAS Funnel (`JAS-TOOL-001`)

- **Audited Commit:** `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`
- **Machine-Readable Register:** [`defect-register.json`](./defect-register.json)
- **Summary Counts (`14` Total Findings):** `CRITICAL: 0` | `HIGH: 4` | `MEDIUM: 7` | `LOW: 2` | `OBSERVATION: 1`.

---

## 1. Consolidated Defect & Limitation Register (`AUD-01` through `AUD-14`)

| ID | Severity | Class | Affected Module(s) | Summary & Observed Evidence | Complexity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AUD-01** | **HIGH** | Numerical / Math | `src/lib/calculator/conversions.ts:43-56` | `ceilActivity` `1e-9` epsilon floor under-rounds `EDGE-14` (`T=1e12, V=999,999,999,999`) from `2` to `1` deal (`-$1T` pipeline) and rounds `0 < r <= 1e-9` (e.g. `1 / 1e10`) down to `0`. | Low |
| **AUD-02** | **HIGH** | Domain Boundary | `conversions.ts:15-21`, `funnel.ts:48-64, 195` | `percentageToDecimal` truncates `0 < pct < 5e-11` to `0`, bypassing `findZeroConversionRates` and throwing `UNSAFE_NUMBER` instead of returning `status: "IMPOSSIBLE"`. | Low |
| **AUD-03** | **HIGH** | Business Math / Semantic | `funnel.ts:70-226`, `revenue.ts:21-44` | `revenueMeasurement` is display-only; `gross_pipeline` divides pipeline target by `winRate` (`5x` inflation at `20%` win rate); `recognized_revenue` ignores ASC 606 ratable recognition. | Low-Med |
| **AUD-04** | **HIGH** | Unit Economics Math | `src/lib/calculator/economics.ts` | Divides total-period `acquisitionSpend` by incremental `gap` deals; contradicts `expectedCac * wonDeals`; leaves `customerValueHorizonMonths` unused; leaves UI `"Est. required acquisition spend"` stuck on `"Additional input required"`. | Medium |
| **AUD-05** | **MEDIUM** | Numerical / Scenario | `src/lib/calculator/scenarios.ts:62-89, 113-119, 198` | Forward-modeling `Math.floor(n * rate)` lacks IEEE-754 guard (`100 * 0.29 = 28`); invalid modified scenarios return `-100%` delta instead of `null`. | Low |
| **AUD-06** | **MEDIUM** | Scenario UI Wiring | `ScenarioSimulatorPanel.tsx:64-77`, `scenarios.ts:166-170` | `"Improved booking"` (`INCREASED_OUTREACH`) mutates `contactToBookingRate * 1.5` instead of outreach capacity, emitting spurious missing-capacity warnings; `CUSTOM` omits capacity overrides. | Low |
| **AUD-07** | **MEDIUM** | Visualization | `compatibility.ts:8-10`, `scenario-data.ts:51`, `sensitivity-data.ts:63`, `pictorial-data.ts:33` | `getPrimaryResult` always returns `totalTarget`; `buildScenarioVisualizationData` mixes mode deltas; Sensitivity deal-value axis omits currency symbol; Pictorial icon count jumps non-monotonically at `k * 20`. | Low |
| **AUD-08** | **MEDIUM** | Diagnostics / UI Wiring | `diagnostics.ts:132, 159-236, 262`, `CalculatorInputPanel.tsx` | Unexposed `targetAssumptions` & `historicalCohortConfirmed` trigger `INSUFFICIENT_DATA` in all UI runs and block conversion-gap diagnostics; `diagnostics.ts:262` mislabels planning rates as `"Observed"`; `checkVolumeShortfalls` omits opps/deals. | Medium |
| **AUD-09** | **MEDIUM** | Cycle & Capacity Method | `sales-cycle.ts:37`, `capacity.ts:67-70`, `types/calculator.ts:77` | `salesCycleDays <= horizonDays` (e.g. `60-90d` in a `90d` quarter) suppresses timing warnings; `capacity.ts` omits rep ramp, utilization (~28%), existing-pipeline load, and contradicts `(meetings or prospects)` doc comment. | Low-Med |
| **AUD-10** | **MEDIUM** | Funnel Rounding & Localization | `funnel.ts:194-198`, `diagnostic-summary.ts:31-50`, `normalization.ts:13-32` | 5-stage sequential `ceilActivity` inflates small high-ACV funnels (+50% to +96%); USD band thresholds (`50k..1M`) are applied verbatim to `INR`. | Low-Med |
| **AUD-11** | **MEDIUM** | State / UI / Export Parity | `use-calculator.ts:282, 339`, `PrintableReportView.tsx`, `QuickEnquirySidebar.tsx`, `DiagnosticsActionPlanPanel.tsx` | `target === expected` in `gap` mode sets `readiness.stage = "complete"` with untouched `0` deal/rates; 3 components duplicate readiness guard blocks; Print report omits spend/warnings/evidence; illustrative example permits research/diagnostic attach. | Low |
| **AUD-12** | **LOW** | UX / Strategy / Heuristics | `app/funnel/page.tsx`, `diagnostics.ts:298`, `action-plan.ts:16`, `CalculatorWorkspace.tsx:780` | Mandatory auth/onboarding before guest trial on `/funnel`; `LOW_DEAL_VALUE` false positives on healthy high-velocity SMB/PLG; static action ranking & `"Recruitment"` bias; adjacent `<xl` CTAs. | Low-Med |
| **AUD-13** | **LOW** | Localization / Mobile Chart | `formatters.ts:43-47`, `ComparisonBarChart.tsx:74` | `formatInteger` forces `en-US` commas under `INR`; `ComparisonBarChart` `YAxis width={145}` narrows bars on `390px` mobile. | Low |
| **AUD-14** | **OBSERVATION** | Statistical / Empirical | Ecosystem-wide (`v1.0.0`) | Predictive accuracy is **NOT ESTABLISHED** (no empirical cohort outcome store, calibration, uncertainty bounds, or multi-stage procurement/expansion support). | High |

---

## 2. Prioritized Improvement Roadmap (`P0` – `P3`)

*(Note: Per audit rules, none of these changes have been implemented yet; pending owner review.)*

### `P0` — Before Broad Public Release
1. **Fix `ceilActivity`, `percentageToDecimal`, and Forward `Math.floor` Precision (`AUD-01`, `AUD-02`, `AUD-05`):**
   - Replace hardcoded `1e-9` absolute epsilon with relative tolerance when `floored >= 1` (never snapping `ratio > 0` to `0`) and verify `wonDeals * averageDealValue >= relevantRevenue`. Check post-conversion `r <= 0` before division and return `deltaFromBaseline: null` on invalid scenarios.
   - *Acceptance Criteria:* `EDGE-14` returns `2` deals; `1 / 1e10` returns `1` deal; `1e-11%` returns `IMPOSSIBLE`; `floor(100 * 0.29) === 29`.
2. **Fix `gross_pipeline` Branching, `recognized_revenue` Disclosure & `INR` Banding (`AUD-03`, `AUD-10`):**
   - Branch `funnel.ts` so `gross_pipeline` sets `qualifiedOpportunities = ceil(R / V)` directly without dividing by `opportunityWinRate`. Attach ASC 606 ratable-recognition caution on `recognized_revenue`. Scale `INR` tiers statically in `diagnostic-summary.ts` & `normalization.ts`.
3. **Resolve Economics/Diagnostics Dead-End UI States, `INCREASED_OUTREACH` Preset & Visualization/Parity Bugs (`AUD-04`, `AUD-06`, `AUD-07`, `AUD-08`, `AUD-11`):**
   - Deduplicate guard blocks in `DiagnosticsActionPlanPanel`, `ScenarioSimulatorPanel`, and `VisualizationWorkspace`; fix `getPrimaryResult` and sensitivity currency labels; align `PrintableReportView` with `report-export.ts`; align `"Improved booking"` preset type so no spurious warning fires; expose unit-cost / target-rate optional inputs or clarify UI unlock logic; prevent illustrative examples from submitting research bands.
4. **Evaluate Guest Calculator Preview Before Onboarding (`AUD-12`, Owner Decision Required):**
   - Allow browser-side `/funnel` trial before sign-in if approved by Product Owner, preserving account benefits for saving/syncing.

### `P1` — Immediate Product Improvements
1. **Raw-Count Conversion Helper (`"Calculate from rough counts"`) & Uncompounded Exact-Float Staging:** Help founders who do not know `%` rates compute their own starting assumptions without invented benchmarks; evaluate exact continuous stages prior to whole-unit rounding disclosure.
2. **Low / Base / High Scenario Range View:** User-supplied conservative/base/optimistic intervals communicating forecast uncertainty honestly without uncalibrated Monte Carlo false precision.
3. **Optional `Proposals / Quotes Sent` Stage & New-Logo vs. Repeat/Expansion Mix + 2-Tier ACV:** Directly unlocks realistic planning for AV/LED display, IT consulting, agencies, and industrial sellers; surface `analysis.historical` & mobile chart layout polish.

### `P2` — Advanced Planning Features
1. **Time-Phased Sales-Cycle Lag & Carryover Pipeline Model (`salesCycleDays`):** Quantify in-period closing fraction (`max(0, 1 - L / H)` under uniform arrival) vs. next-period pipeline creation, paired with optional Open Weighted Pipeline.
2. **Role-Split Sales Capacity (SDR vs. AE vs. Pre-Sales Engineering):** Model outbound prospecting capacity, meeting/closing utilization (~28–35% selling time), and rep ramp-up separately.
3. **Industry / GTM Stage Presets:** Outbound SaaS, Agency Retainer, AV/Industrial Turnkey (Survey/BOQ/Tender), Two-Sided Recruitment (Client BD + Candidate Fill).

### `P3` — Research & Empirical Accuracy Validation
1. **Opt-In Longitudinal Forecast-vs-Actuals Cohort Study:** Collect $t_0$ snapshots and cohort-confirmed $[t_0, t_0 + H + L]$ actuals under explicit unbundled consent; measure `MAE`, `RMSE`, `WAPE`, and `Signed Bias` (avoiding `MAPE` near 0) and decompose Assumption Error vs. Formula Error vs. Market Shift (`N >= 30–50` per archetype).
2. **Calibrated Correlated Monte Carlo Prediction Intervals (Strictly Post-P3.1):** Beta/Log-normal/copula intervals audited to empirical `80%` coverage.
