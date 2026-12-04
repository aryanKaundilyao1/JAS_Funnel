# Component Specification — JAS Funnel

## 1. Purpose

Define the reusable component inventory, props contracts, states, and feature ID mappings for Phase 3–5 implementation.

> **Phase 3C Status:** All public UI components below remain **NOT IMPLEMENTED — AWAITING STITCH** (`STITCH-01` – `STITCH-06`). However, the design-independent calculation engine (`@/lib/calculator`), browser API/utility clients (`src/lib/client/`), owner-authorized visualization data/compatibility/accessibility/export layer (`src/lib/visualization/`), and React state/form/visualization hooks (`src/hooks/`) are **IMPLEMENTED & UNIT-VERIFIED** and ready for Phase 4 UI binding. See [COMPONENT_INVENTORY.md](COMPONENT_INVENTORY.md) and [VISUALIZATION_SPECIFICATION.md](VISUALIZATION_SPECIFICATION.md) for exact mappings.

Related: [COMPONENT_INVENTORY.md](COMPONENT_INVENTORY.md) | [PROJECT_STRUCTURE.md](../02-architecture/PROJECT_STRUCTURE.md) | [PRD.md](../01-product/PRD.md)

## 2. Shared & Layout Components (`JF-UI-001`)

| Component      | Responsibility                                                                | States                                    |
| :------------- | :---------------------------------------------------------------------------- | :---------------------------------------- |
| `<Navbar />`   | Brand logo, primary links, mobile drawer, external link to `jasconnect.co.in` | Default, Active route, Mobile open/closed |
| `<Footer />`   | Ecosystem links, legal links, community link, planning-estimate disclaimer    | Default                                   |
| `<ToolCard />` | Displays tool title, tagline, status badge (`LIVE` / `COMING SOON`), CTA      | Live, Coming Soon (disabled CTA)          |

## 3. Calculator Components (`JF-CALC-001` – `JF-CALC-006`)

| Component                 | Responsibility                                                                       | Key Props / States                                          |
| :------------------------ | :----------------------------------------------------------------------------------- | :---------------------------------------------------------- |
| `<CalculatorWorkspace />` | Orchestrates local state, optional `localStorage` persistence, and live engine calls | Default, Unavailable/Impossible, Target Achieved            |
| `<FunnelInputPanel />`    | Currency, period, revenue, deal value, current counts, conversion rates              | Valid, Field validation error, Reset                        |
| `<ModeToggle />`          | Switches between **Total Target** and **Incremental Gap** views                      | `total` \| `gap`                                            |
| `<ResultSummaryCards />`  | Required prospects, booked, attended, qualified opps, deals, nominal pipeline        | Valid, Unavailable (`0` deal value), Impossible (`0%` rate) |
| `<FunnelVisualization />` | Responsive funnel/bar chart + current-vs-required comparison (when compatible)       | Responsive desktop/mobile, Incompatible-period notice       |
| `<ScenarioSimulator />`   | Interactive conversion/capacity/deal-value sliders + side-by-side delta table        | Baseline vs. Simulated, Reset scenario                      |
| `<DiagnosticsPanel />`    | Deterministic bottleneck alerts & prioritized action plan                            | Normal, Bottleneck warnings                                 |
| `<ReportExportBar />`     | Copy formatted plan, Print / Save as PDF trigger                                     | Idle, Copied confirmation                                   |

## 4. Universal Requirement & Network Components (`JF-REQ-*`, `JF-NET-*`)

| Component                   | Responsibility                                                                              | Key Props / States                                                                                  |
| :-------------------------- | :------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------- |
| `<RequirementIntakeForm />` | Reusable across all JAS Tools (`sourceToolId`, `toolVersion`, optional `diagnosticPreview`) | Idle, Previewing diagnostic, Submitting, Validation error, Duplicate/Rate-limit error, Server error |
| `<NetworkInterestForm />`   | Tabbed or separate forms for `CONTRIBUTOR` and `SERVICE_PROVIDER`                           | Idle, Submitting, Validation error, Success                                                         |
