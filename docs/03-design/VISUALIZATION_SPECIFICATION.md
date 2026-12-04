# Visualization Specification — JAS Funnel (Section 27)

## 1. Purpose & Authorization Status

This specification defines the complete client-side data visualization architecture, chart portfolio, dataset contracts, compatibility rules, accessibility guarantees, and export requirements for **JAS Funnel** (`JAS-TOOL-001`).

- **Owner Authorization:** Visualization data builders, compatibility resolver, accessibility summary generator, export utilities, and React preference/analytics hook (`src/lib/visualization/*`, `src/hooks/use-visualization.ts`, `src/types/visualization.ts`) are **owner-authorized and implemented**.
- **Public UI Status:** **NOT IMPLEMENTED — AWAITING STITCH.** No public chart rendering components or Stitch UI screens have been implemented yet.
- **Privacy Guarantee:** All visualization dataset builders and hooks execute 100% in the browser. Zero server-only imports (`pg`, `drizzle-orm`, `@/lib/database`, `getServerEnv`) are permitted, and exact financial/funnel counts are never sent to analytics or persisted server-side.

Related: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | [COMPONENT_SPECIFICATION.md](COMPONENT_SPECIFICATION.md) | [FRONTEND_INTEGRATION_CONTRACT.md](FRONTEND_INTEGRATION_CONTRACT.md)

---

## 2. Six Analysis Sections (`ANALYSIS_SECTIONS`)

| Section ID               | Display Purpose                                                                     | Primary Calculation Dependencies                                   |
| :----------------------- | :---------------------------------------------------------------------------------- | :----------------------------------------------------------------- |
| `REQUIRED_FUNNEL`        | Reverse-engineered stage volumes from prospects to won deals                        | `analyzeFunnel` (`totalTarget` / `incrementalGap`)                 |
| `REVENUE_PROGRESS`       | Target revenue attainment, remaining gap, surplus, and modeled bridge               | `analysis.revenueSummary`, optional `ScenarioComparisonResult`     |
| `CURRENT_VS_REQUIRED`    | Confirmed current activity vs. required funnel stages and shortfall                 | `analysis.comparison` (`currentComparisonConfirmed === true`)      |
| `SCENARIO_COMPARISON`    | Multi-scenario activity comparison and booked-meeting deltas                        | `simulateScenarios` / `resetScenario`                              |
| `CONVERSION_SENSITIVITY` | Single-variable sensitivity sweep across conversion rates or deal value             | `calculateFunnelForMode`                                           |
| `SALES_ECONOMICS`        | Conditional stage-to-stage conversion rate profile (with optional scenario overlay) | `CalculatorInput.assumptions`, optional `ScenarioComparisonResult` |

---

## 3. Complete Chart Portfolio (9 Chart Types)

Defined in `src/lib/visualization/registry.ts` (`VISUALIZATION_REGISTRY`) and `src/types/visualization.ts` (`CHART_TYPES`):

| Registry ID                      | Display Name                               | `chartType`         | Analysis Section         | Orientations             | MVP Core (`isMvpCore`) |
| :------------------------------- | :----------------------------------------- | :------------------ | :----------------------- | :----------------------- | :--------------------- |
| `required-funnel-stage`          | Required Sales Funnel                      | `funnel`            | `REQUIRED_FUNNEL`        | `vertical`               | **Yes (MVP Core)**     |
| `required-funnel-pictorial`      | Required Funnel Pictorial Scale            | `pictorial`         | `REQUIRED_FUNNEL`        | `horizontal`             | No (Extended)          |
| `revenue-progress-donut`         | Revenue Target Progress                    | `donut`             | `REVENUE_PROGRESS`       | `vertical`               | **Yes (MVP Core)**     |
| `revenue-progress-waterfall`     | Revenue Bridge Waterfall                   | `revenue_waterfall` | `REVENUE_PROGRESS`       | `vertical`               | No (Extended)          |
| `current-vs-required-grouped`    | Current vs. Required Activity (Grouped)    | `grouped_bar`       | `CURRENT_VS_REQUIRED`    | `vertical`, `horizontal` | **Yes (MVP Core)**     |
| `current-vs-required-horizontal` | Current vs. Required Activity (Horizontal) | `horizontal_bar`    | `CURRENT_VS_REQUIRED`    | `horizontal`             | No (Extended)          |
| `scenario-comparison-bar`        | Scenario Activity Comparison               | `scenario_bar`      | `SCENARIO_COMPARISON`    | `vertical`, `horizontal` | **Yes (MVP Core)**     |
| `conversion-sensitivity-line`    | Conversion & Deal Value Sensitivity        | `sensitivity_line`  | `CONVERSION_SENSITIVITY` | `vertical`               | No (Extended)          |
| `conversion-radar-profile`       | Conditional Conversion Rate Profile        | `conversion_radar`  | `SALES_ECONOMICS`        | `vertical`               | No (Extended)          |

