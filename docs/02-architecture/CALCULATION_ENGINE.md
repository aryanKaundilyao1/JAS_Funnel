# Calculation Engine Specification — JAS Funnel

## 1. Purpose

Specify the pure TypeScript calculation engine (`JF-CALC-001` through `JF-CALC-004`), formulas, percentage conventions, edge-case rules, and the mandatory Section 16/9 reference verification case.

Related: [FEATURE_SPECIFICATION.md](../01-product/FEATURE_SPECIFICATION.md) | [TEST_PLAN.md](../05-engineering/TEST_PLAN.md)

## 2. Core Principles

- **Pure & Deterministic:** Zero React, DOM, network, or AI dependencies.
- **Consistent Units:** User-facing percentages (e.g., `10` for `10%`) are converted to decimals (`0.10`) once at calculation entry.
- **Period Consistency:** Reporting period (`monthly`, `quarterly`, `annual`) applies uniformly to all monetary and activity inputs—never silently multiply or divide across periods.
- **Currency:** Changes display denomination only (e.g., `USD`, `INR`, `GBP`, `EUR`); performs **no** exchange-rate conversion.
- **No Double Counting:** Never subtract existing revenue or existing funnel activity twice.
- **Planning Estimate Disclaimer:** Pipeline generated today may close outside the selected reporting period (especially when `salesCycleDays` exceeds the period).

## 3. Core Formulas (`JF-CALC-001`)

Let:

- `T` = Target new-sales revenue (`>= 0`)
- `E` = Current expected revenue (`>= 0`)
- `V` = Average deal value (`> 0` for valid calculation)
- `r_cb` = Contact-to-booking rate (`0 < r_cb <= 1`)
- `r_att` = Meeting attendance rate (`0 < r_att <= 1`)
- `r_qual` = Qualification rate (`0 < r_qual <= 1`)
- `r_win` = Opportunity win rate (`0 < r_win <= 1`)

### Incremental Gap & Relevant Revenue

- `RevenueGap = max(0, T - E)`
- **Total Target Mode:** `RelevantRevenue = T`
- **Incremental Gap Mode:** `RelevantRevenue = RevenueGap`

### Reverse-Funnel Stage Calculations

1. `RequiredDeals = ceil(RelevantRevenue / V)`
2. `RequiredQualifiedOpps = ceil(RequiredDeals / r_win)`
3. `RequiredAttendedMeetings = ceil(RequiredQualifiedOpps / r_qual)`
4. `RequiredBookedMeetings = ceil(RequiredAttendedMeetings / r_att)`
5. `RequiredProspects = ceil(RequiredBookedMeetings / r_cb)`
6. `NominalQualifiedPipelineValue = RequiredQualifiedOpps * V`
7. `OverallConversionRate (decimal) = r_cb * r_att * r_qual * r_win` (exported in `CalculatorResult.overallConversionRate` as a percentage, e.g., `0.4` for `0.4%`)

## 4. Mandatory Reference Test Case (`JF-TEST-001`)

**Inputs:**

- Target Revenue = `$100,000`
- Current Expected Revenue = `$40,000`
- Average Deal Value = `$10,000`
- Contact-to-Booking = `10%` (`0.10`)
- Attendance = `80%` (`0.80`)
- Qualification = `25%` (`0.25`)
- Opportunity Win Rate = `20%` (`0.20`)

**Expected Total-Target Mode Output:**

- Relevant Revenue: `$100,000`
- Required Deals: `ceil(100,000 / 10,000) = 10`
- Required Qualified Opportunities: `ceil(10 / 0.20) = 50`
- Required Attended Meetings: `ceil(50 / 0.25) = 200`
- Required Booked Meetings: `ceil(200 / 0.80) = 250`
- Required Prospects: `ceil(250 / 0.10) = 2,500`
- Nominal Qualified Pipeline Value: `50 * $10,000 = $500,000`

**Expected Incremental-Gap Mode Output:**

- Revenue Gap: `max(0, 100,000 - 40,000) = $60,000`
- Additional Deals: `ceil(60,000 / 10,000) = 6`
- Qualified Opportunities: `ceil(6 / 0.20) = 30`
- Attended Meetings: `ceil(30 / 0.25) = 120`
- Booked Meetings: `ceil(120 / 0.80) = 150`
- Prospects: `ceil(150 / 0.10) = 1,500`
- Nominal Qualified Pipeline Value: `30 * $10,000 = $300,000`

