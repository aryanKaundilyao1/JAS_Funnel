# Agent 05 Independent Audit Report — Product Usefulness, UX, Business Suitability & Empirical Validation

**Audited Repository:** `/Users/aryankaundilya/Downloads/JAS_Funnel-main`  
**Git Commit:** `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`  
**Audit Role:** Agent 05 — Founder, Sales Manager & Product Strategy Reviewer  
**Predictive Accuracy Status:** **NOT ESTABLISHED**

---

## Executive Summary

JAS Funnel (`JAS-TOOL-001`, `CALCULATION_VERSION = "1.0.0"`) is a disciplined, privacy-first, browser-side reverse-funnel planning calculator built in pure TypeScript. Unlike typical lead-gen marketing calculators that pre-fill optimistic benchmarks, emit uncalibrated revenue promises, or capture user financials silently, JAS Funnel enforces a **neutral zero-state**, keeps exact inputs in browser state by default, refuses to invent external industry benchmarks or LTV, distinguishes `"Observed Performance Bottleneck"` from `"Modeled Improvement Opportunity"`, and flags non-cohort historical ratios above 100% (`status: "INCOMPATIBLE"`).

However, viewed through the eyes of a **first-time founder, sales manager, and commercial strategist**, the current product has significant **structural, UX-wiring, and domain-fit limitations**:

1. **Predictive Accuracy is NOT ESTABLISHED.** There is zero empirical outcome tracking, calibration dataset, or uncertainty range in the repository. Every figure is a deterministic point calculation (`ceilActivity` sequentially at each stage in `src/lib/calculator/funnel.ts`, or `Math.floor` forward-modeling in `src/lib/calculator/scenarios.ts`).
2. **Critical Engine-to-UI Disconnections ("Dead-End Promises"):** Several high-value capabilities implemented in `src/lib/calculator/*` and `src/types/calculator.ts` have **no UI inputs** in `src/components/calculator/CalculatorInputPanel.tsx`:
   - `businessContext.targetAssumptions` is never editable in the UI, so **none of the 4 conversion-gap diagnostics** (`BOOKING_CONVERSION_GAP`, `ATTENDANCE_CONVERSION_GAP`, `QUALIFICATION_CONVERSION_GAP`, `OPPORTUNITY_WIN_RATE_GAP`) can ever trigger via the web interface, and `INSUFFICIENT_DATA` *always* warns UI users that no target assumptions were supplied.
   - `economics.expectedCac`, `economics.costPerBookedMeeting`, and `economics.costPerQualifiedOpportunity` have no UI inputs, so **`estimatedRequiredAcquisitionSpend` and `additionalAcquisitionBudget` always display `"Additional input required"`** in `EconomicsCapacityPanel.tsx`—even after a user fills in `acquisitionSpend`.
   - `extendedActivity` (`repliesReceived`, `positiveReplies`, `proposalsSent`, `revenueGenerated`) and `businessContext.historicalCohortConfirmed` have no UI inputs, and `analysis.historical` metrics are never displayed in any workspace tab.
   - `ScenarioOverrides.prospectsCapacity` and `meetingCapacity` (for forward-modeling outreach capacity) are implemented in `scenarios.ts` but omitted from `ScenarioSimulatorPanel.tsx` Custom overrides, while the `INCREASED_OUTREACH` preset actually mutates `contactToBookingRate * 1.5` and labels itself `"Improved booking"`.
3. **Mandatory Sign-In / Onboarding Gate Before Calculator Access:** `src/app/funnel/page.tsx` redirects unauthenticated users to `/auth/sign-in?returnTo=%2Ffunnel` and incomplete profiles to `/onboarding`. For a free, browser-side planning utility advertising `"Free to use"` and `"Try an example"`, forcing account creation and onboarding *before* a visitor can touch a single slider or inspect an example adds severe top-of-funnel friction.
4. **Business-Model Applicability:** The rigid 5-stage outbound-meeting funnel (`Prospects -> Booked Meetings -> Attended Meetings -> Qualified Opportunities -> Won Deals`) fits **outbound-led B2B SaaS, B2B software agencies, and marketing agencies** reasonably well for new-logo planning, but degrades sharply for **AV/LED display providers, industrial manufacturers, recruitment agencies (two-sided marketplaces), and enterprise professional-services firms** due to missing procurement/RFQ/proposal stages, single scalar `averageDealValue`, absence of expansion/repeat-account modeling, and lack of multi-period pipeline carryover math.

---

## 1. Codebase Inspection Findings (Pages, Inputs, Charts, Diagnostics, Reports & Quick Enquiry)

### 1.1 Calculator Entry & Workspace Architecture
- **Route & Auth Gate (`src/app/funnel/page.tsx`, `src/app/sales-funnel-calculator/page.tsx`):** `/sales-funnel-calculator` permanently redirects to `/funnel`. `/funnel` (`FunnelCalculatorPage`) requires `getVerifiedSession()` and `session.user.profileCompleted` before rendering `<CalculatorWorkspace />`.
- **Workspace Layout (`src/components/calculator/CalculatorWorkspace.tsx`):**
  - Header includes breadcrumb, tagline (`Know your gap. Plan your growth.`), trust badges (`Free to use.`, `Free JAS account.`, `Browser-side calculations.`), and 5 action buttons (`Reset`, `Try an example`, `Settings`, `Copy report`, `Print / PDF`).
  - Responsive grid: `grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)_296px] 2xl:grid-cols-[360px_minmax(0,1fr)_316px]`.
  - Five analytical tabs: `Overview`, `Funnel`, `Scenarios`, `Economics`, `Action Plan`.
  - Below tabs: persistent `"FROM INSIGHT TO ACTION"` banner, `ResearchContributionCard`, JAS Community card, and 4 educational `<details>` FAQs.

### 1.2 Inputs, Tooltips & Progressive Readiness
- **Neutral Initial State (`src/hooks/use-calculator.ts`):** `EMPTY_CALCULATOR_INPUT` initializes `currency: "USD"`, `planningPeriod: "quarterly"`, `revenueMeasurement: "closed_won"`, `mode: "gap"`, and all numeric fields at `0`. `computeCalculatorReadiness` classifies state into `"initial"`, `"partial"`, or `"complete"`.
- **Example State (`EXAMPLE_CALCULATOR_INPUT`):** `$100,000` target, `$40,000` expected, `$10,000` deal value, rates `10% / 80% / 25% / 20%`. Clearly flagged with `"Illustrative example"` or `"Example (edited)"` badges in `CalculatorInputPanel.tsx` and disclaimers in exports.
- **Tooltips / Field Help (`FieldHelp` in `CalculatorInputPanel.tsx`):** Clicking the `(i)` icon expands an inline explanation card. For `contactToBookingRate`, the numeric example is always visible below the slider (`Example: If 100 prospects are contacted and 12 book a meeting, the booking rate is 12%.`), whereas the other three conversion rates hide their examples inside the click-to-open `FieldHelp`.
- **Input Formatting & Guards:** `FormattedNumberInput` prevents mouse-wheel accidental edits (`onWheel={(e) => e.currentTarget.blur()}`), strips currency/percent symbols, and preserves blank optional fields as `undefined` rather than coercing to `0`.
- **Observed Semantic Bug in `revenueMeasurement`:** `CalculatorInputPanel.tsx` offers `"Gross pipeline created — planning only"` (`gross_pipeline`). However, `calculateFunnelForMode` in `src/lib/calculator/funnel.ts` ignores `revenueMeasurement` completely: even when `gross_pipeline` is selected, it divides `relevantRevenue / averageDealValue` to get `wonDeals` and then divides by `opportunityWinRate` to demand $1/\text{winRate}$ times as much qualified pipeline—producing an inflated target when the user only wanted to create $X of gross pipeline.
- **Unwired Fields in `CalculatorInputPanel.tsx`:**
  - `extendedActivity` (`repliesReceived`, `positiveReplies`, `proposalsSent`, `revenueGenerated`) — defined in `types/calculator.ts`, `validation/calculator.ts`, and `historical.ts`, absent from UI.
  - `businessContext.targetAssumptions` — required by `checkConversionGaps` in `diagnostics.ts`, absent from UI.
  - `businessContext.historicalCohortConfirmed` — used in `historical.ts` & `diagnostics.ts`, absent from UI.
  - `economics.expectedCac`, `costPerBookedMeeting`, `costPerQualifiedOpportunity`, `customerValueHorizonMonths` — used in `economics.ts`, absent from UI.
  - `businessContext.country`, `targetMarkets`, `businessModel`, `customerAcquisitionModel` — absent from `"About your business"` (which only renders a 4-option `industry` select and `companySize`).

