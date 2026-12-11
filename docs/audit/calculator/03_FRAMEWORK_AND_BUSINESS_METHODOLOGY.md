# Independent B2B Sales Operations & Revenue Operations Methodology Audit — JAS Funnel (`JAS-TOOL-001`)

- **Auditor Role:** Agent 02 — Independent B2B Sales Operations & Revenue Operations Consultant
- **Audited Repository:** `/Users/aryankaundilya/Downloads/JAS_Funnel-main`
- **Exact Git Commit:** `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`
- **Audit Date:** `2026-12-11`
- **Primary Files Audited:**
  - `src/types/calculator.ts`, `src/lib/validation/calculator.ts`, `src/lib/calculator/constants.ts`
  - `src/lib/calculator/engine.ts`, `revenue.ts`, `funnel.ts`, `conversions.ts`, `historical.ts`, `comparison.ts`, `economics.ts`, `capacity.ts`, `scenarios.ts`, `sales-cycle.ts`, `diagnostics.ts`, `action-plan.ts`
  - `src/lib/requirements/diagnostic-summary.ts`, `src/lib/requirements/category-suggestions.ts`
  - UI/Hook alignment checks: `src/components/calculator/CalculatorInputPanel.tsx`, `ScenarioSimulatorPanel.tsx`, `KpiSummaryCards.tsx`, `EconomicsCapacityPanel.tsx`, `DiagnosticsActionPlanPanel.tsx`, `src/hooks/use-calculator.ts`, `src/lib/visualization/sensitivity-data.ts`, `src/lib/visualization/scenario-data.ts`

---

## Executive Classification Summary

To separate rigorous revenue engineering from arbitrary heuristics and broken commercial assumptions, every core mechanism in JAS Funnel is classified below:

| Classification | Implemented Mechanism / Component | Audit Assessment |
| :--- | :--- | :--- |
| **Established Methodology** | Sequential reverse-funnel algebra (`Won -> Opps -> Attended -> Booked -> Prospects`) (`funnel.ts`) | Sound top-down demand-planning identity (aligned with SiriusDecisions/Forrester Demand Waterfall and Winning by Design volume-conversion math), subject to conditional independence and stationary-rate caveats. |
| **Established Methodology** | Explicit `total` vs `gap` revenue subtraction (`revenue.ts`) | Standard revenue-gap arithmetic (`max(0, Target - Expected)`), though exposed to double-counting when combined with period activity comparisons. |
| **Established Methodology** | Non-invention of external benchmarks (`diagnostics.ts`, `economics.ts`, `capacity.ts`) | Disciplined refusal to fabricate industry conversion benchmarks or ungrounded LTV; missing inputs return `UNAVAILABLE` rather than synthetic averages. |
| **Established Methodology** | Cohort-confirmation gating (`historicalCohortConfirmed`, `currentComparisonConfirmed`) & `>100%` carryover flagging (`historical.ts`, `comparison.ts`) | Methodologically strong safeguard against naive period-ratio misinterpretation, though incomplete against `<=100%` cohort leakage. |
| **JAS-Specific Heuristic** | `LOW_DEAL_VALUE_RELATIVE_TO_TARGET` (`wonDeals >= 20 && dealShare < 0.05`) (`diagnostics.ts:290-321`) | Arbitrary threshold calibrated to mid-market/enterprise ACV; produces false positives for healthy high-velocity SMB or PLG businesses. |
| **JAS-Specific Heuristic** | Severity thresholds (`achievement < 50%`, `pointGap >= 15 || relativeGap >= 30%`, `requiredTeam >= 1.5x`) (`diagnostics.ts`) | Deterministic internal triage bands, not grounded in empirical statistical significance or commercial sensitivity. |
| **JAS-Specific Heuristic** | Static `CATEGORY_IMPACT_RANK` ordering (`action-plan.ts:16-28`) & preset scenario deltas (`+15pp`, `1.5x`, `+25%` in `ScenarioSimulatorPanel.tsx`) | Fixed priority list and arbitrary illustrative overrides; ignores actual marginal leverage and implementation cost. |
| **JAS-Specific Heuristic** | Single-deal `breakEvenAcquisitionCost = averageDealValue * grossMarginRate` (`economics.ts:192-199`) | Conservative cash-flow floor when LTV is unknown, but conflates single-transaction gross margin with recurring customer lifetime economics. |
| **Unsupported / Broken Assumption** | `revenueMeasurement` ignored by math engine (`revenue.ts`, `funnel.ts`, `economics.ts`) | **Severe defect:** Selecting `gross_pipeline` overstates required pipeline/meetings/prospects by `1 / winRate` (e.g., 5x); selecting `recognized_revenue` breaks under ASC 606 ratable recognition. |
| **Unsupported / Broken Assumption** | `INCREASED_OUTREACH` preset actually modifies `contactToBookingRate` and emits a false warning (`ScenarioSimulatorPanel.tsx:64-77`, `scenarios.ts:166-170`) | **Code/methodology defect:** Preset is misnamed (`Improved booking` vs `INCREASED_OUTREACH`), never supplies capacity overrides, and triggers spurious missing-capacity warnings. |
| **Unsupported / Broken Assumption** | `INSUFFICIENT_DATA` checks unexposed UI fields (`targetAssumptions`) (`diagnostics.ts:132-136`) | **UX/diagnostic defect:** `targetAssumptions` and `historicalCohortConfirmed` have zero UI inputs in `CalculatorInputPanel.tsx`, causing `INSUFFICIENT_DATA` to fire on nearly all browser runs. |
| **Unsupported / Broken Assumption** | Sales-cycle horizon check (`salesCycleDays > planningHorizonDays`) (`sales-cycle.ts:37`) | **Closing-within-period fallacy:** Any cycle `<= horizonDays` (e.g., 45–90 days in a 90-day quarter) emits zero timing risk warning despite severe in-period closing truncation. |
| **Unsupported / Broken Assumption** | `gap`-mode `acquisitionSpend / requiredFunnel.wonDeals` (`economics.ts:73-105`) & missing capacity/lag terms (`capacity.ts`) | Mixes full-period spend with incremental-gap deals; omits rep ramp time, working days, admin/non-selling time, and existing pipeline servicing load. |

---

## 1. Backward Funnel Planning, Stage Cardinality & Unit Ambiguity (Sections 8, 9, 10)

### 1.1 Implemented Model (`funnel.ts`, `constants.ts`, `scenarios.ts`)
- **Backward Planning (`funnel.ts:194-206`):**
  1. `wonDeals = ceilActivity(relevantRevenue / averageDealValue)`
  2. `qualifiedOpportunities = ceilActivity(wonDeals / rWin)`
  3. `attendedMeetings = ceilActivity(qualifiedOpportunities / rQual)`
  4. `bookedMeetings = ceilActivity(attendedMeetings / rAtt)`
  5. `prospects = ceilActivity(bookedMeetings / rCb)`