---

## 4. MVP vs. Extended Functionality

### MVP Core Charts (`isMvpCore: true`)

1. **`required-funnel-stage` (`funnel`)**: Stage-by-stage reverse-engineered funnel with illustrative taper (`100% -> 82% -> 66% -> 52% -> 40%`), proportional width disclosure, conversion rates, and optional confirmed current activity.
2. **`revenue-progress-donut` (`donut`)**: Circular attainment breakdown showing current expected revenue, remaining gap, and surplus above target (ring completion capped at `100%` while `actualAttainmentPct` reports true attainment).
3. **`current-vs-required-grouped` (`grouped_bar`)**: Side-by-side comparison of confirmed current activity against required funnel counts across all five stages.
4. **`scenario-comparison-bar` (`scenario_bar`)**: Compares required funnel activity and booked-meeting reductions across baseline and modeled scenarios.

### Extended Charts (`isMvpCore: false`)

5. **`required-funnel-pictorial` (`pictorial`)**: Bounded unit-scaled icon grid (`maxIconsPerRow` clamped `1..50`, default `20`) with explicit unit-per-icon scale disclosures.
6. **`revenue-progress-waterfall` (`revenue_waterfall`)**: Stepwise revenue bridge clearly labeling modeled scenario estimates (`isModeledEstimate: true`, `"Modeled Estimate — Not Realized"`).
7. **`current-vs-required-horizontal` (`horizontal_bar`)**: Horizontal stage comparison emphasizing `additionalNeeded` when current counts are confirmed.
8. **`conversion-sensitivity-line` (`sensitivity_line`)**: Evaluates `calculateFunnelForMode` across `3..21` steps (default `9`) varying one variable at a time; zero-rate/zero-deal points with positive revenue requirements are marked `UNAVAILABLE` with `null` counts.
9. **`conversion-radar-profile` (`conversion_radar`)**: 4-axis radar of conditional stage-to-stage conversion rates (`contactToBookingRate`, `meetingAttendanceRate`, `qualificationRate`, `opportunityWinRate`) with optional scenario overlay and zero invented industry benchmarks.

---

## 5. Chart Compatibility Matrix

Implemented in `src/lib/visualization/compatibility.ts` (`checkVisualizationCompatibility`, `getCompatibleVisualizations`, `resolveCompatibleVisualizationId`):

| `chartType`                                      | Availability Condition                                                                          | Status When Unmet                                | Deterministic Fallback                                           |
| :----------------------------------------------- | :---------------------------------------------------------------------------------------------- | :----------------------------------------------- | :--------------------------------------------------------------- |
| `funnel`, `pictorial`                            | `primaryResult.status === "VALID"` or `targetRevenue === 0`                                     | `UNAVAILABLE`                                    | `revenue-progress-donut`                                         |
| `grouped_bar`, `horizontal_bar`                  | At least one stage in `analysis.comparison` has `status === "AVAILABLE"` and `current !== null` | `INCOMPATIBLE` (if unconfirmed) or `UNAVAILABLE` | `required-funnel-stage` (if valid) else `revenue-progress-donut` |
| `scenario_bar`                                   | `scenarios` array provided with `length > 0`                                                    | `UNAVAILABLE`                                    | `required-funnel-stage` (if valid) else `revenue-progress-donut` |
| `sensitivity_line`                               | `primaryResult.status === "VALID"` or `targetRevenue === 0`                                     | `UNAVAILABLE`                                    | `revenue-progress-donut`                                         |
| `donut`, `revenue_waterfall`, `conversion_radar` | Always compatible                                                                               | `AVAILABLE`                                      | N/A                                                              |

Unknown `visualizationId` values return `compatible: false`, `status: "UNAVAILABLE"`, and fallback to `revenue-progress-donut`.