### 1.3 Charts, Scenarios, Economics, Diagnostics, Action Plan & Reports
- **KPI Cards (`KpiSummaryCards.tsx`):** Mode switch (`Remaining revenue gap` vs `Total revenue target`), 4 cards (`Revenue gap`/`Revenue surplus`, `Target attainment`, `Required nominal pipeline`, `Required deals`), and explicit `#deal-value-error` (`UNAVAILABLE`) and `#impossible-warning` (`IMPOSSIBLE`) banners.
- **Visualizations (`src/components/visualizations/*`):**
  - `RevenueDonutChart.tsx`: SVG ring capped visually at 100% while displaying actual attainment % in center; clear legend.
  - `VisualizationWorkspace.tsx`: Switches between `Funnel` (`FunnelChart.tsx`), `H-Bar` & `V-Bar` (`ComparisonBarChart.tsx` via Recharts), `Pictorial` (`PictorialChart.tsx` with explicit `scaleDisclosure`), and `Table` (`AccessibleDataTable.tsx`). **Code hygiene defect observed:** `VisualizationWorkspace.tsx` lines 142–190 contain a duplicate `if (readiness && readiness.stage !== "complete")` guard block.
  - `FunnelChart.tsx`: Clearly warns that stylized funnel widths (`Math.max(18, stage.illustrativeWidthPct)`) are non-linear and directs users to H-Bar/V-Bar for exact quantitative scale.
- **Scenarios (`ScenarioSimulatorPanel.tsx`, `SensitivityCurveChart.tsx`, `src/lib/calculator/scenarios.ts`):**
  - Presets: `BASELINE`, `IMPROVED_CONVERSION` (`qualificationRate + 15` pts), `INCREASED_OUTREACH` (actually `contactToBookingRate * 1.5`—misnamed relative to `ScenarioType`), `IMPROVED_DEAL_VALUE` (`averageDealValue * 1.25`), and `CUSTOM`.
  - **Code hygiene defect observed:** Duplicate `if (readiness && readiness.stage !== "complete")` block at lines 210–258.
  - Custom inputs use raw `<input type="number">` with `Number(e.target.value) || 0` instead of `FormattedNumberInput`, making clearing/editing less smooth and omitting `prospectsCapacity` / `meetingCapacity` forward-modeling overrides.
  - `SensitivityCurveChart.tsx` plots 9 ceteris-paribus points (`buildSensitivityVisualizationData` in `src/lib/visualization/sensitivity-data.ts`) against `Required booked meetings`. Note: the chart starts at `0` (where calculation is `"UNAVAILABLE"` and filtered out), so the plotted line spans from step 1 up to `max(40, baseline * 2, baseline + 20)`, which is clean and avoids division-by-zero crashes.
- **Economics & Capacity (`EconomicsCapacityPanel.tsx`, `economics.ts`, `capacity.ts`):**
  - Badges every metric as `User input`, `Derived estimate`, or `Missing input`.
  - **Broken Unlock Flow:** Displays `"Est. required acquisition spend"` and tells the user `"Acquisition Spend (or unit cost inputs) unlocks CAC, cost per booked meeting, and cost per qualified opportunity"`, yet entering `acquisitionSpend` leaves `"Est. required acquisition spend"` stuck on `"Additional input required"` because `economics.ts` lines 130–151 only compute it from `expectedCac`, `costPerQualifiedOpportunity`, or `costPerBookedMeeting` (none of which exist in the UI).
  - Capacity only divides by `salesTeamSize` and checks `repCapacityPerPeriod` against `bookedMeetings`—not prospects, proposals, or closing workload.
- **Diagnostics & Action Plan (`DiagnosticsActionPlanPanel.tsx`, `diagnostics.ts`, `action-plan.ts`):**
  - **Code hygiene defect observed:** Duplicate `if (readiness && readiness.stage !== "complete")` block at lines 82–130.
  - Separates `"Observed Performance Bottleneck"` vs `"Modeled Improvement Opportunity"` vs `"Planning Constraint"` vs `"Data Readiness / Limitation"`.
  - Action Plan dynamically interpolates exact counts from `CalculatorResult`, ranks by severity then `CATEGORY_IMPACT_RANK`, and keeps JAS assistance strictly optional.
- **Reports (`src/lib/client/report-export.ts`, `PrintableReportView.tsx`):**
  - Plain-text clipboard export and `hidden print:block` PDF/print layout include all inputs, stage counts, economics/capacity status, sales-cycle limitations, scenario disclaimer, and `PLANNING_DISCLAIMER`.
  - **Minor UX gap:** Interactive scenario comparisons and sensitivity findings from Tab 3 are **not** included in exported reports (only a generic static note).
- **Quick Enquiry (`QuickEnquirySidebar.tsx`, `src/lib/requirements/diagnostic-summary.ts`):**
  - Sticky right column on `xl+`, below results on `< xl`.
  - Privacy-preserving: optional checkbox (`attachDiagnostic`, off by default, disabled until `readiness.stage === "complete"`), expandable `"Preview included summary"` showing strictly banded data (`revenueGapBand`, `meetingRequirementBand`, `dealValueBand`, `bottleneckCategories`), unchecked-by-default `contactConsent`, honeypot field, idempotency key, and `"Have a detailed requirement? Submit here."` handoff to `/requirements`.
  - **Currency Banding Bug in `diagnostic-summary.ts`:** `bandRevenueGap` and `bandDealValue` use fixed numeric thresholds (`50_000`, `250_000`, `1_000_000`; `5_000`, `25_000`, `100_000`, `500_000`) regardless of `currency`. An Indian business entering a small ₹50,000 ($600 USD) deal is banded as `INR 25k-100k` alongside a $60,000 USD enterprise deal!

---

## 2. Real-World Business Suitability Assessment (All 8 Required Business Types)

> **Notice on Synthetic Examples:** All 8 business scenarios below are **clearly labeled `[SYNTHETIC EXAMPLE]` scenarios** constructed solely to test the exact mathematical behavior (`calculateFunnelForMode`, `diagnostics.ts`, `capacity.ts`, `economics.ts`) of commit `a47b8fcb97ce2900ff5c97360f6d82dbb96bb927`. They do **not** represent real company data or validated conversion benchmarks.

### Exact Engine Math Verified Across Examples
In `src/lib/calculator/funnel.ts` (`lines 194–198`):
$$\text{wonDeals} = \lceil \text{relevantRevenue} / \text{averageDealValue} \rceil$$
$$\text{qualifiedOpportunities} = \lceil \text{wonDeals} / r_{\text{win}} \rceil, \quad \text{attendedMeetings} = \lceil \text{qualifiedOpportunities} / r_{\text{qual}} \rceil$$
$$\text{bookedMeetings} = \lceil \text{attendedMeetings} / r_{\text{att}} \rceil, \quad \text{prospects} = \lceil \text{bookedMeetings} / r_{\text{cb}} \rceil$$

---

### 1. B2B Software Development Agency
- **Suitability Rating:** **Moderate-High** (Strong for outbound new-logo planning; weak for retainer renewals & delivery capacity)
- **[SYNTHETIC EXAMPLE]:** *Quarterly planning (`USD`, `closed_won`, `gap` mode)* — Target `$240,000`, Expected `$80,000` (Gap `$160,000`), Avg Deal `$40,000` (custom MVP build), Sales Cycle `60 days`. Assumed rates: `4%` booking, `85%` attendance, `50%` qualification, `25%` win.
  - **Engine Output:** `4` won deals → `16` qualified opps (`$640,000` nominal pipeline, `4.0x` coverage) → `32` attended meetings → `38` booked meetings (`ceil(32/0.85)`) → `950` prospects contacted.
- **Input Sufficiency:** Captures project ACV, gap vs total, and outbound cadence well; misses split between new project builds vs ongoing monthly retainers and engineering bench utilization.
- **Stage Alignment:** Good match for initial discovery -> qualification -> close, though agencies rely heavily on a **Technical Scoping / Proposal Sent** stage (currently unwired `extendedActivity.proposalsSent`) where deals stall.
- **Revenue Model Suitability:** `closed_won` works for fixed-bid projects; `recognized_revenue` is confusing without milestone recognition rules; retainers require distinguishing MRR vs TCV.
- **Commercial Meaningfulness:** High for founders trying to answer *"How many outbound conversations do we need to replace ending client engagements?"*
- **Sales-Cycle Realism:** `60 days` within a `90-day` quarter passes `salesCycle.exceedsHorizon = false`, yet prospects contacted in Month 2–3 still close in Q+1—partially covered by `salesCycle.distinctions` text, not quantified.
- **Recommendation Value:** Useful for highlighting outbound meeting volume and deal-value leverage (`LOW_DEAL_VALUE` or `INSUFFICIENT_PROSPECT_VOLUME` if confirmed).
- **Missing Info:** Retainer vs project split, referral/inbound channel share, proposal-stage drop-off, delivery/engineering hours constraint.
- **Caution Areas:** Entering monthly retainer fee (`$8k/mo`) instead of contract value (`$48k` 6-month SOW) inflates required deals by 6x.

---

### 2. IT Consulting Company
- **Suitability Rating:** **Moderate** (Good directional outbound stress-test; lacks partner/RFP channels & utilization economics)
- **[SYNTHETIC EXAMPLE]:** *Quarterly planning (`USD`, `closed_won`, `gap` mode)* — Target `$450,000`, Expected `$250,000` (Gap `$200,000`), Avg Deal `$50,000`, Sales Cycle `120 days`. Assumed rates: `3%` booking, `80%` attendance, `40%` qualification, `20%` win.
  - **Engine Output:** `4` won deals → `20` qualified opps (`$1,000,000` pipeline, `5.0x` coverage) → `50` attended → `63` booked (`ceil(50/0.80)`) → `2,100` prospects. `SALES_CYCLE_TIMING_RISK` triggers (`120 > 90 days`).