- **Forward Modeling (`scenarios.ts:91-131`):** Triggered *only* when `prospectsCapacity` or `meetingCapacity` is supplied in `ScenarioOverrides` (via API/unit code; not exposed in `ScenarioSimulatorPanel.tsx`). Uses `Math.floor` sequentially at each stage (`expectedBookedMeetings` -> `expectedAttendedMeetings` -> `expectedQualifiedOpportunities` -> `expectedDeals` -> `expectedRevenue`).
- **Cohort Planning (`historical.ts`):** Purely descriptive/diagnostic ratios; does *not* implement cohort-lagged forecasting or multi-period waterfall progression.

### 1.2 Commercial & Mathematical Critique
1. **Left-of-the-Knot Linear Funnel vs. Full Revenue Architecture:**
   - Compared to **Winning by Design's Bowtie Data Model** (*Revenue Architecture*, Jacco van der Kooij) and **Forrester's B2B Revenue Waterfall**, JAS Funnel models *only* net-new logo acquisition ("left of the knot"). It omits onboarding, churn/contraction, renewal, and expansion/NRR ("right of the knot"), and lacks stage-by-stage velocity ($\Delta t_x$) metrics. Thus, for recurring B2B SaaS businesses where 30%–60% of growth comes from expansion ARR or where net retention offsets churn, treating the target purely as new-logo `wonDeals` distorts required top-of-funnel volume.
2. **Contacts vs. Unique Accounts / Buying Groups vs. Outreach Touches:**
   - `constants.ts:24` labels the top stage `"Prospects / Accounts Contacted"`, while `CalculatorInputPanel.tsx:109` labels it `"Prospects contacted"`, and its tooltip defines it as `"Share of contacted prospects who book a meeting"` (`CalculatorInputPanel.tsx:71`).
   - In B2B RevOps (Forrester B2B Revenue Waterfall), **buying groups** (3–8 contacts per account), **unique target accounts**, and **outreach touches** (e.g., 8–12 emails/calls per contact) have radically different conversion economics. If a user enters a 2% reply-per-touch rate or a 10% account-level booking rate under the same `contactToBookingRate` slider, required workload is misstated by 3x–12x.
3. **1:1 Meeting-to-Opportunity Cardinality Fallacy:**
   - `funnel.ts` enforces `bookedMeetings >= attendedMeetings >= qualifiedOpportunities >= wonDeals` with a single meeting stage (`attendedMeetings -> qualifiedOpportunities`). It cannot represent multi-meeting sales processes (e.g., SDR discovery call + AE qualification call + technical demo + executive review = 3–5 meetings per qualified opportunity, or multi-stakeholder buying committee calls). Consequently, `bookedMeetings` understates true AE/SDR calendar load and causes `capacity.ts` to underestimate required headcount.
4. **Sequential `ceilActivity` Compounding Inflation vs. `Math.floor` Asymmetry:**
   - Rounding upward (`ceilActivity`) at *each* of the 5 sequential divisions inflates small funnels. Example: `relevantRevenue = $15,000`, `averageDealValue = $10,000` -> `wonDeals = ceil(1.5) = 2` deals ($20,000 implied revenue, +33% over target), which then propagates upward through 4 more `ceil` operations. Conversely, `computeForwardModeledOutcomes` (`scenarios.ts:113-120`) applies `Math.floor` 4 times sequentially, systematically understating expected fractional pipeline output compared to unrounded expectation `N * overallConversionRate`.

---

## 2. Planning Modes (`gap` vs `total`) & Double-Counting Risk (Section 11)

### 2.1 Implemented Logic
- `revenue.ts:23-24`: `revenueGap = Math.max(0, targetRevenue - currentExpectedRevenue)`, `revenueSurplus = Math.max(0, currentExpectedRevenue - targetRevenue)`.
- `funnel.ts:76`: `relevantRevenue = mode === "total" ? input.targetRevenue : revenueGap`.
- `engine.ts:21-24`: `primaryResult` (whichever `input.mode` is active) is passed to `compareCurrentVsRequired`, `calculateSalesEconomics`, `calculateSalesCapacity`, `generateDiagnostics`, and `generateActionPlan`.

### 2.2 Commercial Defects & Double-Counting Risks
1. **Double-Counting / Scope Mismatch in `compareCurrentVsRequired` (`comparison.ts`):**
   - `CalculatorInputPanel.tsx:633` instructs users: *"Enter counts from the same reporting period and stage definitions as your target."* When a user enters **total** period-to-date activity in `currentActivity` while `mode === "gap"`, `comparison.ts` compares *total* current activity against *incremental gap* required activity (`requiredFunnel`). That double-counts the activity that already generated `currentExpectedRevenue`, falsely making the team appear ahead of target (or suppressing `INSUFFICIENT_PROSPECT_VOLUME` / `INSUFFICIENT_MEETING_VOLUME`).
2. **Unvalidated, Unweighted `currentExpectedRevenue` Scalar:**
   - `currentExpectedRevenue` conflates *already closed-won revenue in period*, *committed renewals/expansions*, *probability-weighted open pipeline*, and *optimistic rep judgment*. There is zero reconciliation against `currentActivity.wonDeals * averageDealValue` or `currentActivity.qualifiedOpportunities * averageDealValue * opportunityWinRate`.
3. **Unused `extendedActivity.revenueGenerated` Field (`src/types/calculator.ts:35`):**
   - Defined in types and Zod validation (`src/lib/validation/calculator.ts:70`), but never read anywhere in `revenue.ts`, `historical.ts`, `economics.ts`, or the UI.

---

## 3. Revenue Measurement Compatibility Audit (Section 12)

### 3.1 Implemented `REVENUE_MEASUREMENTS` (`src/types/calculator.ts:9-15`)
The schema defines exactly four `revenueMeasurement` options:
1. `"closed_won"` — `"Closed-won contract value"`
2. `"booked_arr"` — `"New booked ARR"`
3. `"recognized_revenue"` — `"Recognized revenue"`
4. `"gross_pipeline"` — `"Gross pipeline created — planning only"`

*(Note: `"cash_collected"` is NOT implemented in `REVENUE_MEASUREMENTS`.)*

### 3.2 Critical Compatibility Defect
**`revenueMeasurement` is completely unused by every calculation module** (`revenue.ts`, `funnel.ts`, `economics.ts`, `capacity.ts`, `sales-cycle.ts`, `diagnostics.ts`, `action-plan.ts`, `scenarios.ts`). It functions purely as a display label in `CalculatorInputPanel.tsx`, `PrintableReportView.tsx`, and `report-export.ts`. Applying the identical `wonDeals = ceil(R / V)` and `Q = ceil(wonDeals / rWin)` formulas across all four definitions creates major mathematical and accounting errors:

