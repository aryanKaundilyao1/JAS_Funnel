# Stitch-to-Code Component & Functional Mapping

## 1. Purpose

Map every Google Stitch screen (`01-homepage` through `07-confirmation`) and UI component to the existing Phase 2–4 pure TypeScript engines, React hooks, Zod schemas, and API clients.

Related: [STITCH_DESIGN_INVENTORY.md](STITCH_DESIGN_INVENTORY.md) | [FRONTEND_INTEGRATION_CONTRACT.md](FRONTEND_INTEGRATION_CONTRACT.md) | [COMPONENT_INVENTORY.md](COMPONENT_INVENTORY.md)

---

## 2. Shared Shell & Design System Mapping

| Stitch Pattern                                      | Target Implementation                                   | Status / Integration Source                                                                                                                                                                                                  |
| :-------------------------------------------------- | :------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tailwind CDN `@theme` colors & radii                | `src/app/globals.css` (`@theme inline` + CSS variables) | Provisional Stitch hex tokens; replace placeholder tokens cleanly                                                                                                                                                            |
| Google Fonts (`Archivo`, `Lato`, `Source Code Pro`) | `src/app/layout.tsx` (`next/font/google`)               | Zero external `<link>` CDN tags                                                                                                                                                                                              |
| `Material Symbols Outlined` (~55 icons)             | `lucide-react` (`0.511.0` already installed)            | Map icon names 1:1 to Lucide components                                                                                                                                                                                      |
| Shared Top Header & `#mobile-drawer`                | `src/components/layout/Navbar.tsx`                      | Unified 7-page nav: `Tools` (`/`), `Sales Funnel Calculator` (`/funnel`), `Submit a Requirement` (`/requirements`), `Community` (`jasconnect.co.in/community`), `About` (`/about`), `Visit JAS Connect` (`jasconnect.co.in`) |
| Shared Dark Surf Blue Footer                        | `src/components/layout/Footer.tsx`                      | Unified footer from Pages 04–07 (Tools, Funnel, Requirements, About, JAS Connect, Community, Privacy, Terms, planning disclaimer)                                                                                            |

---

## 3. Page-by-Page Functional Mapping

### `STITCH-01` — Homepage (`/`, `src/app/page.tsx`)

- **Hero & Preview Tabs (`.preview-tab-btn`):** Interactive illustrative preview tabs (`Funnel`, `Gap`, `Scenarios`) labeled clearly as `Illustrative example`; primary CTA -> `/funnel`, secondary CTA -> `/requirements`.
- **Tool Directory:** Reads `getAllTools()` from `src/lib/tools/registry.ts` (note: display `JAS-TOOL-001` cleanly per owner release flag; 3 upcoming tools rendered as `Coming Soon` with non-navigable cards).
- **Requirement & Ecosystem Cards:** Links to `/requirements`, `https://www.jasconnect.co.in/community`, `/about`, `/privacy`, `/terms`. Zero fabricated customer counts or testimonials.

### `STITCH-02` — Calculator Workspace (`/funnel`, `src/app/funnel/page.tsx`)

- **State & Engine Hook:** `useCalculator()` ([use-calculator.ts](../../src/hooks/use-calculator.ts)), wrapping `analyzeFunnel(input)` from `@/lib/calculator`.
- **Left Input Panel (`CalculatorInputPanel`):**
  - Configuration: Currency (`currency`), Reporting period (`planningPeriod`), Revenue measurement (`revenueMeasurement`).
  - Revenue & Sales Cycle: Target (`targetRevenue`), Expected (`currentExpectedRevenue`), Average Deal Value (`averageDealValue`), Sales Cycle (`businessContext.salesCycleDays`).
  - Conversion Assumptions: Sliders + numeric inputs for `contactToBookingRate`, `meetingAttendanceRate`, `qualificationRate`, `opportunityWinRate`.
  - Collapsible Current Funnel Performance: `currentActivity` + `currentComparisonConfirmed` guard.
  - Collapsible Acquisition Economics & Business Context: `economics` (`acquisitionSpend`, `grossMarginRate`) + `businessContext` (`salesTeamSize`, `industry`, `companySize`).
  - Header Actions: `Load Example` (reference `$100k/$40k/$10k`), `Reset` (`resetCalculator`), `Settings` drawer (`#settings-drawer` -> `persistenceEnabled` + `clearStoredData`), `Export report` (`formatSalesPlanText` copy + `window.print()`).
- **Right Results Workspace (`CalculatorResultsPanel`):**
  - Mode Toggle: `gap` (_Remaining revenue gap_) vs `total` (_Total revenue target_).
  - KPI Summary Cards: Revenue gap, Target attainment (%), Nominal qualified pipeline, Required deals.
  - Alert Banners: `#deal-value-error` (`status === "UNAVAILABLE"`), `#impossible-warning` (`status === "IMPOSSIBLE"`).
  - **5 Result Tabs:**
    1. **Overview:** `RevenueDonutChart` (`buildRevenueProgressData`), stage count pills, deterministic insight banner.
    2. **Funnel:** `useVisualization()` switching `funnel`, `hbar`, `vbar`, `pictorial`, `table` (`buildFunnelVisualizationData`, `buildComparisonVisualizationData`, `buildPictorialVisualizationData`, `buildAccessibleChartSummary`).
    3. **Scenarios:** `useScenarios()` (`simulateScenario`, `resetScenario`) + `buildScenarioVisualizationData` + `buildSensitivityVisualizationData` curve.
    4. **Economics:** `analysis.economics` + `analysis.capacity` (explicit `Additional input required` when `UNAVAILABLE`).
    5. **Action Plan:** `analysis.diagnostics` + `analysis.actionPlan`.
  - **Bottom Conversion & Research Strip:**
    - Contextual Requirement CTA: Calls `getDiagnosticHandoff()` (`suggestRequirementCategories` + `generateSafeDiagnosticSummary`) into in-memory/session handoff (never URL params) -> navigates to `/requirements`.
    - Voluntary Research Card: `useResearchContribution()` (`normalizeResearchContribution` + `submitResearchContribution` -> `POST /api/research`).