- **Input Sufficiency:** Lacks partner/SI alliance pipeline source, existing client expansion, and billable-consultant capacity (`salesTeamSize` assumes dedicated salespeople, whereas IT consulting relies on Managing Directors/Principals who also deliver).
- **Stage Alignment:** Misses **RFI/RFP / Technical Architecture Workshop / Security & Procurement** stages between Qualification and Won.
- **Revenue Model Suitability:** Multi-quarter SOWs create large divergence between bookings (`closed_won`) and in-quarter `recognized_revenue`.
- **Commercial Meaningfulness:** Moderate—flags that Q1 outreach will not close Q1 revenue (`SALES_CYCLE_TIMING_RISK`), which prevents naive Q1 quota panic.
- **Sales-Cycle Realism:** Warning triggers appropriately at `> 90 days`, but calculator provides no multi-quarter pipeline phasing.
- **Recommendation Value:** `ActionPlanItem` advises separating in-period closing from future pipeline generation, though `suggestedRequirementCategory: "Business consulting"` is somewhat generic for an IT consultancy itself.
- **Missing Info:** Channel/partner-sourced share, account farming vs hunting split, proposal/SOW conversion rate, consultant utilization rate.
- **Caution Areas:** Treating `2,100` cold prospects as the sole path to `$200,000` ignores warm account expansion and vendor-panel RFPs.

---

### 3. B2B SaaS Business
- **Suitability Rating:** **High** (for outbound/AE-led SaaS) / **Low-Moderate** (for PLG or high-NRR expansion SaaS)
- **[SYNTHETIC EXAMPLE]:** *Quarterly planning (`USD`, `booked_arr`, `gap` mode)* — Target `$300,000` New Booked ARR, Expected `$60,000` (Gap `$240,000`), Avg Deal `$12,000` ACV, Sales Cycle `45 days`. Assumed rates: `5%` booking, `75%` attendance, `40%` qualification, `20%` win.
  - **Engine Output:** `20` won deals → `100` qualified opps (`$1,200,000` pipeline, `5.0x` coverage) → `250` attended → `334` booked (`ceil(250/0.75)`) → `6,680` prospects.
- **Input Sufficiency:** `booked_arr` measurement and `grossMarginRate` fit SaaS well; however, `customerValueHorizonMonths` (LTV horizon) is missing from UI, and there is no churn/NRR/expansion input.
- **Stage Alignment:** Cleanly mirrors SDR-to-AE outbound (`Contacted -> Booked -> Attended -> SQL -> Closed Won`), but does **not** fit Product-Led Growth (`Signups -> PQLs -> Self-Serve Paid / Sales-Assist`).
- **Revenue Model Suitability:** Strong for new-logo ARR; weak for net ARR (cannot model logo churn offset or existing-customer seat expansion).
- **Commercial Meaningfulness:** Very high for seed/Series A outbound teams planning SDR quotas, dial/email volume, and CAC payback limits (`breakEvenAcquisitionCost` = 1st-year gross profit per deal, explicitly avoiding LTV fabrication).
- **Sales-Cycle Realism:** `45 days` fits quarterly planning cleanly, though month-3 bookings still spill into Q+1.
- **Recommendation Value:** High—`ScenarioSimulatorPanel` and `SensitivityCurveChart` clearly show how moving qualification from `40%` to `55%` or win rate from `20%` to `25%` slashes SDR prospect load.
- **Missing Info:** Inbound MQL/demo-request split vs cold outbound, SDR vs AE role split (1 rep capacity metric conflates SDR booking with AE closing), NRR/churn, CAC payback period in months.
- **Caution Areas:** Notice `checkDealValuePressure` requires `wonDeals >= 20 && dealShareOfTarget < 0.05`; here `20` deals at `$12k / $240k = 0.05` sits right on the non-inclusive boundary (`>= 0.05`) and does not trigger, whereas `$11,999` would trigger.

---

### 4. Marketing Agency
- **Suitability Rating:** **Moderate-High** (Strong for outbound client-acquisition sprints; caution on retainer vs TCV & inbound)
- **[SYNTHETIC EXAMPLE]:** *Monthly planning (`USD`, `closed_won`, `gap` mode)* — Target `$60,000`, Expected `$24,000` (Gap `$36,000`), Avg Deal `$6,000`, Sales Cycle `30 days`. Assumed rates: `8%` booking, `80%` attendance, `50%` qualification, `25%` win.
  - **Engine Output:** `6` won deals → `24` qualified opps (`$144,000` pipeline) → `48` attended → `60` booked → `750` prospects.
- **Input Sufficiency:** Simple enough for an agency founder to populate in 2 minutes. Missing distinction between inbound leads/referrals (which convert at 30–50%) and cold outbound (2–8%).
- **Stage Alignment:** Aligns well with `Discovery Call Booked -> Attended -> Qualified Brief -> Won`. Would benefit from a `Proposal / Pitch Deck Sent` stage.
- **Revenue Model Suitability:** Vulnerable to confusion between monthly retainer (`$6,000/mo`) and total contract value (`$36,000` over 6 months).
- **Commercial Meaningfulness:** High for agencies building a repeatable outbound engine to reduce feast-or-famine revenue swings.
- **Sales-Cycle Realism:** `30-day` cycle on a `30-day` monthly horizon means `exceedsHorizon = false`, yet any prospect contacted after Day 1 closes next month—a nuance founders often miss.
- **Recommendation Value:** Good; links naturally to JAS Connect categories (`Lead generation`, `Qualified meeting generation`).
- **Missing Info:** Retainer tenure/churn, inbound vs outbound channel blend, pitch/audit preparation capacity.
- **Caution Areas:** Mixing referral conversion rates with cold outreach volume vastly underestimates required outbound prospects.

---

### 5. Industrial Manufacturer
- **Suitability Rating:** **Low-Moderate** (Coarse sanity check for direct B2B OEM outreach only; unsuitable for distributor/reorder-driven plants)
- **[SYNTHETIC EXAMPLE]:** *Annual planning (`INR`, `closed_won`, `gap` mode)* — Target `₹50,000,000`, Expected `₹20,000,000` (Gap `₹30,000,000`), Avg Deal `₹2,500,000` (OEM annual supply contract), Sales Cycle `180 days`. Assumed rates: `5%` booking, `85%` attendance, `60%` qualification, `20%` win.
  - **Engine Output:** `12` won deals → `60` qualified opps (`₹150,000,000` pipeline) → `100` attended → `118` booked (`ceil(100/0.85)`) → `2,360` prospects.
- **Input Sufficiency:** Missing repeat-customer reorder rate, distributor/dealer channel structure, BOM/MOQ constraints, and plant production capacity.
- **Stage Alignment:** Poor—industrial sales hinge on **RFQ Received -> Engineering/Sample Trial -> Quality/Factory Audit -> Vendor Registration -> Commercial Bid -> PO**, not generic "meetings".
- **Revenue Model Suitability:** Single `averageDealValue` struggles when a manufacturer has both `₹2L` spare-parts orders and `₹1Cr` capital equipment/OEM contracts.
- **Commercial Meaningfulness:** Useful only for an industrial firm launching a new direct OEM outreach team; otherwise too detached from repeat order books.
- **Sales-Cycle Realism:** `180 days` fits under `365-day` annual horizon, but `90-day` quarterly mode properly warns on timing.
- **Recommendation Value:** Generic recommendations (`"Strengthen late-stage deal loss reasons"`) miss technical spec-in, lead-time, credit-terms, and sample-approval realities.
- **Missing Info:** Existing account reorder base vs new-buyer acquisition, RFQ-to-quote and quote-to-PO rates, trade-show/distributor leads, production/credit capacity.
- **Caution Areas:** **Currency-scale bug in `diagnostic-summary.ts`:** `₹30M` gap and `₹2.5M` deal size hit USD-calibrated ceilings (`INR 1M+`, `INR 500k+`) even for modest Indian SME contracts. Also `formatInteger` uses `en-US` commas (`1,000,000`) instead of `en-IN` lakh/crore grouping (`10,00,000`), whereas `formatCurrency` uses `en-IN`—an inconsistency in `formatters.ts`.

---

### 6. AV and LED Display Solutions Provider
*(Explicitly evaluating long cycles, procurement stages, variable deal sizes, and repeat account opportunities)*
- **Suitability Rating:** **Low-Moderate** (Helpful only as a gross outbound capacity check for net-new logo hunting; misleading if treated as a full commercial forecast)
- **[SYNTHETIC EXAMPLE]:** *Annual planning (`USD`, `closed_won`, `gap` mode)* — Target `$2,000,000`, Expected `$800,000` (existing backlog/repeat rollouts; Gap `$1,200,000`), Avg Deal `$120,000`, Sales Cycle `210 days`. Assumed rates: `4%` booking, `85%` attendance, `50%` qualification, `20%` win.
  - **Engine Output:** `10` won deals → `50` qualified opps (`$6,000,000` pipeline, `5.0x` coverage) → `100` attended → `118` booked → `2,950` prospects.