| `revenueMeasurement` Option | Compatibility with `wonDeals = ceil(R / V)` & `nominalPipeline = Q * V` | Exact Commercial / Accounting Failure Mode |
| :--- | :--- | :--- |
| **`closed_won`** | **Compatible** (with caveats) | Mathematically valid if both `targetRevenue` (`R`) and `averageDealValue` (`V`) measure total contract value (TCV) or ACV consistently on signature date. Fails if multi-year TCV and annual ACV are mixed. |
| **`booked_arr`** | **Conditionally Compatible** | Valid *only* if `V` is strictly recurring ACV/ARR (excluding one-time onboarding/services fees per GAAP/SaaS ARR definitions) and excludes expansion/churn unless net-new ARR is explicitly isolated. Unvalidated against TCV distortion. |
| **`recognized_revenue`** | **INCOMPATIBLE / BROKEN** | Under **FASB ASC 606 / IFRS 15**, SaaS/subscription revenue is recognized *ratably over the service delivery period*, not at signature. A $120,000 annual contract signed in Month 3 of a quarter recognizes only ~$10,000 in that quarter (or $0 if provisioning lags). Dividing a quarterly `recognized_revenue` target `R` by contract `V` (`$120k`) drastically understates the bookings needed to yield `R` in-period, and `salesCycle.ts` ignores post-close delivery/recognition lag. |
| **`gross_pipeline`** | **MATHEMATICALLY BROKEN** | **Severe defect:** When `R` represents *gross pipeline created* (Stage 4: `qualifiedOpportunities`), `R / V` is *already* the required `qualifiedOpportunities`! Instead, `funnel.ts:194-195` treats `R` as closed-won revenue, sets `wonDeals = ceil(R / V)`, and divides AGAIN by `opportunityWinRate` (`qualifiedOpportunities = ceil(wonDeals / rWin)`). At a 20% win rate, a $100,000 pipeline-creation goal outputs **$500,000** in `nominalQualifiedPipelineValue` and **5x** too many meetings and prospects! `economics.ts` then reports `nominalPipelineCoverage = 5.0x` on a pipeline-only target, and `action-plan.ts` instructs the user to close `wonDeals`! |
| *Cash Collected (Not Implemented)* | *N/A (Incompatible if conflated)* | If a user enters cash-collected targets while selecting another label, invoicing terms (Net 30/60/90), upfront annual prepays vs monthly billing, and collections lag similarly break `R / V` in-period mapping. |

---

## 4. Conversion-Rate Independence & Historical Cohort Mismatch Risk (Sections 13, 14)

### 4.1 Conditional Probability & Independence Assumptions (`funnel.ts:82-87`)
`overallConversionRate = rCb * rAtt * rQual * rWin * 100` assumes:
1. **Markovian Stage Independence:** $P(\text{Win} | \text{Contact}) = P(\text{Book}|\text{Contact}) \cdot P(\text{Attend}|\text{Book}) \cdot P(\text{Qual}|\text{Attend}) \cdot P(\text{Win}|\text{Qual})$. In practice, stages are negatively or positively coupled: loosening `qualificationRate` (passing weak-fit buyers into pipeline) inflates `qualifiedOpportunities` temporarily while depressing `opportunityWinRate`.
2. **Scale Invariance (Zero Diminishing Returns):** Doubling `prospects` assumes `contactToBookingRate` remains flat. In outbound B2B, expanding beyond Tier-1 ICP accounts causes sharp booking-rate decay.
3. **Channel Homogeneity:** A blended 10% booking rate / 20% win rate hides structural differences between inbound (high intent, high win rate) and cold outbound (low booking, lower win rate), producing Simpson's paradox errors when channel mix changes.

### 4.2 Historical Analytics & Cohort Mismatch (`historical.ts`, `diagnostics.ts`)
- **Strengths (`historical.ts:85-99, 216-225`):** Computes 9 conversion metrics (`replyRate`, `positiveReplyRate`, `contactToBookingRate`, `attendanceRate`, `qualificationRate`, `proposalConversionRate`, `proposalWinRate`, `opportunityWinRate`, `overallProspectToDealRate`), explicitly gates `denominator <= 0`, warns when `!historicalCohortConfirmed`, and marks any ratio `> 1.0` as `status: "INCOMPATIBLE"`.
- **Defects & Blind Spots:**
  1. **Silent Cohort Mismatch when `rate <= 1.0`:** If 100 prospects enter in Q2 and 15 deals close in Q2 *from Q1 pipeline*, `15 / 100 = 15% <= 1.0`, so `historical.ts` marks it `AVAILABLE` without detecting the cross-period cohort leakage.
  2. **Small-Sample Volatility:** `evaluateHistoricalMetric` accepts `denominator = 1` or `2` (e.g., 1 won deal / 2 opps = 50% win rate) with no minimum sample threshold or binomial confidence warning.
  3. **Reopened / Recycled Opportunities & Carryover:** Stalled or reopened opportunities from prior quarters inflate numerator counts in period $t$ without appearing in period-$t$ denominators.
  4. **Unexposed `extendedActivity` Inputs:** `repliesReceived`, `positiveReplies`, and `proposalsSent` have no UI inputs in `CalculatorInputPanel.tsx`, leaving 4 of the 9 historical metrics (`replyRate`, `positiveReplyRate`, `proposalConversionRate`, `proposalWinRate`) permanently `UNAVAILABLE` in browser usage.
  5. **Engine Disconnect in `diagnostics.ts:262`:** `historical.ts` is *never passed* into `generateDiagnostics` (`engine.ts:28-34`). In `diagnostics.ts:262-272`, `isObservedCohort = input.businessContext?.historicalCohortConfirmed === true` causes the diagnostic text to label `input.assumptions` as `"confirmed"` observed bottlenecks even if `input.assumptions` diverges completely from the empirical `currentActivity` ratios calculated in `historical.ts`!

---

## 5. Pipeline Coverage & Nominal vs. Probability-Weighted Pipeline (Section 15)

### 5.1 Implemented Formulas
- `funnel.ts:208`: `nominalQualifiedPipelineValue = qualifiedOpportunities * averageDealValue`
- `economics.ts:180`: `nominalPipelineCoverage = nominalQualifiedPipelineValue / relevantRevenue`

### 5.2 Commercial Evaluation
- **Algebraic Identity:** Ignoring integer `ceilActivity` rounding, since `Q = D / rWin` and `R = D * V`, `nominalPipelineCoverage = (Q * V) / R ≈ 1 / rWin`. At a 20% win rate, nominal coverage is `5.0x`; at 25%, `4.0x`; at 33.3%, `3.0x`.
- **Distinction from RevOps Standards (SalesLoft, Bessemer):**
  1. Standard B2B SaaS **3x–4x pipeline coverage** measures *current open qualified pipeline* (sum of open opportunities across stages) at the start of a quarter divided by the quarterly bookings quota. JAS Funnel's `nominalQualifiedPipelineValue` instead measures *modeled required pipeline creation* under a single uniform win rate `rWin`, and **never measures the user's actual open pipeline coverage** (`currentActivity.qualifiedOpportunities * averageDealValue / targetRevenue` is never computed!).
  2. **No Probability-Weighted Pipeline ($\sum \text{Deal}_i \times p_i$):** Stage-weighted pipeline (target `~1.0x` of quota) is absent, and there is no distinction between early-stage discovery pipeline (low close probability) and late-stage commit pipeline.
  3. **No Slippage / Hygiene Buffer:** Assumes 100% of `Q` resolves (won or lost) inside the horizon, ignoring pushed/slipped deals that standard 3x–4x coverage benchmarks absorb.