## 5. Edge Cases & Validation Rules (`JF-CALC-002`)

| Condition                                  | Expected Engine Behavior                                                                                                           |
| :----------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| **Target Revenue = 0**                     | Return `0` for all required stages and `0` pipeline value; attainment % marked `N/A` (never `Infinity` or `100%` misleadingly).    |
| **Target Already Achieved (`E >= T > 0`)** | Total Target mode still shows full target funnel; Incremental Gap mode shows `RevenueGap = 0` and `0` additional activity needed.  |
| **Average Deal Value <= 0**                | Return `status: "UNAVAILABLE"` with explicit reason (`"Average deal value must be greater than zero"`).                            |
| **Any Required Rate = 0 or Missing**       | Return `status: "IMPOSSIBLE"` identifying the exact zero/missing stage rate; do not divide by zero.                                |
| **Negative Inputs or Rate > 100%**         | Reject at Zod/engine boundary with field-level validation error.                                                                   |
| **Extreme Values**                         | Cap inputs at safe finite bounds (e.g., `1e12` currency) to prevent `Infinity` or UI overflow.                                     |
| **Incompatible Comparison**                | Only compute current-vs-required deltas when user confirms current activity counts share the same reporting period and definition. |

## 6. Deterministic Diagnostics (`JF-CALC-004`)

- Trigger rule-based guidance for: insufficient prospect volume, insufficient booked meetings, low attendance, weak qualification, weak closing, long sales cycle (`salesCycleDays > periodDays`), capacity constraints, and low average deal value.
- **Strict Rule:** Never label a rate "underperforming" against invented industry averages—only compare against a user-supplied target/historical baseline or explicitly labeled scenario.

## 7. Implemented Module Exports & Error States (`src/lib/calculator/index.ts`)

The pure TypeScript engine is implemented in `src/lib/calculator/` (zero React, DOM, `fetch`, `localStorage`, DB, or secret imports) and exports all types from `@/types/calculator` plus:

- **Orchestrator (`engine.ts`):** `analyzeFunnel(input): FullCalculatorAnalysis`
- **Core Math & Validation (`conversions.ts`, `revenue.ts`, `funnel.ts`, `constants.ts`):** `percentageToDecimal`, `safeDivide`, `ceilActivity`, `validateCalculatorInput`, `calculateRevenueSummary`, `calculateFunnelForMode`, `calculateBothModes`, `TOOL_ID`, `CALCULATION_VERSION`, `PLANNING_HORIZON_DAYS`, `PLANNING_DISCLAIMER`, `STAGE_ORDER`, `STAGE_LABELS`
- **Historical & Comparison (`historical.ts`, `comparison.ts`):** `calculateHistoricalAnalytics`, `compareCurrentVsRequired`
- **Economics, Capacity & Cycle (`economics.ts`, `capacity.ts`, `sales-cycle.ts`):** `calculateSalesEconomics`, `calculateSalesCapacity`, `analyzeSalesCycle`
- **Scenarios (`scenarios.ts`):** `simulateScenario`, `simulateScenarios`, `resetScenario`, `ScenarioDefinition`
- **Diagnostics & Action Plan (`diagnostics.ts`, `action-plan.ts`):** `generateDiagnostics`, `generateActionPlan`, `DiagnosticsInput`
- **Formatting (`formatters.ts`):** `formatCurrency`, `formatPercentage`, `formatInteger`
- **Privacy-Safe Requirement & Research Helpers (`src/lib/requirements/`, `src/lib/research/`):** `suggestRequirementCategories`, `RequirementCategorySuggestion`, `generateSafeDiagnosticSummary`, `SafeDiagnosticSummary`, `normalizeResearchContribution`
- **Typed Error States (`errors.ts`):** `CalculatorValidationError` and `CALCULATOR_ERROR_CODES` (`INVALID_INPUT`, `ZERO_DEAL_VALUE`, `ZERO_CONVERSION_RATE`, `UNSAFE_NUMBER`, `NEGATIVE_VALUE`). `CalculatorResult.status` reports `"VALID" | "UNAVAILABLE" | "IMPOSSIBLE"`, while secondary modules report `AvailabilityStatus` (`"AVAILABLE" | "UNAVAILABLE" | "INCOMPATIBLE"`).