- **Deep-Dive Assessment Across Required AV/LED Characteristics:**
  1. **Long Cycles (150–365+ days):** In `quarterly` mode (`90 days`), `SALES_CYCLE_TIMING_RISK` triggers correctly, warning that new outreach won't close in-quarter. In `annual` mode (`365 days`), `210 days <= 365` suppresses the warning—even though any prospect contacted after May (Day ~155) statistically closes in Year 2!
  2. **Procurement Stages:** AV/LED deals do not jump from "Qualified Opportunity" directly to "Won Deal". Real stages include **Site Survey -> System Design / BOQ -> Live Demo / PoC -> Tender / RFP Submission -> Procurement & Compliance Review -> Final Negotiation**. Missing these intermediate stages hides where engineering and pre-sales bottlenecks actually occur (e.g., high demo-to-RFP drop-off or slow municipal/enterprise tender cycles).
  3. **Variable Deal Sizes (Multi-Modal / Fat-Tailed ACV):** An AV/LED provider commonly wins a mix of `$25k` boardroom AV upgrades, `$120k` corporate lobby LED walls, and `$600k+` DOOH/stadium/control-room turnkeys. Collapsing this into a single scalar `$120,000` creates **severe aggregation distortion**: winning or losing *one* `$600k` tender swings required deal count from `10` to `5` or `15`, and the conversion rates for `$25k` room installs vs `$600k` tenders are completely different.
  4. **Repeat Account Opportunities:** Multi-site retail chains, hospitality groups, integrators, and enterprise campuses generate repeat rollouts where `prospects contacted = 0` (already an active account), `qualificationRate` is ~80%, and `opportunityWinRate` is ~40–60%. Currently, users must manually lump expected repeat rollouts into `currentExpectedRevenue` (`$800,000`), leaving zero funnel visibility or account-manager capacity modeling for repeat expansion.
- **Missing Info:** Segment/tier breakdown (SMB room vs enterprise/tender turnkey), pre-sales engineering / site-survey capacity, repeat/rollout pipeline vs net-new logo pipeline, tender win rate vs negotiated win rate, hardware gross margin vs installation labor margin.
- **Caution Areas:** Applying `2,950` cold prospects at a blended `$120k` ACV can cause a sales manager to over-hire outbound SDRs while starving pre-sales AV engineers who prepare BOQs and site surveys.

---

### 7. Recruitment Agency
- **Suitability Rating:** **Low-Moderate** (Models only client business development; blind to candidate-supply side)
- **[SYNTHETIC EXAMPLE]:** *Quarterly planning (`GBP`, `closed_won`, `gap` mode)* — Target `£180,000` placement fees, Expected `£60,000` (Gap `£120,000`), Avg Deal `£15,000` per placement, Sales Cycle `45 days`. Assumed rates: `6%` booking, `80%` attendance, `50%` qualification, `25%` win.
  - **Engine Output:** `8` placements (`wonDeals`) → `32` qualified job orders (`£480,000` nominal pipeline) → `64` attended client meetings → `80` booked meetings → `1,334` hiring-manager prospects.
- **Input Sufficiency:** Captures client-side BD only; lacks **job-order fill rate** (`placements / job orders`), **candidate submittals per role**, **candidate interview-to-offer**, and **offer-acceptance / drop-out rate**.
- **Stage Alignment:** Confusing terminology—"Qualified Opportunities" maps awkwardly to "Signed Job Orders / Exclusives", and "Won Deals" blurs winning a *client mandate* with *filling a placement*.
- **Revenue Model Suitability:** Contingent recruitment has high *signed-order-to-fee* attrition (20–35% fill rate) that is supply-driven, not demand-driven. Retained search (milestone fees) behaves differently from contingent placement fees or temp/contract margin.
- **Commercial Meaningfulness:** Helpful solely for estimating how many new client hiring managers a BD consultant must reach to win `N` job mandates—*assuming* candidate delivery is unconstrained.
- **Sales-Cycle Realism:** `45 days` reflects time-to-fill reasonably, though candidate notice periods (`30–90 days`) delay fee invoicing/recognition.
- **Recommendation Value:** Advises improving win rate or deal size, missing the #1 recruitment lever: **candidate-side fill rate on open reqs**.
- **Missing Info:** Two-sided funnel (Client BD + Candidate Delivery), contingent vs retained vs contract staffing mix, recruiter delivery bandwidth.
- **Caution Areas:** A recruitment founder using `Won Deals = 8` as "8 client meetings won" rather than "8 filled placements" will miscalculate revenue by 3–4x if fill rate is 30%.

---

### 8. Enterprise Professional-Services Company
- **Suitability Rating:** **Low** (for full enterprise revenue planning) / **Moderate** (for a dedicated net-new logo outbound pod only)
- **[SYNTHETIC EXAMPLE]:** *Annual planning (`USD`, `closed_won`, `gap` mode)* — Target `$5,000,000`, Expected `$2,500,000` (Gap `$2,500,000`), Avg Deal `$500,000`, Sales Cycle `270 days`. Assumed rates: `2%` booking, `85%` attendance, `50%` qualification, `20%` win.
  - **Engine Output:** `5` won deals → `25` qualified opps (`$12,500,000` pipeline) → `50` attended → `59` booked → `2,950` prospects.
- **Input Sufficiency:** Severely under-parameterized for enterprise: no multi-year backlog/carryover recognition, no account-based multi-threading (contacting 5–10 stakeholders per target account breaks 1:1 `prospects` math), no existing-account expansion/MSA renewals.
- **Stage Alignment:** Enterprise deals move through **Executive Sponsor Alignment -> RFP/Business Case -> Legal/InfoSec/Procurement -> Steering Committee Sign-off**, not linear single-meeting conversion.
- **Revenue Model Suitability:** **Discrete `ceilActivity` cliff problem:** At `$500k` ACV, a `$1` gap increase from `$2,500,000` to `$2,500,001` jumps `wonDeals` from `5` to `6` (`+20%`), jumping required prospects from `2,950` to `3,540` (`+590` prospects!).
- **Commercial Meaningfulness:** Low for overall firm forecasting (where 70%+ of revenue comes from multi-year extensions and partner referrals); moderate only if isolating an experimental net-new ABM campaign.
- **Sales-Cycle Realism:** `270 days` inside `365-day` annual mode hides that >70% of Year-1 outreach closes in Year 2.
- **Recommendation Value:** Low—recommends generic outreach expansion or win-rate audit without account-penetration, partner co-sell, or bid-qualification intelligence.
- **Missing Info:** Account-level vs contact-level outreach (`ABM`), renewal/expansion vs net-new logo split, RFP/bid qualification stage, weighted carryover pipeline by stage.
- **Caution Areas:** Treating `2,950` cold contacts as independent prospects when targeting a universe of 150 Fortune-500 accounts will burn the addressable market.

---

### Summary Suitability Matrix (8 Business Types)

| # | Business Type | Overall Suitability | Best Use Case in JAS Funnel | Primary Structural Gap |
| :--- | :--- | :--- | :--- | :--- |
| 1 | B2B software dev agency | **Moderate-High** | Net-new outbound project pipeline | Retainer vs TCV ambiguity; missing proposal/scoping stage |
| 2 | IT consulting company | **Moderate** | Long-cycle timing & outbound stress-test | Partner/RFP channels; MD seller-doer capacity |
| 3 | B2B SaaS business | **High** (Outbound) / **Low-Mod** (PLG) | Outbound SDR/AE ARR & unit CAC planning | No PLG/trial stage; no NRR/churn/LTV payback |
| 4 | Marketing agency | **Moderate-High** | Monthly/quarterly outbound client acquisition | Retainer MRR vs TCV; inbound/referral blend |
| 5 | Industrial manufacturer | **Low-Moderate** | New OEM direct-outreach sanity check | RFQ/sample/audit stages; distributors; INR band scale |
| 6 | AV & LED display provider | **Low-Moderate** | Coarse new-logo outbound activity floor | Procurement/BOQ stages; variable deal sizes; repeat rollouts |
| 7 | Recruitment agency | **Low-Moderate** | Client-side BD mandate hunting only | Missing candidate supply funnel & job-order fill rate |
| 8 | Enterprise prof. services | **Low** (Firm-wide) / **Mod** (ABM pod) | Isolated new-logo ABM campaign sizing | `ceilActivity` cliff; multi-threading; renewals/MSA carryover |

---

## 3. Uncertainty, Predictive Limitations & Accuracy Measurement (Sections 25 & 27)

### 3.1 Explicit Predictive Accuracy Declaration
> **CRITICAL FINDING: Predictive Accuracy is NOT ESTABLISHED.**  
> JAS Funnel (`v1.0.0`) performs deterministic arithmetic on user-supplied point estimates. There is no historical outcome store, no backtesting harness, no empirically calibrated conversion priors, and no out-of-sample error measurement in the codebase. Outputs must be communicated strictly as **arithmetic planning implications of user assumptions**, never as revenue predictions.

### 3.2 Modeling Paradigm Comparison