---

## 6. Scenario Simulator & Sensitivity Analysis Audit (Section 16)

### 6.1 Hardcoded Presets (`ScenarioSimulatorPanel.tsx:40-97`)
| Preset (`ScenarioType`) | Exact Code Transformation | Audit Finding |
| :--- | :--- | :--- |
| `BASELINE` | `{}` | Clean baseline clone; immutable. |
| `IMPROVED_CONVERSION` | `qualificationRate = min(100, qualificationRate + 15)` | **Arbitrary additive delta:** `+15` percentage points is a 4x relative jump from 5% -> 20%, but only a 1.25x jump from 60% -> 75%. |
| `INCREASED_OUTREACH` | `contactToBookingRate = min(100, contactToBookingRate * 1.5)` | **Misnamed preset & spurious warning bug:** Despite `ScenarioType = "INCREASED_OUTREACH"`, it modifies *conversion rate* (`Improved booking`), not outreach volume! Worse, `scenarios.ts:166-170` checks `if (params.type === "INCREASED_OUTREACH" && !forwardModeledOutcomes)` and emits `"No prospectsCapacity or meetingCapacity override was supplied for outreach forward modeling."` — meaning selecting `"Improved booking"` in the UI **always** triggers a false missing-capacity warning! |
| `IMPROVED_DEAL_VALUE` | `averageDealValue = round(averageDealValue * 1.25)` | Arbitrary illustrative `+25%` multiplier. |
| `CUSTOM` | User inputs for 4 rates + `averageDealValue` | Does **not** expose `prospectsCapacity`, `meetingCapacity`, or `acquisitionBudget` in UI, so `forwardModeledOutcomes` (`scenarios.ts:91-131`) is unreachable from the UI. |

### 6.2 Methodological Blind Spots
1. **Cost, Enablement, and Lag Blindness:** Scenarios compute only stage count reductions (`bookedMeetingsDelta`, `prospectsDelta`, `bookedMeetingsReductionPct`) and `pipelineValueDelta`. They do **not** recompute `economics` (e.g., higher S&M spend needed to achieve +15pp qualification) or `capacity` or `salesCycleDays` (e.g., +25% ACV typically lengthens sales cycles and lowers win rates).
2. **Misleading Green Framing of Activity Reduction:** `ScenarioSimulatorPanel.tsx:105` styles any negative stage delta (`delta < 0`) in green bold (`text-[#2C4A2B] font-bold`), implicitly framing lower required meetings/prospects as universally "better" without net-cost or feasibility validation.
3. **One-Way Sensitivity Limitations (`sensitivity-data.ts`):** Sweeps 9 points of one variable holding all other variables strictly constant (*ceteris paribus*). Per financial modeling standards (CFI), univariate sweeps ignore cross-variable correlations (e.g., ACV vs win rate, volume vs booking rate) and assign no probability weights to extreme endpoints.

---

## 7. Unit Economics & Accounting Standards Audit (Section 17)

### 7.1 Exact Implemented Formulas (`economics.ts`)
- `cac`: `acquisitionSpend / funnel.wonDeals` (fallback: `economics.expectedCac`)
- `costPerBookedMeeting`: `acquisitionSpend / funnel.bookedMeetings` (fallback: `economics.costPerBookedMeeting`)
- `costPerAttendedMeeting`: `acquisitionSpend / funnel.attendedMeetings` (no fallback input)
- `costPerQualifiedOpportunity`: `acquisitionSpend / funnel.qualifiedOpportunities` (fallback: `economics.costPerQualifiedOpportunity`)
- `grossProfitPerDeal`: `averageDealValue * (grossMarginRate / 100)`
- `breakEvenAcquisitionCost`: `grossProfitPerDeal` (single-deal gross profit)
- `estimatedRequiredAcquisitionSpend`: `wonDeals * expectedCac` -> else `qualifiedOpportunities * costPerQualifiedOpportunity` -> else `bookedMeetings * costPerBookedMeeting`
- `additionalAcquisitionBudget`: `max(0, estimatedRequiredAcquisitionSpend - acquisitionSpend)`

### 7.2 Commercial & Accounting Defects
1. **`gap`-Mode Spend-to-Deals Denominator Mismatch (Severe):**
   - In `gap` mode (default UI mode), `funnel.wonDeals` equals *only incremental gap deals* (`revenueGap / V`), while `acquisitionSpend` is described in `CalculatorInputPanel.tsx:711` as *"Total period sales and marketing spend"*. Dividing total period S&M spend by incremental gap deals artificially inflates implied CAC (e.g., $100k spend / 6 gap deals = $16.7k CAC instead of $100k / 10 total deals = $10k). Furthermore, `computeUnitCostFromSpend` divides historical/current `acquisitionSpend` by *future required* `wonDeals`, mixing realized cost with planned volume.
2. **Conflation of Marketing, Sales-Team Compensation, and Variable Outbound Spend:**
   - `CalculatorInputPanel.tsx:711` lumps `"ad spend, outbound tools, team allocation"` into a single scalar `acquisitionSpend`. Under David Skok / Bessemer unit economics standards, fixed payroll/overhead behaves as a step-function tied to headcount (`capacity.ts`), whereas media/outbound spend scales marginally. Treating blended CAC as purely variable (`wonDeals * expectedCac` in `economics.ts:131`) mismodels incremental budget needs.
3. **Gross Margin Optionality & Dead `customerValueHorizonMonths` Field:**
   - When `grossMarginRate` is omitted, `grossProfitPerDeal` and `breakEvenAcquisitionCost` become `UNAVAILABLE`, leaving users unable to evaluate gross-profit payback. Even when supplied, `breakEvenAcquisitionCost` assumes a 1-deal/1-period horizon (`grossProfitPerDeal`), while `customerValueHorizonMonths` (`src/types/calculator.ts:45`, `src/lib/validation/calculator.ts:81`) is **completely unused** anywhere in `economics.ts`! Thus CAC Payback Period (`CAC / (ARPA * GM%)`) and multi-year LTV:CAC cannot be modeled.
4. **Absence of Cohort Time-Lag Matching:**
   - Period-$t$ `acquisitionSpend` is divided by period-$t$ deals rather than cohort-lagged deals closing at $t + \text{salesCycleDays}$.

---

## 8. Sales Capacity Planning Audit (Section 18)

### 8.1 Exact Implemented Formulas (`capacity.ts`)
- Workload per rep: `funnel[stage] / salesTeamSize` for `prospects`, `bookedMeetings`, `attendedMeetings`, `qualifiedOpportunities`.
- When `repCapacityPerPeriod > 0`:
  - `totalSuppliedCapacity = salesTeamSize * repCapacityPerRep`
  - `additionalCapacityNeeded = max(0, funnel.bookedMeetings - totalSuppliedCapacity)`
  - `requiredTeamSizeAtSuppliedProductivity = funnel.bookedMeetings === 0 ? 0 : ceilActivity(funnel.bookedMeetings / repCapacityPerRep)`