---

## 6. Dataset Contracts

All dataset interfaces are defined in `src/types/visualization.ts` and constructed by pure functions in `src/lib/visualization/`:

- **`FunnelVisualizationDataset`** (`buildFunnelVisualizationData(analysis, mode)`):
  - `kind: "funnel"`, `mode`, `currency`, `planningPeriod`, `status`, `widthScalingNote`, `stages: FunnelChartStageDatum[]`.
  - Each stage includes `stageId`, `label`, `required`, `current` (`null` if unconfirmed/missing — never substituted with `0`), `shortfall`, `conversionRateToNextPct`, `illustrativeWidthPct`, `proportionalWidthPct`.
- **`ComparisonVisualizationDataset`** (`buildComparisonVisualizationData(analysis, mode, orientation)`):
  - `kind: "comparison"`, `hasCompatibleCurrentData`, `status`, `items: ComparisonBarDatum[]` (`required`, `current`, `additionalNeeded`, `achievementPercentage`, `status`, `warning`).
- **`RevenueProgressDataset`** (`buildRevenueProgressData(analysis)`):
  - `kind: "revenue_progress"`, `targetRevenue`, `expectedRevenue`, `revenueGap`, `revenueSurplus`, `ringCompletionPct` (`0..100`), `actualAttainmentPct` (`null` if `targetRevenue <= 0`), `segments: CircularSegmentDatum[]` with `tokenRole`.
- **`WaterfallVisualizationDataset`** (`buildWaterfallVisualizationData(analysis, scenario?)`):
  - `kind: "waterfall"`, `steps: WaterfallStepDatum[]` (`stepType: "base" | "gap" | "modeled" | "surplus" | "total"`, `isModeledEstimate`), `disclaimer`.
- **`PictorialVisualizationDataset`** (`buildPictorialVisualizationData(analysis, mode, maxUnits = 20)`):
  - `kind: "pictorial"`, `maxIconsPerRow`, `series: PictorialSeries[]` (`iconName`, `exactValue`, `unitValue`, `totalUnits`, `filledUnits`, `partialFraction`, `scaleDisclosure`).
- **`ScenarioVisualizationDataset`** (`buildScenarioVisualizationData(scenarios, mode)`):
  - `kind: "scenario_comparison"`, `activitySeries: ScenarioChartDatum[]` (`prospects`, `bookedMeetings`, `attendedMeetings`, `qualifiedOpportunities`, `deals`, `nominalPipelineValue`, `bookedMeetingsDelta`, `bookedMeetingsReductionPct`), `estimateDisclaimer`.
- **`SensitivityVisualizationDataset`** (`buildSensitivityVisualizationData(input, variable, mode, steps = 9)`):
  - `kind: "sensitivity"`, `independentVariable: SensitivityVariable`, `points: SensitivityPoint[]`, `disclaimer`.
- **`RadarVisualizationDataset`** (`buildRadarVisualizationData(input, comparisonScenario?)`):
  - `kind: "radar"`, `comparisonLabel`, `axes: RadarAxisDatum[]`, `methodologyNote`.

---

## 7. Chart Interaction Behavior (`useVisualization`)

Managed by `src/hooks/use-visualization.ts`:

- **Local-Only Preference Persistence:** Stored under `localStorage` key `jas_funnel_viz_prefs_v1` and validated with strict `visualizationPreferencesSchema` (`analysisSection`, `visualizationId`, `mode`, `orientation`, `showLabels`, `showConversions`, `showComparison`, `selectedScenarioType`). Never stores financial inputs or PII.
- **Fullscreen Toggle:** `isFullscreen`, `setIsFullscreen`, `toggleFullscreen` for expanded chart inspection.
- **Privacy-Safe Analytics Emitters:**
  - `emitVisualizationChanged(visualizationId, chartType, analysisSection)` -> `visualization_changed`
  - `emitScenarioComparisonViewed(visualizationId?)` -> `scenario_comparison_viewed`
  - `emitChartExported(exportFormat, chartType?)` -> `chart_exported`
  - All metadata keys are strictly allowlisted in `src/lib/analytics/event-allowlist.ts` and validated by `analyticsEventSchema` (rejecting any PII or financial values).

---

## 8. Accessibility (`AccessibleChartSummary`)