- **Analytics:** `trackToolEvent()` (`tool_viewed`, `calculator_started`, `calculator_completed`, `scenario_changed`, `report_exported`, `visualization_changed`, `scenario_comparison_viewed`).

### `STITCH-03` — Submit a Business Requirement (`/requirements`, `src/app/requirements/page.tsx`)

- **State & Submission Hooks:** `useRequirementForm()` ([use-requirement-form.ts](../../src/hooks/use-requirement-form.ts)) + `useSubmission()` ([use-submission.ts](../../src/hooks/use-submission.ts)).
- **Step 1 (`#step-1`):** 12-tile `#category-grid` (mapping UI `"Other"` -> `"Other commercial requirements"`), `#req-desc` (live char counter), expandable Commercial Context (`desiredOutcome`, `targetMarkets`, `budgetCurrency`, `budgetRange`, `purchaseTimeline`).
- **Step 2 (`#step-2`):** Required `fullName`, `email`, `companyName`; optional `designation`, `companyWebsite`, `phone`, `industry`, `companySize`.
- **Step 3 (`#step-3`):**
  - Optional `#attach-diag` checkbox + live preview of `SafeDiagnosticSummary` (shown when calculator diagnostic handoff exists).
  - Review card (`#rev-cat`, `#rev-desc`, `#rev-contact`, `#rev-org`).
  - Required `#auth-contact` (`consents.requirementContact: true`).
  - 3 optional unchecked checkboxes (`communityInterest`, `contributorInterest`, `providerInterest`).
- **Submit & Error Recovery:** Calls `submitRequirement` (`POST /api/requirements` with stable `idempotencyKey`), maps `400`/`409`/`413`/`415`/`429`/`503` to `#validation-summary` / `#api-error-banner` + `#btn-retry-submit` preserving form state. On `201`/`200`, saves non-PII confirmation context via `saveConfirmationContext` and routes to `/thank-you`.

### `STITCH-04` — About (`/about`, `src/app/about/page.tsx`)

- Server-rendered editorial page using `buildPageMetadata` + shared `<Navbar />` & `<Footer />`; links to `/funnel`, `/requirements`, `https://www.jasconnect.co.in`, `https://www.jasconnect.co.in/community`.

### `STITCH-05` & `STITCH-06` — Privacy (`/privacy`) & Terms (`/terms`)

- Shared `<LegalDocumentLayout />` supporting sticky desktop TOC + collapsible mobile TOC + Print button + notice version badge (`Pending legal review` banner until approved).

### `STITCH-07` — Confirmation (`/thank-you`, `src/app/thank-you/page.tsx`)

- Reads `readConfirmationContext()` on mount:
  - If present (`referenceCode`, `status`, `submittedAt`): renders `#state-success` with `#copy-ref-btn`, `PENDING_VERIFICATION` badge, 3-step next actions, `/funnel` CTA, and `jasconnect.co.in/community` link.
  - If absent (direct visit): renders `#state-missing` (_"No confirmation available."_) with links to `/funnel` and `/requirements`.

---

## 4. Reusable Component Inventory (Existing vs. To Build)

| Layer                             | Already Implemented                                                      | Must Be Built (Pending Stitch Approval)                                                                                                                                                                                                                                                                                                             |
| :-------------------------------- | :----------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Core Engine & Hooks**           | `@/lib/calculator`, `@/lib/visualization`, `@/hooks/*`, `@/lib/client/*` | None — reuse directly                                                                                                                                                                                                                                                                                                                               |
| **Layout & UI Primitives**        | `globals.css` (dev tokens), `layout.tsx` (root)                          | `Navbar`, `MobileDrawer`, `Footer`, `Button`, `Badge`, `Card`, `Input`, `Select`, `Textarea`, `Checkbox`, `Slider`, `Accordion`, `Tabs`, `Modal/Drawer`, `AlertBanner`, `LegalDocumentLayout`                                                                                                                                                       |
| **Calculator UI**                 | `useCalculator`, `useScenarios`, `useVisualization`                      | `CalculatorWorkspace`, `CalculatorInputPanel`, `KpiSummaryCards`, `RevenueDonutChart`, `FunnelChart`, `ComparisonBarChart`, `PictorialChart`, `AccessibleDataTable`, `ScenarioSimulatorPanel`, `SensitivityCurveChart`, `EconomicsCapacityPanel`, `DiagnosticsActionPlanPanel`, `SettingsDrawer`, `ResearchContributionCard`, `PrintableReportView` |
| **Requirement & Confirmation UI** | `useRequirementForm`, `useSubmission`, `a11y.ts`                         | `RequirementStepperForm`, `CategoryGrid`, `DiagnosticAttachmentPreview`, `ConsentCheckboxes`, `ConfirmationView`                                                                                                                                                                                                                                    |