### 8.2 Commercial & Operational Defects
1. **Unit-Alignment Conflict Between Type Docs/Diagnostics and Capacity Math:**
   - `src/types/calculator.ts:78` documents `repCapacityPerPeriod` as *"User-supplied capacity per rep (meetings or prospects)"*, and `diagnostics.ts:363` states *"outreach or meeting load"*. Yet `capacity.ts:68-70` hardcodes comparison exclusively against `funnel.bookedMeetings`! (UI `CalculatorInputPanel.tsx:808` specifies *"Booked meetings capacity per rep"*). Any API consumer passing prospect outreach capacity gets silent unit corruption.
2. **Omission of Core B2B Capacity Variables:**
   - **No Rep Ramp-Up Curve:** Assumes 100% Day-1 productivity for both existing and newly added headcount (standard mid-market/enterprise ramp takes 3–9 months).
   - **No Working Days / PTO / Utilization / Admin Load:** Treats `monthly` (30d), `quarterly` (90d), and `annual` (365d) uniformly without accounting for ~20/62/250 working days, holidays, or non-selling admin/CRM time (Salesforce *State of Sales*, 5th Ed.: reps spend only ~28% of time selling).
   - **No Existing Pipeline Servicing Load:** In `gap` mode, reps must still run late-stage meetings and close the deals behind `currentExpectedRevenue`, yet `capacity.ts` checks capacity *only* against `incrementalGap` `bookedMeetings`.
   - **No SDR vs. AE Role Separation:** `prospectsPerRep` divides prospecting outreach across `salesTeamSize` (defined in UI as reps handling booked meetings), conflating SDR outbound capacity with AE closing capacity.
   - **Booked vs. Attended & Follow-Up Meetings:** Ignores multi-meeting deal progression (demos, technical reviews, procurement calls) and no-show calendar waste.

---

## 9. Sales Cycle & Time Horizon Audit (Section 19)

### 9.1 Implemented Logic (`sales-cycle.ts`, `funnel.ts:90-101`, `constants.ts:6-10`)
- `PLANNING_HORIZON_DAYS`: `monthly: 30`, `quarterly: 90`, `annual: 365`.
- `exceedsHorizon = salesCycleDays > planningHorizonDays`.
- **Positive Feature:** `sales-cycle.ts:13-18` provides clear `baseDistinctions` separating in-period closing (existing pipeline) from future-period pipeline generation, and warns via `SALES_CYCLE_EXCEEDS_HORIZON` / `SALES_CYCLE_TIMING_RISK` when `salesCycleDays > planningHorizonDays`.

### 9.2 Closing-Within-Period Fallacy (Unaddressed Middle Regime)
- **Critical Timing Blind Spot:** The engine emits **zero warning** whenever `salesCycleDays <= planningHorizonDays`!
  - Suppose `planningPeriod = "quarterly"` (`90` days) and `salesCycleDays = 60` days (`60 <= 90`, so `exceedsHorizon = false`). Only prospects contacted in the **first 30 days** of the quarter have enough remaining days to close within the quarter on average (`(90 - 60) / 90 = 33.3%` of the period). Prospects contacted in Months 2 and 3 will spill into Q2.
  - At the boundary (`salesCycleDays = 90` on a `90`-day quarter), `90 > 90` is `false`, so **no timing risk fires**, even though virtually **0%** of newly contacted prospects can complete a 90-day cycle inside the same 90-day window!
- **Missing Pipeline-Creation Horizon Split:** The model never splits required activity into (a) pipeline needed within the closing window vs. (b) pipeline-generation targets for period $t+1$, nor does it separate `contact-to-opp` lag from `opp-to-close` lag.

---

## 10. Exhaustive Audit of Diagnostics & Action-Plan Rules (Sections 20, 28)

### 10.1 Complete Rule Extraction

#### A. Engine-Level Findings (`funnel.ts:89-192`)
| Code | Trigger Condition | Severity | Notes |
| :--- | :--- | :--- | :--- |
| `SALES_CYCLE_EXCEEDS_HORIZON` | `salesCycleDays !== undefined && salesCycleDays > PLANNING_HORIZON_DAYS[planningPeriod]` | `warning` | Misses `salesCycleDays <= horizonDays` partial-period truncation. |
| `TARGET_ALREADY_MET` | `relevantRevenue === 0 && targetRevenue > 0 && mode === "gap"` | `info` | Does not trigger in `total` mode even when `currentExpectedRevenue >= targetRevenue`. |
| `ZERO_DEAL_VALUE` | `relevantRevenue > 0 && averageDealValue <= 0` | `critical` | Sets `status = "UNAVAILABLE"`. |
| `ZERO_CONVERSION_RATE` | `relevantRevenue > 0 && averageDealValue > 0 && anyRate <= 0` | `critical` | Sets `status = "IMPOSSIBLE"`. |

#### B. Diagnostic Rules (`diagnostics.ts:81-440`)
Sorted by `SEVERITY_ORDER` (`critical: 0, warning: 1, info: 2`), then `DIAGNOSTIC_CATEGORIES` declaration order:

