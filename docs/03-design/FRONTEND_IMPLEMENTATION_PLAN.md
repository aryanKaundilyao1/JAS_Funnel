# Frontend Implementation Plan — JAS Funnel

## 1. Purpose

Define the reviewed, disjoint 3-agent implementation sequence to build the 7 owner-approved Google Stitch pages once the owner approves this import audit and resolves the flagged inconsistencies.

Related: [STITCH_DESIGN_INVENTORY.md](STITCH_DESIGN_INVENTORY.md) | [STITCH_COMPONENT_MAPPING.md](STITCH_COMPONENT_MAPPING.md) | [AGENT_RESPONSIBILITIES.md](../05-engineering/AGENT_RESPONSIBILITIES.md)

---

## 2. Pre-Implementation Owner Decisions Required

Before launching the 3 implementation agents:

1. **Confirm 7-Page Unified Navigation:** Confirm removing `/network` from Pages 01–03 so all 7 pages use `Community -> https://www.jasconnect.co.in/community`.
2. **Confirm Currencies & Measurement Labels:** Confirm whether `CURRENCIES` stays `["USD", "INR", "GBP", "EUR"]` or adds `AED`, `CAD`, `AUD` (and confirm `input-measurement` label mapping).
3. **Confirm Tool Visibility & Brand Tokens:** Confirm using provisional Stitch tokens (`#1F3B8F`, `#D8ECD6`, `#2C4A2B`, `Archivo` / `Lato` / `Source Code Pro`) for staging/implementation until official JAS SVGs/hexes are supplied, and confirm whether `/funnel` stays gated or previewable locally.

---

## 3. Integration Sequence & Disjoint Agent Ownership

### Step 1 — Shared Design System & UI Primitives (Sequential Prerequisite)

- **Owner:** **Agent 01 — Shared Design System & Editorial Pages**
- **Files Owned:**
  - `src/app/globals.css` (Stitch `@theme` tokens + `@media print` rules)
  - `src/app/layout.tsx` (`next/font/google`: `Archivo`, `Lato`, `Source Code Pro` + shared `<Navbar />` + `<Footer />`)
  - `src/components/layout/{Navbar,Footer,MobileDrawer,LegalDocumentLayout}.tsx`
  - `src/components/ui/{Button,Badge,Card,AlertBanner,Accordion,Tabs,ModalDrawer,FormControls}.tsx`
  - Editorial & Supporting Pages: `src/app/page.tsx`, `src/app/about/page.tsx`, `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`
  - Cleanup: remove `/network` from `src/app/sitemap.ts` & `src/lib/seo/metadata.ts` (keeping `POST /api/network/interests` intact).

### Step 2 — Parallel Feature Implementation (After Step 1 UI Primitives Land)

- **Agent 02 — Calculator & Visualization Frontend**
  - **Files Owned:**
    - `src/app/funnel/page.tsx` (+ optional `src/app/sales-funnel-calculator/page.tsx` redirect)
    - `src/components/calculator/{CalculatorWorkspace,CalculatorInputPanel,KpiSummaryCards,SettingsDrawer,ScenarioSimulatorPanel,EconomicsCapacityPanel,DiagnosticsActionPlanPanel,ResearchContributionCard,PrintableReportView}.tsx`
    - `src/components/visualizations/{VisualizationWorkspace,RevenueDonutChart,FunnelChart,ComparisonBarChart,PictorialChart,SensitivityCurveChart,AccessibleDataTable}.tsx`
  - **Dependencies Consumed (Read-Only):** `@/lib/calculator`, `@/lib/visualization`, `@/hooks/use-{calculator,scenarios,visualization,research-contribution}`, `@/lib/client/{report-export,analytics}`, Step 1 `ui/*`.

- **Agent 03 — Requirement Submission, Confirmation & QA**
  - **Files Owned:**
    - `src/app/requirements/page.tsx`
    - `src/app/thank-you/page.tsx`
    - `src/components/requirements/{RequirementStepperForm,CategoryGrid,DiagnosticAttachmentPreview,ConsentCheckboxes}.tsx`
    - `src/components/confirmation/ConfirmationView.tsx`
    - Tests: `src/tests/unit/ui-components.test.ts` & browser E2E/responsive/a11y verification suite (including `http://localhost:3100` + PostgreSQL persistence check).
  - **Dependencies Consumed (Read-Only):** `@/hooks/use-{requirement-form,submission}`, `@/lib/client/{requirements,a11y,analytics}`, Step 1 `ui/*`.

---

## 4. Acceptance Criteria Before Release

1. All 7 routes (`/`, `/funnel`, `/requirements`, `/about`, `/privacy`, `/terms`, `/thank-you`) render cleanly at `1440px` and `390px` with zero horizontal overflow.
2. Calculator matches Section 11/25 reference outputs (`$100k/$40k/$10k` -> Gap `$60k`, `1,500` prospects, `6` deals; Total `2,500` prospects, `10` deals; Scenario 25%->40% qual -> `1,570` prospects, `-93` / `37.2%` meetings).
3. Requirement submission persists to PostgreSQL (`201 REQ-...`, `PENDING_VERIFICATION`), preserves state on `400/409/429/503`, and `/thank-you` shows neutral state on direct visit.
4. `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass with zero regressions on existing `214` tests.