| Dimension | 1. Deterministic Expected-Value (Current) | 2. Simple Low / Base / High Scenario Ranges | 3. Monte Carlo Simulation |
| :--- | :--- | :--- | :--- |
| **How it works** | Single point reverse math using sequential `ceilActivity` (`funnel.ts`) and `Math.floor` forward math (`scenarios.ts`). | User supplies 3 plausible vectors (Conservative / Base / Optimistic) or $\pm \Delta$ bands on win rate, ACV, and booking rate. | Draws $N \ge 5,000$ correlated random paths from stage/ACV/cycle distributions to yield a distribution of outcomes ($P_{10}, P_{50}, P_{90}$). |
| **Required Data** | 4 point conversion rates, scalar `averageDealValue`, `targetRevenue`, `currentExpectedRevenue`. | Same inputs + user-supplied or self-derived plausible low/high bounds (e.g. best/worst recent quarters). | Empirical stage sample sizes $(n_k, x_k)$, deal-size variance/skewness, sales-cycle distribution, and stage-to-stage correlation matrix. |
| **Candidate Distributions** | Degenerate point mass (zero variance). | Discrete 3-point envelope (no probability density implied). | Stage rates: $\text{Beta}(\alpha_k, \beta_k)$ or Binomial; Deal size: Log-normal / Gamma / Empirical bootstrap (critical for AV/LED & agencies); Cycle time: Gamma / Weibull; Arrival: Negative Binomial. |
| **Correlation / Dependence** | Ignored (`SensitivityCurveChart` varies 1 variable ceteris paribus). | Manually controllable if presets couple trade-offs (e.g., `+25% ACV` paired with `-5 pts winRate` / `+30d cycle`). | **Hardest requirement:** Expanding outreach volume lowers `contactToBookingRate` & `qualificationRate`; larger deals lengthen `salesCycleDays`; macro downturns correlate all 4 rates downward simultaneously. Independent draws **understate tail risk**. |
| **Calibration Requirements** | None possible (point identity only). | Qualitative check: do past 4 quarters fall inside `[Low, High]`? | Out-of-sample **empirical coverage** ($80\%$ interval must capture $\sim 80\%$ of actual realizations) + PIT/Brier checks. |
| **False Precision Risk** | **High** when displaying exact unrounded/ceiled integers like `1,334 prospects` or `$144,000 pipeline` from guessed inputs. | **Low** — visibly frames outputs as a range (`1,100–1,950 prospects`) without faking statistical confidence. | **Very High if uncalibrated ("Garbage-In, Monte-Carlo-Out"):** Showing `"P80 revenue: $142,380"` when underlying rates are pure guesses deceives users into treating noise as actuarial precision. |
| **Verdict for JAS Funnel** | Keep as transparent deterministic core, but fix `ceilActivity` compounding & add warning badges. | **Recommended P1 upgrade:** High interpretability, zero false statistical precision, directly usable without historical CRM logs. | **Defer to P3 (only post-empirical calibration):** Do NOT ship uncalibrated Monte Carlo to first-time founders. |

### 3.3 Specific Mathematical Artifacts in Current Deterministic Engine
1. **Compounding Sequential Ceilings (`funnel.ts` lines 194–198):** Rounding up at *all 5 stages* (`wonDeals -> qualifiedOpportunities -> attendedMeetings -> bookedMeetings -> prospects`) systematically overstates required top-of-funnel prospects for small deal counts. Example: Revenue gap `$101,000`, Deal `$100,000`, Win `50%`, Qual `50%`, Att `80%`, Booking `10%`:
   - Continuous exact: $1.01 / (0.5 \times 0.5 \times 0.8 \times 0.1) = 50.5 \rightarrow 51$ prospects.
   - Current sequential ceiling: `deals=2 -> opps=4 -> att=8 -> booked=10 -> prospects=100` (**96% higher** than continuous!).
2. **Asymmetry Between Reverse Engine (`ceilActivity`) and Forward Scenario Engine (`Math.floor`):** In `scenarios.ts` lines 113–119, `computeForwardModeledOutcomes` uses `Math.floor` at every stage, creating an artificial gap between forward and backward answers for small volumes.

---

## 4. User Experience (Section 31) & Commercial Value (Section 32)

### 4.1 First-Time Founder Usability & Jargon Audit
- **What works well:** Clean typography, logical left-to-right flow (Configuration -> Targets -> Assumptions -> Optional Sections), persistent `Try an example` button, and plain-language overview sentence (`buildOverviewInsightText`).
- **Jargon & Cognitive Friction Points:**
  1. **Mandatory Auth/Onboarding Gate (`src/app/funnel/page.tsx`):** A first-time founder clicking from `/` or an ad cannot *try* the calculator before creating a WorkOS account and completing `/onboarding`. This contradicts the landing promise (`Free to use` / `Browser-side calculations`) and causes pre-value abandonment.
  2. **Revenue Measurement Jargon (`CalculatorInputPanel.tsx` lines 51–56):** `"Closed-won contract value"`, `"New booked ARR"`, `"Recognized revenue"`, and `"Gross pipeline created — planning only"` lack `FieldHelp` tooltips explaining which a service/manufacturing founder should pick—and `gross_pipeline` is mathematically mis-modeled in `funnel.ts`.
  3. **Card Labels (`KpiSummaryCards.tsx`):** `"Required nominal pipeline"` is technical finance/RevOps phrasing; first-time founders understand `"Total open deal value needed"` far faster.
  4. **Hidden Conversion Examples:** Only `contactToBookingRate` shows a concrete ratio example inline; the other 3 require clicking `(i)`.