| ID & Category | Exact Trigger Condition | Severity Rule | Basis (User / Heuristic / Benchmark) | Recommended Action & Suggested JAS Category |
| :--- | :--- | :--- | :--- | :--- |
| `diag-target-already-achieved` (`TARGET_ALREADY_ACHIEVED`) | `result.status === "VALID" && result.mode === "gap" && result.revenueGap <= 0` | `info` | User targets (`targetRevenue`, `currentExpectedRevenue`) | Maintain pipeline hygiene & build next-period pipeline. *(None)* |
| `diag-insufficient-prospect-volume` (`INSUFFICIENT_PROSPECT_VOLUME`) | `currentComparisonConfirmed === true && prospects.status === "AVAILABLE" && prospects.additionalNeeded > 0` | `critical` if `achievementPercentage < 50`, else `warning` | Derived requirement vs user current count; **50% severity threshold is heuristic** | Expand prospect sourcing or improve booking rate. *(`Lead generation`)* |
| `diag-insufficient-meeting-volume` (`INSUFFICIENT_MEETING_VOLUME`) | `currentComparisonConfirmed === true` and (`bookedMeetings` or `attendedMeetings` has `status === "AVAILABLE" && additionalNeeded > 0`) | `critical` if `min(achievementPercentage) < 50`, else `warning` | Derived requirement vs user current count; **50% severity threshold is heuristic** | Increase booked meetings or improve attendance/qualification. *(`Qualified meeting generation`)* |
| `diag-booking-conversion-gap` (`BOOKING_CONVERSION_GAP`) | `targetAssumptions.contactToBookingRate - assumptions.contactToBookingRate > 0` | `critical` if `pointGap >= 15 \|\| relativeGapPct >= 30`, else `warning` | User-supplied `targetAssumptions` vs `assumptions`; **15pp / 30% thresholds are heuristics** | Review outreach messaging, targeting, follow-up cadence. *(`Lead generation`)* |
| `diag-attendance-conversion-gap` (`ATTENDANCE_CONVERSION_GAP`) | `targetAssumptions.meetingAttendanceRate - assumptions.meetingAttendanceRate > 0` | `critical` if `pointGap >= 15 \|\| relativeGapPct >= 30`, else `warning` | User-supplied `targetAssumptions`; **15pp / 30% heuristics** | Pre-meeting reminders, calendar confirmations, agenda clarity. *(`Qualified meeting generation`)* |
| `diag-qualification-conversion-gap` (`QUALIFICATION_CONVERSION_GAP`) | `targetAssumptions.qualificationRate - assumptions.qualificationRate > 0` | `critical` if `pointGap >= 15 \|\| relativeGapPct >= 30`, else `warning` | User-supplied `targetAssumptions`; **15pp / 30% heuristics** | Tighten ICP qualification criteria & standardize discovery. *(`Customer acquisition`)* |
| `diag-opportunity-win-rate-gap` (`OPPORTUNITY_WIN_RATE_GAP`) | `targetAssumptions.opportunityWinRate - assumptions.opportunityWinRate > 0` | `critical` if `pointGap >= 15 \|\| relativeGapPct >= 30`, else `warning` | User-supplied `targetAssumptions`; **15pp / 30% heuristics** | Audit deal loss reasons, proposal positioning, stakeholder alignment. *(`Business consulting`)* |
| `diag-low-deal-value` (`LOW_DEAL_VALUE_RELATIVE_TO_TARGET`) | `result.status === "VALID" && relevantRevenue > 0 && averageDealValue > 0 && wonDeals >= 20 && (averageDealValue / relevantRevenue) < 0.05` | `warning` | **Pure JAS heuristic** (`>= 20` deals & `< 5%` target share) | Evaluate multi-year contracts, packaging/upsell, higher-ACV segments. *(`Customer acquisition`)* |
| `diag-capacity-constraint` (`CAPACITY_CONSTRAINT`) | `capacity.status === "AVAILABLE" && (additionalCapacityNeeded > 0 \|\| requiredTeamSizeAtSuppliedProductivity > teamSize)` | `critical` if `requiredTeamSize >= teamSize * 1.5`, else `warning` | User `teamSize` & `repCapacityPerPeriod`; **1.5x severity threshold is heuristic** | Improve conversion rates, automate bottlenecks, or add capacity. *(`Recruitment`)* |
| `diag-sales-cycle-timing-risk` (`SALES_CYCLE_TIMING_RISK`) | `salesCycle.status === "AVAILABLE" && salesCycle.exceedsHorizon` (`salesCycleDays > planningHorizonDays`) | `warning` | User `salesCycleDays` vs `30/90/365` horizon | Separate in-period closing from future pipeline generation. *(`Business consulting`)* |
| `diag-insufficient-data` (`INSUFFICIENT_DATA`) | Any of 5 checks: `result.status !== "VALID"`, `!currentComparisonConfirmed`, all `comparison` != `"AVAILABLE"`, `capacity.status !== "AVAILABLE"`, `salesCycle.status !== "AVAILABLE"`, or `!targetAssumptions` | `warning` if `result.status !== "VALID"`, else `info` | Data completeness gate | Confirm current activity, capacity, sales cycle, and target rates. *(None)* |

#### C. Action-Plan Prioritization & CTA Rules (`action-plan.ts`, `requirements/category-suggestions.ts`, `requirements/diagnostic-summary.ts`)
- **Sort Order (`action-plan.ts:131-135`):** First by `SEVERITY_RANK` (`critical: 0, warning: 1, info: 2`), then by fixed `CATEGORY_IMPACT_RANK`:
  1. `CAPACITY_CONSTRAINT`
  2. `QUALIFICATION_CONVERSION_GAP`
  3. `OPPORTUNITY_WIN_RATE_GAP`
  4. `BOOKING_CONVERSION_GAP`
  5. `ATTENDANCE_CONVERSION_GAP`
  6. `INSUFFICIENT_MEETING_VOLUME`
  7. `INSUFFICIENT_PROSPECT_VOLUME`
  8. `LOW_DEAL_VALUE_RELATIVE_TO_TARGET`
  9. `SALES_CYCLE_TIMING_RISK`
  10. `INSUFFICIENT_DATA`
  11. `TARGET_ALREADY_ACHIEVED`
- **External JAS CTA:** Appends `"(Optional: if you want external support, you may submit a \"<category>\" requirement to JAS.)"` only when `suggestedRequirementCategory` is set. `SafeDiagnosticSummary` strictly bands `revenueGapBand`, `meetingRequirementBand`, and `dealValueBand`, transmitting zero exact numbers or PII.

### 10.2 Diagnostic & Action-Plan Defects (False Positives, False Negatives, Zero-Gap & CTA Analysis)
1. **Chronic False Positive in Browser UI (`INSUFFICIENT_DATA`):** Because `targetAssumptions` is **never exposed in `CalculatorInputPanel.tsx`**, `!input.businessContext?.targetAssumptions` is always `true` in UI sessions. Even if a user enters every single visible field (revenue, deal value, 4 rates, sales cycle, team size, rep capacity, confirmed current activity), `INSUFFICIENT_DATA` still fires!
2. **False Positive for High-Velocity SMB / PLG (`LOW_DEAL_VALUE_RELATIVE_TO_TARGET`):** Hardcoding `wonDeals >= 20` and `dealShare < 5%` flags healthy volume motions (e.g., 25 deals/quarter at $2,000 ACV = $50k) as problematic and pushes upmarket ACV expansion without checking gross margin, CAC payback, or capacity. Moreover, `wonDeals >= 20` and `V / R < 0.05` are nearly algebraically redundant (`V / R < 0.05` already implies `R / V > 20`).
3. **False Negatives (`qualifiedOpportunities` & `wonDeals` Shortfalls Ignored):** `checkVolumeShortfalls` (`diagnostics.ts:159-236`) only inspects `prospects`, `bookedMeetings`, and `attendedMeetings`. If a team has enough meetings but a shortfall in `qualifiedOpportunities` or `wonDeals`, zero volume-shortfall diagnostic is generated!
4. **False Cohort Attribution (`diagnostics.ts:262`):** Labels conversion gaps as `"Observed Performance Bottleneck"` whenever `historicalCohortConfirmed === true`, even though it compares `targetAssumptions` against `input.assumptions` (planning inputs), not against `historical.metrics` (actual counts).
5. **Zero-Gap Mode Behavior (`revenueGap === 0`):**
   - In `gap` mode with `revenueGap === 0`, `TARGET_ALREADY_ACHIEVED` fires and `requiredFunnel` zeroes out (suppressing volume/deal-value/capacity alerts). However, `CONVERSION_GAP`, `SALES_CYCLE_TIMING_RISK`, and `INSUFFICIENT_DATA` **still fire** alongside `TARGET_ALREADY_ACHIEVED`, creating mixed signals when the user has already covered the period target.
   - In `total` mode, `TARGET_ALREADY_ACHIEVED` **never fires** (`diagnostics.ts:82`: `result.mode !== "gap"`), even if `currentExpectedRevenue >= targetRevenue`.