Implemented in `src/lib/visualization/accessibility.ts` (`buildAccessibleChartSummary(dataset)`):

- Every visualization dataset produces a structured `AccessibleChartSummary`:
  - `title`: Human-readable chart title with mode context.
  - `ariaLabel`: Concise screen-reader label summarizing chart scope, period, and currency.
  - `summaryText`: Plain-language takeaway (or explicit unavailability reason).
  - `headers` & `rows`: Complete tabular data fallback so screen-reader and keyboard users have full parity with visual charts.
  - `notes`: Width scaling disclosures, methodology notes, unconfirmed-data warnings, and `PLANNING_DISCLAIMER`.
- Visual components (pending Stitch) must render `ariaLabel`, pair each chart with an accessible data-table toggle or `sr-only` table backed by `AccessibleChartSummary`, and support keyboard navigation.

---

## 9. Export Requirements (`CSV`, `SVG`, `PNG` / `Print`)

Implemented in `src/lib/visualization/export.ts`:

- **CSV (`buildChartCsv(summary)`):** RFC 4180-compliant escaping (`"`, `,`, `\r`, `\n`), includes title, summary text, column headers, data rows, notes, and discreet attribution (`Generated with JAS Funnel — tools.jasconnect.co.in/funnel`).
- **Metadata (`buildChartExportMetadata`):** Generates `title`, `subtitle` (`Mode • Unit`), `unitLabel`, `mode`, `disclaimer`, `attribution`, and ISO `exportedAt`.
- **SVG (`prepareSvgExportMarkup(svgMarkup, metadata)`):** Browser-safe standalone SVG preparation: strips `<script>` tags, ensures `<?xml version="1.0" encoding="UTF-8"?>` and `xmlns="http://www.w3.org/2000/svg"`, and injects `<title>` and `<desc>` (subtitle + attribution).
- **PNG & Print:** PNG rasterization (via browser canvas from sanitized SVG) and `@media print` view are supported in `ChartExportFormat` (`"svg" | "png" | "csv" | "print"`), with UI trigger buttons pending Stitch UI implementation.

---

## 10. Design-Token Color Guidance (No Hardcoded Official Hexes)

Per [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), official JAS Connect hex values are **`UNVERIFIED`** pending owner/asset extraction. Visualization components MUST consume semantic token roles rather than hardcoded official hexes:

| Token Role | Semantic Usage in Charts                                                 | Official Brand Reference (`UNVERIFIED`) |
| :--------- | :----------------------------------------------------------------------- | :-------------------------------------- |
| `primary`  | Required funnel stages, target coverage, baseline series                 | Pantone Surf the Web (blue)             |
| `accent`   | Improved scenario series, revenue surplus above target                   | Ethereal Green                          |
| `neutral`  | Remaining revenue gap, baseline/unfilled pictorial units, gridlines      | Supporting light neutrals & dark ink    |
| `warning`  | Unconfirmed comparison notices, shortfall highlights, unavailable states | Semantic warning/amber role             |

All chart palettes must meet WCAG 2.1 AA contrast (`>= 4.5:1` for text/labels, `>= 3:1` for graphical elements and series differentiation, supplemented by labels/patterns so color is never the sole carrier of meaning).

---

## 11. Acceptance Criteria

1. All 9 chart datasets build deterministically from `analyzeFunnel`, `simulateScenarios`, and `calculateFunnelForMode` without duplicating math or mutating inputs.
2. Section 25 reference case (`$100k` target, `$40k` expected, `$10k` deal, `10%/80%/25%/20%`) yields exact expected outputs: Total `2500/250/200/50/10`, Gap `1500/150/120/30/6`, Revenue Progress `$40k / $60k / 40%`, Scenario `25% -> 40%` qual `50/125/157/1570` (`-93` meetings / `37.2%` reduction).
3. Missing or unconfirmed current activity remains `null` (`INCOMPATIBLE`/`UNAVAILABLE`) and is never substituted with `0`.
4. Zero server-only imports exist in `src/lib/visualization/` or `src/hooks/use-visualization.ts`.
5. All visualization analytics events (`visualization_changed`, `scenario_comparison_viewed`, `chart_exported`) pass `analyticsEventSchema` while rejecting any PII or financial values.
6. Every dataset produces a valid `AccessibleChartSummary` and supports CSV/SVG export formatting.