### 4.2 Neutral Initial State & Guidance Without Invented Benchmarks
- **Strength:** Zero pre-filled fake averages; `EMPTY_CALCULATOR_INPUT` renders a clean neutral state (`"Neutral starting view — results will update automatically as you enter your business information"`).
- **Gap — "I don't know my conversion rates":** A founder without a CRM hits a blank wall at the 4 rate sliders. Without inventing industry benchmarks, JAS Funnel can still help immediately by offering:
  - **Raw-Count Rate Helper:** *"Don't know your %? Enter rough counts from last month/quarter (e.g., `120` outreach -> `6` booked -> `5` showed up -> `2` real deals -> `1` won) and we'll compute your own starting rates."* (Note: `historical.ts` already computes these ratios, yet they aren't wired as an input helper!).
  - **Self-Estimated Range Mode:** Let users enter `"Low / High"` plausible guesses if unsure, rather than forcing one brittle number.

### 4.3 Quick Enquiry Integration & Privacy UX
- **Strengths:** Sticky right-hand `QuickEnquirySidebar.tsx` on `xl+` keeps commercial conversion visible without interrupting analysis; auto-suggests `RequirementCategory` from active diagnostics until manually changed; `attachDiagnostic` defaults to `false` and exposes an exact `"Preview included summary"` disclosure; `contactConsent` is unchecked by default.
- **Friction Points:**
  - Copy says `"Your profile contact details are prefilled — no lengthy brief required"` even if `phone` or `companyName` is empty, and shows `"Complete your calculator assumptions to enable attaching a limited summary"` inside the form before the user has even interacted with the left panel.
  - On `< xl` (`lg` 2-col or mobile), Quick Enquiry sits *below* the entire 5-tab workspace, competing with the full-width blue `"FROM INSIGHT TO ACTION"` CTA card immediately beneath it (`CalculatorWorkspace.tsx` lines 780–839)—creating two adjacent conversion blocks asking for the same thing.

### 4.4 Mobile, 3-Column Usability & UI Quality Audit
- **3-Column Density (`xl: 340px | 1fr | 296px`):** At `1280px` (`xl`), the central workspace gets `~560–590px`. With 5 tabs (`Overview`, `Funnel`, `Scenarios`, `Economics`, `Action Plan`), the tab bar wraps cleanly (`flex-wrap`), and KPI cards stack 2x2 until `2xl:grid-cols-4` (`1536px+`).
- **Mobile (`390px`):** `ComparisonBarChart` sets `YAxis width={145}` on `hbar`, leaving only `~170px` for horizontal bars on narrow screens. `ScenarioSimulatorPanel` uses `grid-cols-2 sm:grid-cols-5` for the summary strip (5th card wraps onto an orphan row on `sm:grid-cols-2`, though `sm:grid-cols-5` fixes it on `>=640px`).
- **Broken / Unwired UX Surfaces (Verified in Code):**
  - `EconomicsCapacityPanel.tsx` promises `"Acquisition Spend unlocks..."` but `estimatedRequiredAcquisitionSpend` remains `"Additional input required"`.
  - `DiagnosticsActionPlanPanel.tsx` always shows `INSUFFICIENT_DATA` because `targetAssumptions` cannot be entered in UI.
  - Duplicate `if (readiness && readiness.stage !== "complete")` blocks in `DiagnosticsActionPlanPanel.tsx` and `ScenarioSimulatorPanel.tsx`.

### 4.5 Concrete Commercial Value vs. Spreadsheets
- **Where JAS Funnel Wins Today:**
  1. **Zero-formula-error reverse funnel:** Founders routinely build broken Excel sheets (dividing instead of multiplying, or forgetting attendance rate).
  2. **Explicit Gap vs. Total mode toggle:** Instantly separates remaining-gap urgency from full-target workload.
  3. **Non-cohort >100% guardrail (`historical.ts`):** Spreadsheets silently output `140% win rate` when carryover deals close; JAS flags `INCOMPATIBLE`.
  4. **Executive-ready Copy/PDF output + non-destructive Scenario/Sensitivity tab:** Faster than building Excel `Data Tables` + charts.
  5. **Privacy-safe commercial handoff:** Banded diagnostic attachment bridges planning directly to actionable vendor/consulting help on JAS Connect.
- **Where Spreadsheets Still Win Today:**
  1. Multi-segment / multi-ACV deal tiers (SMB + Enterprise + Expansion).
  2. Multi-period pipeline aging & carryover waterfalls (Q1 outreach closing in Q2/Q3).
  3. Channel-attributed conversion rates (Inbound vs Outbound vs Referral vs Partner).
  4. Role-split team capacity (SDR prospecting bandwidth vs AE closing bandwidth vs Pre-sales engineering).

---

## 5. Real-World Empirical Accuracy Validation Plan (Section 35)

Because **Predictive Accuracy is NOT ESTABLISHED**, JAS Connect should execute a structured empirical validation study before making any accuracy claims or launching calibrated statistical intervals.

### 5.1 Outcomes & Timestamps to Collect
For each participating cohort record $(i)$ created at planning snapshot timestamp $t_0$:
- **Baseline Snapshot ($t_0$):** `planningPeriod`, `horizonDays`, `mode`, `revenueMeasurement`, `targetRevenue`, `currentExpectedRevenue`, `averageDealValue`, the 4 assumed rates, `salesCycleDays`, `salesTeamSize`, `businessContext` (industry, ACV tier, channel mix), and the engine's predicted counts $(\hat{P}_i, \hat{B}_i, \hat{A}_i, \hat{Q}_i, \hat{W}_i, \hat{R}_i)$.
- **Stage Execution Timestamps & Counts (Observed at $t_1 = t_0 + \text{horizonDays}$ and $t_2 = t_0 + \max(\text{horizonDays}, \text{salesCycleDays})$):**
  - `outreachStartAt`, `outreachEndAt`, `actualProspects` ($P_i$)
  - `bookedMeetingsCount` ($B_i$) with booking timestamps
  - `attendedMeetingsCount` ($A_i$) with attendance timestamps
  - `qualifiedOpportunitiesCount` ($Q_i$) + `proposalsSentCount` + timestamps
  - `wonDealsCount` ($W_i$), `lostDealsCount`, `openCarryoverOppsCount`, individual deal close timestamps, and `actualClosedRevenue` ($R_i$) + individual deal sizes $\{d_{i,1}, \dots, d_{i,W_i}\}$.

### 5.2 Comparable Reporting Periods & Cohort Definitions
- **Dual-Window Evaluation Protocol (Solves Carryover Distortion):**
  1. **Period-Realization Check (Calendar Window $[t_0, t_0 + H]$):** Measures whether total in-period revenue $R_i^{\text{period}}$ matched `currentExpectedRevenue + new-period wins`. Valid *only* when carryover pipeline at $t_0$ is tracked separately; otherwise `salesCycleDays > H` guarantees downward bias.
  2. **True Cohort-Closing Check (Cohort Window $[t_0, t_0 + H + \text{salesCycleDays}]$):** Tags the specific prospects contacted during $[t_0, t_0 + H]$ and tracks *that exact cohort* through $t_0 + H + \text{salesCycleDays}$ (or $90\text{th}$-percentile cycle time). This directly measures the accuracy of the 4 multiplicative conversion rates without carryover contamination (preventing the `>100%` non-cohort error flagged in `historical.ts`).

### 5.3 Error Metrics & Why MAPE Fails Near Zero
Evaluate both **forward prediction error** (given actual outreach $P_i$, predicted deals $\hat{W}_i$ vs actual $W_i$) and **reverse planning error** (required outreach $\hat{P}_i$ vs actual outreach needed per won deal):
1. **MAE (Mean Absolute Error):** $\frac{1}{n}\sum_{i=1}^n |\hat{y}_i - y_i|$ — directly interpretable in deals, meetings, or currency units.
2. **RMSE (Root Mean Squared Error):** $\sqrt{\frac{1}{n}\sum_{i=1}^n (\hat{y}_i - y_i)^2}$ — penalizes large tail misses (essential for high-ACV / AV-LED / enterprise deals).
3. **Forecast Bias (Mean Signed Error & Normalized Bias):** $\text{Bias} = \frac{1}{n}\sum_{i=1}^n (\hat{y}_i - y_i)$ and $\text{NBias} = \frac{\sum (\hat{y}_i - y_i)}{\sum y_i}$ — detects systematic optimism (e.g., users overestimating win rate) vs systematic conservatism.
4. **WAPE (Weighted Absolute Percentage Error) & sMAPE:** $\text{WAPE} = \frac{\sum |\hat{y}_i - y_i|}{\sum |y_i|}$ and $\text{sMAPE} = \frac{1}{n}\sum \frac{|\hat{y}_i - y_i|}{(|y_i| + |\hat{y}_i|)/2}$.
5. **Why Standard MAPE Fails Near Zero:** $\text{MAPE} = \frac{1}{n}\sum \frac{|\hat{y}_i - y_i|}{|y_i|}$ is **undefined ($\infty$) whenever actual won deals $y_i = 0$** (extremely common in monthly/quarterly small-sample SMB or long-cycle enterprise cohorts!) and is **severely asymmetric** near 0 (predicting $\hat{y}=3$ when $y=1$ yields $200\%$ error, whereas predicting $\hat{y}=1$ when $y=3$ yields $66.7\%$). Therefore **MAPE must NOT be used** on deal counts or monthly/quarterly revenue outcomes; use **WAPE + MAE + Signed Bias** instead.

### 5.4 Separating Formula Error vs. Assumption Error vs. Market Shift
To avoid misattributing bad user guesses to bad calculator math, decompose total error $(\hat{W}_i - W_i)$ via counterfactual replay:
1. **User Assumption Error:** Compare user's $t_0$ guessed rates $\hat{r}_0$ against the cohort's realized rates $r_{\text{actual}}$, holding actual outreach $P_i$ fixed:
   $$\Delta_{\text{assumption}} = f(P_i, \hat{r}_0, \widehat{\text{ACV}}_0) - f(P_i, r_{\text{actual}}, \text{ACV}_{\text{actual}})$$
2. **Formula / Structural Error:** Re-run the engine using **perfect hindsight** realized rates $r_{\text{actual}}$ and realized mean $\text{ACV}_{\text{actual}}$ on $P_i$:
   $$\Delta_{\text{formula}} = f_{\text{engine}}(P_i, r_{\text{actual}}, \text{ACV}_{\text{actual}}) - R_{\text{actual}}$$
   Non-zero $\Delta_{\text{formula}}$ isolates pure structural artifacts: `ceilActivity` / `Math.floor` rounding drift, covariance between deal size and win rate ($\text{Cov}(\text{ACV}, \text{WinRate}) \ne 0$), and stage-to-stage non-independence.
3. **Market / Execution Shift:** Compare longitudinal cohorts $(t_0 \to t_1)$ vs $(t_1 \to t_2)$ under stable ICP/team via period fixed effects and control-chart drift on $r_{\text{actual}}$ (tracking macro downturns, rep turnover, or pricing shifts).

### 5.5 Minimum Sample Sizes
- **Stage-Rate Precision (Within-Cohort):** By binomial margin-of-error $n \ge \frac{z^2 p(1-p)}{e^2}$, estimating a $20\%$ win rate within $\pm 5\%$ ($95\%$ CI) requires **$n \approx 246$ qualified opportunities** (and $\pm 3\%$ requires $683$ opps). Small startups with $<15$ opps/quarter have massive sampling noise ($\pm 20\%$ CI), making point forecasts inherently volatile.
- **Cross-Company Bias & Model Calibration:** At least **$N \ge 30\text{--}50$ completed, cohort-confirmed period pairs per business archetype** (e.g., B2B SaaS outbound, Agencies, Long-cycle Projects/AV-LED) to establish statistically meaningful MAE, WAPE, and directional bias—and **$N \ge 150+$ across cohorts** before calibrating any empirical uncertainty bands.

### 5.6 Privacy & Consent Requirements
- Preserve JAS Funnel's core privacy contract (`AGENTS.md` Section 3): **never** auto-log financial inputs, conversion rates, or funnel counts from anonymous calculator sessions.
- Empirical validation must operate via an **explicit, unbundled opt-in validation study** (separate consent checkbox + `noticeVersion` + clear withdrawal/deletion path under `src/lib/consent/*`), using either:
  1. **User-triggered reconciliation mode** inside the browser (user imports/enters actuals at period-end locally and *optionally* submits anonymized relative error bands + cohort metadata), OR
  2. **Pseudonymous cohort study** with signed-in opt-in participants submitting hashed workspace IDs, banded revenue tiers, and cohort-normalized stage counts under explicit retention limits.

---

## 6. Prioritized Improvement Roadmap (P0 / P1 / P2 / P3)

### P0 — Fix Broken UI Promises, Wiring Gaps & Semantic Bugs (Immediate)

1. **P0.1: Wire Missing UI Inputs for Diagnostics & Economics (or Remove Broken Unlock Promises)**
   - **Current Problem:** `CalculatorInputPanel.tsx` omits UI inputs for `businessContext.targetAssumptions`, `expectedCac` / `costPerBookedMeeting` / `costPerQualifiedOpportunity`, `historicalCohortConfirmed`, and `extendedActivity`. Consequently, `EconomicsCapacityPanel.tsx` leaves `"Est. required acquisition spend"` stuck on `"Additional input required"` even after `acquisitionSpend` is entered, and `DiagnosticsActionPlanPanel.tsx` can never trigger conversion-gap diagnostics.
   - **Proposed Methodology:** Either (a) add clean optional inputs inside `CalculatorInputPanel.tsx` (at minimum `targetAssumptions` toggle/inputs and `costPerBookedMeeting` / `expectedCac` in Acquisition Economics, plus `proposalsSent` in Current Funnel Performance), OR (b) derive `estimatedRequiredAcquisitionSpend` directly from current implied CAC when `acquisitionSpend > 0` and `currentActivity.wonDeals > 0` (`spend / currentDeals * requiredDeals`) with explicit `"Derived from current spend"` badge, and update unlock copy to match actual wired fields.
   - **Required Inputs:** Optional unit cost (`expectedCac` or `costPerBookedMeeting`) and optional target conversion rates.
   - **Benefit:** Eliminates dead-end UI states and activates all 4 conversion-gap diagnostics already built in `diagnostics.ts`.
   - **Limitations / Risks:** Slight increase in optional form fields; keep inside collapsed `<details>` accordions so initial simplicity is preserved.
   - **Complexity:** **Low** (1–2 days; backend/types/tests already exist).
   - **Acceptance Criteria:** Entering `acquisitionSpend` + `expectedCac` (or `currentActivity.wonDeals`) populates `Est. required acquisition spend`; entering `targetAssumptions > assumptions` triggers the corresponding `*_CONVERSION_GAP` diagnostic in `DiagnosticsActionPlanPanel`.

2. **P0.2: Fix `gross_pipeline` Semantic Mismatch & Currency-Aware Diagnostic Banding**
   - **Current Problem:** Selecting `revenueMeasurement: "gross_pipeline"` in `CalculatorInputPanel.tsx` still divides by `opportunityWinRate` in `funnel.ts` (`lines 194–198`), multiplying required pipeline by $1/\text{winRate}$. Separately, `diagnostic-summary.ts` (`lines 31–50`) bands `INR` amounts using `USD` thresholds (`<50k`, `<500k`), and `formatters.ts` (`line 45`) formats integers with `en-US` commas even when currency is `INR`.
   - **Proposed Methodology:** When `revenueMeasurement === "gross_pipeline"`, compute `qualifiedOpportunities = ceil(relevantRevenue / averageDealValue)` directly (bypassing `opportunityWinRate` division and setting `wonDeals` to informational expected wins `floor(qualifiedOpportunities * rWin)` or `"N/A (Pipeline target)"`). Add currency-aware band thresholds in `diagnostic-summary.ts` (e.g., scaled FX tiers for `INR` vs `USD/GBP/EUR`).
   - **Required Inputs:** Existing `revenueMeasurement` and `currency`.
   - **Benefit:** Prevents 3–5x pipeline over-sizing when users plan gross pipeline targets and makes banded diagnostic summaries meaningful for Indian/INR businesses.
   - **Limitations / Risks:** Band thresholds in `diagnostic-summary.ts` must remain static/deterministic (no live FX API calls per `AGENTS.md`).
   - **Complexity:** **Low** (1 day).
   - **Acceptance Criteria:** In `gross_pipeline` mode with `$100k` gap and `$10k` deal value, `qualifiedOpportunities === 10` (not `50`); `INR` bands use INR-appropriate thresholds (`<40L`, `40L–2Cr`, etc.).

3. **P0.3: Remove Duplicate Code Blocks & Clarify `INCREASED_OUTREACH` Scenario Labeling**
   - **Current Problem:** `DiagnosticsActionPlanPanel.tsx` (`lines 82–130`) and `ScenarioSimulatorPanel.tsx` (`lines 210–258`) contain duplicate `readiness.stage !== "complete"` blocks; `VisualizationWorkspace.tsx` (`lines 142–190`) also duplicates its readiness block. `INCREASED_OUTREACH` in `ScenarioSimulatorPanel.tsx` actually edits `contactToBookingRate` rather than outreach volume, while `scenarios.ts` `prospectsCapacity` / `meetingCapacity` forward modeling is inaccessible in Custom scenarios.
   - **Proposed Methodology:** Deduplicate the readiness blocks; rename preset label/type alignment cleanly and expose `prospectsCapacity` / `meetingCapacity` in Custom Scenario mode so users can test *"What if we contact 1,000 prospects?"* forward outcomes (`computeForwardModeledOutcomes`).
   - **Required Inputs:** Optional `prospectsCapacity` / `meetingCapacity` in `ScenarioSimulatorPanel`.
   - **Benefit:** Eliminates dead code and unlocks forward-modeled outreach capacity simulation already built in `scenarios.ts`.
   - **Limitations / Risks:** Forward-modeled mode returns expected deals/revenue (`Math.floor`), which must be clearly badged as `"Forward volume estimate"` distinct from reverse-funnel requirements.
   - **Complexity:** **Low** (1–2 days).
   - **Acceptance Criteria:** Zero duplicate readiness blocks; Custom scenario supports outreach/meeting volume overrides and displays `forwardModeledOutcomes` table row.

4. **P0.4: Allow Frictionless Public Preview/Calculation Before Sign-In (Product Strategy Recommendation — Pending Owner Approval)**
   - **Current Problem:** `src/app/funnel/page.tsx` forces `/auth/sign-in` and `/onboarding` before a visitor can view or test the calculator, contradicting `"Free to use"` / `"Browser-side calculations"` positioning and hurting top-of-funnel engagement.
   - **Proposed Methodology:** *(PROPOSED — PENDING OWNER APPROVAL)* Allow guest browser-side calculation on `/funnel` (preserving `QuickEnquirySidebar` and `/requirements` lead capture for unauthenticated visitors, while reserving saved history/account activity logging for signed-in users).
   - **Required Inputs:** None.
   - **Benefit:** Dramatically increases calculator completion rate, report sharing, and Quick Enquiry / Requirement volume.
   - **Limitations / Risks:** Requires owner sign-off because `/funnel` auth gating was intentionally added in prior work.
   - **Complexity:** **Low-Medium** (1–2 days).
   - **Acceptance Criteria:** Unauthenticated visitor can load `/funnel`, click `Try an example`, export PDF/text, and submit `QuickEnquirySidebar` without forced onboarding redirect.

---

### P1 — Usability, Range Uncertainty & Core Funnel Realism (Near-Term)

5. **P1.1: Self-Derived Rate Helper ("Compute from Rough Counts") + Remove Sequential `ceilActivity` Compounding Distortion**
   - **Current Problem:** First-time founders without CRM % dashboards struggle to enter 4 conversion rates; meanwhile, sequential `ceilActivity` at all 5 stages (`funnel.ts` lines 194–198) inflates required prospects by up to ~50–96% on small deal counts.
   - **Proposed Methodology:**
     1. Add an optional `"Calculate rates from counts"` popover/helper next to Conversion Assumptions (takes user's rough past counts: e.g., `100 prospects -> 8 booked -> 6 attended -> 3 opps -> 1 won` and fills the 4 percentages without inventing benchmarks).
     2. Compute continuous reverse funnel first (`dealsExact = R / ACV`, `oppsExact = dealsExact / rWin`, ..., `prospectsExact = bookedExact / rCb`) and apply `ceilActivity` per stage independently on the exact floats (or disclose exact vs rounded-up whole-unit buffer) so rounding errors don't compound multiplicatively across 5 stages.
   - **Required Inputs:** Optional historical raw counts in helper.
   - **Benefit:** Solves the blank-rate problem for first-time founders without inventing industry benchmarks, and removes artificial small-deal inflation.
   - **Limitations / Risks:** Changing `ceilActivity` alters existing unit test assertions in `calculator-core.test.ts` and `calculator-engine.test.ts`; requires coordinated engine/test update.
   - **Complexity:** **Medium** (2–4 days).
   - **Acceptance Criteria:** Continuous-then-ceil calculation ensures `101k / 100k` at `50%/50%/80%/10%` yields `~51` prospects (plus explicit integer deal note) instead of `100`; rate helper populates all 4 sliders accurately.

6. **P1.2: Low / Base / High Uncertainty Range Mode (No False Precision)**
   - **Current Problem:** Single deterministic outputs create false precision; users cannot see downside risk if win rate drops 5 points or deal size varies.
   - **Proposed Methodology:** Add an optional `"Range view (Low / Base / High)"` toggle in Overview & Scenarios where users provide Conservative and Optimistic bounds on `averageDealValue` and the 4 conversion rates (or pick coupled `±` sensitivity presets such as `"Conservative: -20% conversion / +25% cycle"`). Display a `[Optimistic — Base — Conservative]` range bar for required meetings, prospects, and nominal pipeline.
   - **Required Inputs:** User-supplied Low / High assumption bounds (never fabricated).
   - **Benefit:** Communicates uncertainty honestly without uncalibrated Monte Carlo false precision.
   - **Limitations / Risks:** Users may leave bounds symmetric; include explicit guidance that asymmetric downside risk is common in sales.
   - **Complexity:** **Medium** (3–5 days).
   - **Acceptance Criteria:** Overview and Printable/Copy exports display `Conservative / Base / Optimistic` interval alongside base plan when Range Mode is enabled.

7. **P1.3: Proposal Stage & Deal-Size / Revenue-Mix Split (New Logo vs. Repeat/Expansion)**
   - **Current Problem:** AV/LED providers, B2B agencies, IT consultancies, and Enterprise services lose deals at Proposal/Tender/BOQ stage and mix fat-tailed project sizes or repeat-account rollouts with cold outbound.
   - **Proposed Methodology:**
     - Add an optional 6th intermediate stage (`Proposals / Quotes Sent`) between `Qualified Opportunities` and `Won Deals` (`qualToProposalRate` & `proposalWinRate`, collapsing cleanly when `100%` or disabled).
     - Add an optional `"Pipeline Mix"` section splitting Target Revenue into **(a) Repeat / Existing Account Expansion** (requires 0 cold prospects, higher win rate) and **(b) New-Logo Acquisition** (further split optionally into **Inbound/Referral** vs **Cold Outbound**), plus optional **2-tier ACV mix** (Standard vs Turnkey/Enterprise deals).
   - **Required Inputs:** Optional `proposalsSent` / `proposalWinRate`, optional `% revenue from repeat/inbound` or `2-tier ACV`.
   - **Benefit:** Immediately lifts suitability for **AV/LED display, IT consulting, Industrial, Marketing Agency, and Enterprise Services** from Low/Low-Moderate to High.
   - **Limitations / Risks:** Must remain strictly optional/progressive-disclosure so a 2-minute founder isn't overwhelmed.
   - **Complexity:** **Medium** (4–6 days).
   - **Acceptance Criteria:** An AV/LED provider can model 40% repeat rollouts + 60% new-logo deals across `$30k` standard rooms and `$300k` turnkey LED walls with an explicit Proposal/BOQ stage.

8. **P1.4: Mobile / Compact Chart & Dual-CTA Polish**
   - **Current Problem:** `ComparisonBarChart` `YAxis width={145}` squeezes bars on 390px mobile screens; `< xl` layouts stack `QuickEnquirySidebar` directly above the `"FROM INSIGHT TO ACTION"` banner (redundant adjacent CTAs); `Display` of `analysis.historical` metrics is completely missing from the UI.
   - **Proposed Methodology:** Responsive `YAxis width` (`105` on `<640px` with concise stage labels), surface `analysis.historical` table inside the Funnel/Overview tab when `currentActivity` is entered (displaying the `>100%` non-cohort warnings prominently!), and consolidate/differentiate the `< xl` CTA cards.
   - **Complexity:** **Low-Medium** (2–3 days).
   - **Acceptance Criteria:** All 5 charts render cleanly at `390px` viewport without cramped bars; entering `currentActivity` surfaces computed historical stage conversion rates and non-cohort warnings in UI.

---

### P2 — Multi-Period Phasing, Role-Split Capacity & Sector Templates (Medium-Term)

9. **P2.1: Time-Phased Pipeline Carryover & Sales-Cycle Lag Model**
   - **Current Problem:** `salesCycle.ts` only emits a text warning when `salesCycleDays > planningHorizonDays`; it cannot compute how much Q1 outreach closes in Q1 vs Q2 vs Q3, nor account for existing weighted open pipeline aging.
   - **Proposed Methodology:** Implement a discrete multi-period lag model: given `salesCycleDays` $L$ (and optional spread around $L$), compute the fraction $\alpha(L, H)$ of newly sourced period-$t$ pipeline expected to close within period $t$ vs $t+1, t+2$:
     - Uniform pipeline origination across $[0, H]$ with deterministic cycle $L$: in-period close fraction $= \max(0, 1 - L / H)$ when $L < H$, and $0$ when $L \ge H$ (with explicit pipeline-generation target for future quarters).
     - Optional input for **Existing Open Pipeline** by stage (weighted by stage win probability) to separate in-period closing coverage from next-period sourcing quota.
   - **Required Inputs:** `salesCycleDays`, optional existing qualified pipeline value.
   - **Benefit:** Transforms JAS Funnel from a timeless static ratio into a realistic quarterly/annual revenue-operations planner for long-cycle IT, AV/LED, Industrial, and Enterprise teams.
   - **Limitations / Risks:** Uniform arrival assumption breaks under end-of-quarter hockey-stick pushing; must state simplifying assumption clearly.
   - **Complexity:** **Medium-High** (1–2 weeks).
   - **Acceptance Criteria:** Setting `salesCycleDays = 45` on a `90-day` quarter explicitly displays: *"~50% of newly sourced Q1 pipeline can mature within Q1; remaining volume builds Q2 pipeline."*

10. **P2.2: Role-Split Capacity (SDR Outbound vs. AE Closing vs. Pre-Sales Engineering)**
    - **Current Problem:** `capacity.ts` divides all stages by one `salesTeamSize` and checks only `bookedMeetings <= salesTeamSize * repCapacityPerPeriod`.
    - **Proposed Methodology:** Allow optional split between **Outbound/SDR Reps** (constrained by `prospectsPerRep` / outreach touches), **Account Executives** (constrained by `attendedMeetingsPerRep` + active `qualifiedOpportunities` load), and **Pre-Sales / Solutions Engineers** (constrained by `proposalsSent` / technical demos).
    - **Required Inputs:** Optional headcount and period capacity per role.
    - **Benefit:** Prevents hiring the wrong role (e.g., hiring AEs when SDRs or AV Solutions Engineers are the true constraint).
    - **Complexity:** **Medium** (3–5 days).
    - **Acceptance Criteria:** Capacity panel identifies the exact constrained role (SDR vs AE vs Pre-Sales) and required headcount per role.

11. **P2.3: Business-Model Archetype Modes (Outbound, Inbound/Marketing, Two-Sided Recruitment, Turnkey/Procurement)**
    - **Current Problem:** Fixed stage labels (`Prospects / Accounts Contacted -> Booked Meetings -> ...`) alienate Recruitment, PLG SaaS, and Industrial/AV procurement teams.
    - **Proposed Methodology:** Keep the exact pure-TS core engine, but provide **Stage Label & Optional-Stage Presets** per business model (e.g., *AV/LED Turnkey*: `Accounts Engaged -> Discovery -> Site Survey/BOQ -> Tender/Proposal -> Won`; *Recruitment*: `Client BD + Candidate Supply dual check`; *PLG SaaS*: `Signups/PQLs -> Sales-Assist Calls -> Qualified -> Won`).
    - **Required Inputs:** Selected `businessModel` / `customerAcquisitionModel` (types already exist in `src/types/calculator.ts`!).
    - **Benefit:** Eliminates stage-terminology friction across all 8 business types.
    - **Complexity:** **Medium** (4–6 days).
    - **Acceptance Criteria:** Selecting an archetype updates stage labels, optional stage toggles, and domain-specific cautions without altering core privacy guarantees.

---

### P3 — Empirical Validation Loop & Calibrated Probabilistic Planning (Long-Term)

12. **P3.1: Opt-In Longitudinal Forecast-vs-Actuals Validation Harness**
    - **Current Problem:** Predictive accuracy is **NOT ESTABLISHED**.
    - **Proposed Methodology:** Build the opt-in cohort tracking and error-decomposition module described in Section 5 (`MAE`, `RMSE`, `WAPE`, `Signed Bias`, and counterfactual replay separating Assumption Error vs Formula Error vs Market Shift), with strict browser-export or explicit consent-gated banded submission.
    - **Required Inputs:** Explicit consent + period-end cohort actuals (`prospects`, `booked`, `attended`, `qualified`, `won`, `actualRevenue`, `closeDates`).
    - **Benefit:** Establishes real-world empirical accuracy evidence and reveals which segments suffer systematic optimism bias.
    - **Limitations / Risks:** Requires multi-quarter participant retention ($N \ge 30\text{--}50$ cohorts per segment).
    - **Complexity:** **High** (3–4 weeks + 2–4 quarters data collection).
    - **Acceptance Criteria:** Validation dashboard computes out-of-sample WAPE, MAE, Bias, and decomposed error components across cohort-confirmed records without violating browser-first defaults.

13. **P3.2: Empirically Calibrated Correlated Monte Carlo Intervals (Only Post-P3.1)**
    - **Current Problem:** Uncalibrated Monte Carlo creates false precision; deterministic point estimates hide tail risk.
    - **Proposed Methodology:** *Only after P3.1 collects sufficient calibrated priors*, add an optional simulation layer sampling stage conversion rates from Beta distributions, deal values from empirical/Log-normal distributions, and correlated shocks (via Gaussian copula or joint volume-quality decay curves $\text{rate}(V)$), reporting $P_{10} / P_{50} / P_{90}$ bands with audited empirical coverage.
    - **Required Inputs:** Empirical variance/correlation priors from P3.1 + user's deal-size range.
    - **Benefit:** Honest probabilistic revenue & pipeline coverage planning (`"80% confidence interval"` backed by verified empirical coverage).
    - **Limitations / Risks:** Strictly gated behind P3.1 empirical calibration; never ship uncalibrated synthetic Monte Carlo.
    - **Complexity:** **High** (3–4 weeks post-validation).
    - **Acceptance Criteria:** Backtesting shows $80\%$ prediction intervals achieve $75\%\text{--}85\%$ empirical coverage across held-out cohorts.