6. **Non-Dynamic Action Ranking:** `CATEGORY_IMPACT_RANK` statically ranks `QUALIFICATION_CONVERSION_GAP` (#2) above `OPPORTUNITY_WIN_RATE_GAP` (#3) and `BOOKING_CONVERSION_GAP` (#4) regardless of which stage actually has the largest marginal bottleneck or sensitivity elasticity.
7. **External JAS CTA Appropriateness:**
   - *Governance alignment:* Excellent compliance with `AGENTS.md` Rule 4 — strictly optional, non-preselected, privacy-banded (`SafeDiagnosticSummary`), and suppressed for `TARGET_ALREADY_ACHIEVED` and `INSUFFICIENT_DATA`.
   - *Commercial taxonomy bias:* Mapping `CAPACITY_CONSTRAINT` strictly to `"Recruitment"` biases users toward hiring headcount when workflow automation, territory rebalancing, or conversion enablement may be superior; mapping `OPPORTUNITY_WIN_RATE_GAP` and `SALES_CYCLE_TIMING_RISK` to `"Business consulting"` is a JAS service-catalog heuristic rather than a neutral RevOps prescription.

---

## 11. Authoritative External References (Access Date: `2026-12-11`)

All citations below were retrieved and verified via `search_web` during this audit.

1. **Winning by Design — Revenue Architecture & The Bowtie Standard**
   - **Source Title:** *Revenue Architecture* (Book) & *The Bowtie Standard* (Research)
   - **Publisher / Author:** Winning by Design / Jacco van der Kooij
   - **Exact URLs:** `https://winningbydesign.com/books/revenue-architecture/` ; `https://winningbydesign.com/research/the-bowtie-standard/`
   - **Publication Date:** October 10, 2023 (*Revenue Architecture*); January 22, 2026 (*The Bowtie Standard*)
   - **Access Date:** `2026-12-11`
   - **Methodology:** Models recurring-revenue GTM as a dual-sided Bowtie across acquisition (left of commit) and onboarding/retention/expansion (right of commit), standardized by Volume Metrics ($VM$), Conversion Rates ($CR$), and Time/Velocity ($\Delta t$).
   - **Relationship to JAS Funnel:** Validates JAS Funnel's sequential left-side conversion math (`CR1 * CR2 * CR3 * CR4`), while exposing JAS Funnel's lack of stage-level velocity ($\Delta t_x$) and complete omission of post-sale retention/expansion/NRR.
   - **Limitations:** Designed primarily for recurring-revenue/SaaS motions; requires disciplined CRM timestamp hygiene to measure $\Delta t$ accurately.

2. **Forrester (formerly SiriusDecisions) — The B2B Revenue Waterfall™**
   - **Source Title:** *Putting Forrester’s B2B Revenue Waterfall Into Action: Six Tips For Laser-Focused Targeting*
   - **Publisher / Author:** Forrester Research / Alisa Groocock
   - **Exact URL:** `https://go.forrester.com/blogs/putting-forresters-b2b-revenue-waterfall-into-action-six-tips-for-laser-focused-targeting/`
   - **Publication Date:** July 22, 2021 (Waterfall framework introduced May 4, 2021)
   - **Access Date:** `2026-12-11`
   - **Methodology:** Backward demand-to-revenue planning with strict stage entry/exit SLAs, centered on **buying groups / demand units** rather than isolated individual leads, and covering both net-new and customer expansion opportunities.
   - **Relationship to JAS Funnel:** Highlights JAS Funnel's ambiguity between individual contacts, buying groups/accounts, and outreach touches (`Prospects / Accounts Contacted`), as well as the absence of multi-meeting committee progression.
   - **Limitations:** Enterprise-oriented framework requiring cross-functional Marketing/SDR/AE/CS governance and buying-group attribution tooling.

3. **David Skok — SaaS Metrics 2.0 (Unit Economics, CAC & Gross Margin)**
   - **Source Title:** *SaaS Metrics 2.0 – A Guide to Measuring and Improving What Matters*
   - **Publisher / Author:** For Entrepreneurs / David Skok (Matrix Partners)
   - **Exact URL:** `https://www.forentrepreneurs.com/saas-metrics-2/`
   - **Publication Date:** Not explicitly stated in retrieved summary (classic ongoing reference guide)
   - **Access Date:** `2026-12-11`
   - **Methodology:** Defines fully loaded CAC (`Total S&M Expenses / New Customers Acquired`), Gross Margin-adjusted LTV (`(ARPA * GM%) / Churn`), LTV:CAC (`> 3:1`), and Gross-Margin-adjusted CAC Payback (`CAC / (ARPA * GM%)`, target `< 12 months`).
   - **Relationship to JAS Funnel:** Validates JAS Funnel's refusal to fabricate LTV without churn/retention inputs, but exposes flaws in making `grossMarginRate` optional, leaving `customerValueHorizonMonths` unused, lumping fixed headcount and variable ad spend into `acquisitionSpend`, and dividing total period spend by `gap` deals.
   - **Limitations:** Constant-churn LTV assumptions break down in early-stage startups or businesses with negative net churn (where cohort/discounted cash-flow LTV is required).

4. **Bessemer Venture Partners — Scaling to $100 Million (Pipeline Coverage & CAC Payback Benchmarks)**
   - **Source Title:** *Scaling to $100 Million*
   - **Publisher / Author:** Bessemer Venture Partners (BVP Atlas)
   - **Exact URL:** `https://www.bvp.com/atlas/scaling-to-100-million`
   - **Publication Date:** September 21, 2021 (updated January 19, 2022)
   - **Access Date:** `2026-12-11`
   - **Methodology:** Segmented pipeline coverage (separating new-logo vs expansion, typically 3x–4x open pipeline coverage) paired with Gross-Margin-adjusted CAC Payback benchmarks (`<12m` SMB, `<18m` Mid-market, `<24m` Enterprise).
   - **Relationship to JAS Funnel:** Demonstrates why `nominalQualifiedPipelineValue / relevantRevenue` (`~ 1 / winRate`) is a *required creation multiple*, not true open pipeline coverage, and why `booked_arr` vs `closed_won` vs expansion motions need segmentation.
   - **Limitations:** Benchmarks reflect venture-backed cloud/SaaS cohorts and do not translate directly to non-recurring services, manufacturing, or low-margin supply businesses.

5. **Salesloft — Weighted Pipeline vs. Nominal Pipeline Coverage**
   - **Source Title:** *Weighted Pipeline*
   - **Publisher / Author:** Salesloft Help Center / Revenue Operations Documentation
   - **Exact URL:** `https://help.salesloft.com/s/article/Weighted-Pipeline`
   - **Publication Date:** Not stated in retrieved summary
   - **Access Date:** `2026-12-11`
   - **Methodology:** Distinguishes unweighted nominal pipeline ($\sum \text{Deal Value}$, benchmark 3x–4x) from stage-probability-weighted pipeline ($\sum \text{Deal Value}_i \times \text{Stage Probability}_i$, target ~1.0x quota).
   - **Relationship to JAS Funnel:** Confirms JAS Funnel only computes nominal qualified pipeline (`Q * V`) under a single flat win rate, omitting stage-weighted pipeline and open-vs-created coverage tracking.
   - **Limitations:** Weighted pipeline remains vulnerable to optimistic rep stage progression and stale opportunities unless CRM stage exit criteria are enforced.

6. **Stripe, Chargebee & PwC — Bookings vs. ARR vs. Recognized Revenue (ASC 606)**
   - **Source Titles:** *Bookings vs. ARR Explained* (Stripe); *Ultimate Guide to SaaS Revenue Recognition Under ASC 606* (Chargebee); *Revenue Recognition Q&A Guide for Software and SaaS Entities* (PwC)
   - **Publishers:** Stripe; Chargebee; PwC
   - **Exact URLs:** `https://stripe.com/resources/more/bookings-vs-arr-explained-what-each-is-and-how-businesses-should-use-both` ; `https://www.chargebee.com/blog/saas-revenue-recognition-guide/` ; `https://www.pwc.com/us/en/industries/tmt/library/revenue-recognition-saas-entities-faq.html`
   - **Publication Dates:** Not stated in retrieved summaries
   - **Access Date:** `2026-12-11`
   - **Methodology:** Differentiates non-GAAP Bookings (contract value at signature), ARR (annualized recurring subscription run-rate excluding one-time fees), and GAAP ASC 606 Recognized Revenue (ratably earned over performance obligation delivery).
   - **Relationship to JAS Funnel:** Proves JAS Funnel's `revenueMeasurement` defect: treating `recognized_revenue` and `gross_pipeline` with the identical `R / V` bookings equation produces severe GAAP timing mismatches (`recognized_revenue`) and `1 / winRate` inflation (`gross_pipeline`).
   - **Limitations:** Accounting standards govern financial reporting rather than forward sales activity budgeting; both must be bridged explicitly via contract-start timing and delivery schedules.

7. **Salesforce — State of Sales (5th Edition) (Rep Selling-Time Utilization)**
   - **Source Title:** *State of Sales Report, 5th Edition*
   - **Publisher / Author:** Salesforce
   - **Exact URL:** `https://www.salesforce.com/news/stories/state-of-sales-report-5th-edition/`
   - **Publication Date:** December 8, 2022
   - **Access Date:** `2026-12-11`
   - **Methodology:** Empirical survey of global sales professionals showing reps spend only **28% of their week actually selling**, with 72% consumed by administrative tasks, CRM entry, and internal workflows.
   - **Relationship to JAS Funnel:** Demonstrates why `capacity.ts` multiplying raw `teamSize * repCapacityPerPeriod` without modeling utilization, admin load, existing-pipeline servicing, or ramp curves overstates usable selling bandwidth.
   - **Limitations:** Survey averages vary across inside vs field sales, automation maturity, and SDR/AE role specialization.

8. **Corporate Finance Institute (CFI) — Sensitivity Analysis & Ceteris Paribus Limits**
   - **Source Title:** *What is Sensitivity Analysis?*
   - **Publisher / Author:** Corporate Finance Institute (CFI)
   - **Exact URL:** `https://corporatefinanceinstitute.com/resources/knowledge/modeling/what-is-sensitivity-analysis/`
   - **Publication Date:** Not stated in retrieved summary
   - **Access Date:** `2026-12-11`
   - **Methodology:** Documents one-way univariate sensitivity analysis, its reliance on *ceteris paribus*, its blindness to inter-variable correlation and joint non-linear risks, and the absence of outcome probabilities (requiring scenario bundles or Monte Carlo simulation).
   - **Relationship to JAS Funnel:** Directly characterizes `buildSensitivityVisualizationData` (`sensitivity-data.ts`) and `ScenarioSimulatorPanel.tsx`, where raising `averageDealValue` (+25%) or `qualificationRate` (+15pp) holds win rate, cycle days, and cost strictly fixed.
   - **Limitations:** Multi-variable correlated modeling (Monte Carlo) adds complexity and requires empirical covariance assumptions that small/early-stage teams often lack.

---

## 12. Prioritized Remediation Recommendations (Methodology Level)

1. **Fix `revenueMeasurement` Mathematical Dispatch (Critical):**
   - If `revenueMeasurement === "gross_pipeline"`, treat `relevantRevenue` as Stage 4 pipeline (`qualifiedOpportunities = ceil(relevantRevenue / averageDealValue)`) rather than `wonDeals`, and do not divide by `opportunityWinRate`.
   - If `revenueMeasurement === "recognized_revenue"`, require a warning/incompatibility banner (or contract-duration/recognition-lag parameter) explaining that `R / V` yields *bookings equivalent*, not ASC 606 in-period recognized revenue.
2. **Repair `INCREASED_OUTREACH` Scenario Bug & Expose Forward Capacity Inputs:**
   - Either rename the preset in `ScenarioSimulatorPanel.tsx` to `CUSTOM` / a dedicated `IMPROVED_BOOKING` type, or implement an actual outreach-volume preset using `prospectsCapacity`, eliminating the spurious `No prospectsCapacity or meetingCapacity override...` warning.
3. **Eliminate Unexposed-Field False Positives in `diagnostics.ts`:**
   - Do not trigger `INSUFFICIENT_DATA` for `!targetAssumptions` when the UI provides no way to input `targetAssumptions` (or expose optional target rates in the UI). Compare `input.assumptions` against `historical.metrics` when `historicalCohortConfirmed` is true, instead of mislabeling planning inputs as `"Observed Performance Bottleneck"`.
4. **Fix Sales-Cycle Closing Window Fallacy (`sales-cycle.ts`):**
   - Warn whenever `salesCycleDays >= 0.5 * planningHorizonDays` (not only `> planningHorizonDays`), and report the effective in-period closing fraction `max(0, (planningHorizonDays - salesCycleDays) / planningHorizonDays)` to prevent unrealistic same-quarter closing expectations.
5. **Align `economics.ts` Denominators & `capacity.ts` Scope:**
   - In `gap` mode, avoid dividing full-period `acquisitionSpend` by incremental-gap `wonDeals` (or explicitly separate total-period vs incremental spend). Separate fixed rep payroll from variable media/outbound spend, wire or remove dead schema fields (`customerValueHorizonMonths`, `extendedActivity.revenueGenerated`), and model rep utilization/ramp/existing-pipeline load in `capacity.ts`.
