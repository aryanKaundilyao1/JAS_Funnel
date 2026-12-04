# Component Inventory — JAS Funnel (`JAS-TOOL-001`)

> **Phase 3B Status:** Design-independent React hooks (`src/hooks/`) and browser API/utility clients (`src/lib/client/`) are **IMPLEMENTED & UNIT-VERIFIED**.  
> **UI Implementation Status:** All public UI pages and visual components below remain **NOT IMPLEMENTED** pending owner-approved Google Stitch designs (`STITCH-01` – `STITCH-06`) and verified JAS brand assets.

Related: [COMPONENT_SPECIFICATION.md](COMPONENT_SPECIFICATION.md) | [FRONTEND_INTEGRATION_CONTRACT.md](FRONTEND_INTEGRATION_CONTRACT.md) | [STITCH_PROMPTS.md](STITCH_PROMPTS.md)

---

## 1. Shared Layout & Global Shell (All Routes)

| Component               | Status            | Hooks (`src/hooks/`) | Client Modules (`src/lib/client/`) | Stitch Design |
| :---------------------- | :---------------- | :------------------- | :--------------------------------- | :------------ |
| `<Navbar />`            | `NOT IMPLEMENTED` | —                    | —                                  | `STITCH-06`   |
| `<Footer />`            | `NOT IMPLEMENTED` | —                    | —                                  | `STITCH-06`   |
| `<SkipToContentLink />` | `NOT IMPLEMENTED` | —                    | —                                  | `STITCH-06`   |
| `<InlineAlert />`       | `NOT IMPLEMENTED` | —                    | `ApiClientError` (`api.ts`)        | `STITCH-06`   |

---

## 2. Route-by-Route Component Inventory

### 2.1 `/` — JAS Tools Homepage

| Component                      | Status            | Hooks (`src/hooks/`) | Client Modules (`src/lib/client/`)               | Stitch Design |
| :----------------------------- | :---------------- | :------------------- | :----------------------------------------------- | :------------ |
| `<ToolsDirectoryHero />`       | `NOT IMPLEMENTED` | —                    | `trackToolEvent` (`analytics.ts`)                | `STITCH-01`   |
| `<ToolCard />`                 | `NOT IMPLEMENTED` | —                    | `getJson` (`api.ts`, optional `/api/tools` sync) | `STITCH-01`   |
| `<EcosystemOverviewSection />` | `NOT IMPLEMENTED` | —                    | —                                                | `STITCH-01`   |

### 2.2 `/funnel` — JAS Funnel Calculator (plus `/sales-funnel-calculator` redirect)

| Component                      | Status            | Hooks (`src/hooks/`)                                                        | Client Modules (`src/lib/client/`)                                                                                   | Stitch Design |
| :----------------------------- | :---------------- | :-------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------- | :------------ |
| `<CalculatorWorkspace />`      | `NOT IMPLEMENTED` | `useCalculator` (`use-calculator.ts`)                                       | `trackToolEvent` (`analytics.ts`), `prefersReducedMotion` (`a11y.ts`)                                                | `STITCH-02`   |
| `<FunnelInputPanel />`         | `NOT IMPLEMENTED` | `useCalculator` (`use-calculator.ts`)                                       | `buildFieldErrorId`, `buildFieldDescriptionId` (`a11y.ts`)                                                           | `STITCH-02`   |
| `<ModeToggle />`               | `NOT IMPLEMENTED` | `useCalculator` (`use-calculator.ts`)                                       | `trackToolEvent` (`analytics.ts`)                                                                                    | `STITCH-02`   |
| `<ResultSummaryCards />`       | `NOT IMPLEMENTED` | `useCalculator` (`use-calculator.ts`)                                       | —                                                                                                                    | `STITCH-02`   |
| `<FunnelVisualization />`      | `NOT IMPLEMENTED` | `useCalculator` (`use-calculator.ts`)                                       | `prefersReducedMotion` (`a11y.ts`)                                                                                   | `STITCH-02`   |
| `<ScenarioSimulator />`        | `NOT IMPLEMENTED` | `useScenarios` (`use-scenarios.ts`), `useCalculator`                        | `trackToolEvent` (`analytics.ts`)                                                                                    | `STITCH-02`   |
| `<DiagnosticsPanel />`         | `NOT IMPLEMENTED` | `useCalculator` (`use-calculator.ts`)                                       | —                                                                                                                    | `STITCH-02`   |
| `<ReportExportBar />`          | `NOT IMPLEMENTED` | `useCalculator` (`use-calculator.ts`)                                       | `formatSalesPlanText` (`report-export.ts`), `trackToolEvent` (`analytics.ts`)                                        | `STITCH-02`   |
| `<ResearchContributionCard />` | `NOT IMPLEMENTED` | `useResearchContribution` (`use-research-contribution.ts`), `useSubmission` | `submitResearchContribution` (`research.ts`), `saveConfirmationContext` (`a11y.ts`), `buildFieldErrorId` (`a11y.ts`) | `STITCH-02`   |

#### 2.2.1 `/funnel` — Interactive Visualization Suite (`NOT IMPLEMENTED — AWAITING STITCH`)

| Component                     | Status                              | Hooks (`src/hooks/`)                                                         | Modules (`@/lib/visualization` & `src/lib/client/`)                                                                            | Stitch Design            |
| :---------------------------- | :---------------------------------- | :--------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- | :----------------------- |
| `<VisualizationWorkspace />`  | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`), `useCalculator`, `useScenarios` | `@/lib/visualization` (`resolveVisualizationCompatibility`, `buildAccessibleChartSummary`), `prefersReducedMotion` (`a11y.ts`) | `STITCH-02`, `STITCH-06` |
| `<VisualizationToolbar />`    | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`registry`), `trackToolEvent` (`analytics.ts`)                                                          | `STITCH-02`, `STITCH-06` |
| `<ChartTypeSelector />`       | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`registry`, `compatibility`)                                                                            | `STITCH-02`              |
| `<FunnelChart />`             | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`funnel-data`, `accessibility`)                                                                         | `STITCH-02`              |
| `<ComparisonBarChart />`      | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`comparison-data`, `accessibility`)                                                                     | `STITCH-02`              |
| `<RevenueDonutChart />`       | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`revenue-data`, `accessibility`)                                                                        | `STITCH-02`              |
| `<PictorialChart />`          | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`pictorial-data`, `accessibility`)                                                                      | `STITCH-02`              |
| `<ScenarioComparisonChart />` | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`), `useScenarios`                  | `@/lib/visualization` (`scenario-data`, `accessibility`)                                                                       | `STITCH-02`              |
| `<ConversionRadarChart />`    | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`), `useScenarios`                  | `@/lib/visualization` (`scenario-data`, `accessibility`)                                                                       | `STITCH-02`              |
| `<SensitivityLineChart />`    | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`sensitivity-data`, `accessibility`)                                                                    | `STITCH-02`              |
| `<RevenueWaterfallChart />`   | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`revenue-data`, `accessibility`)                                                                        | `STITCH-02`              |
| `<AccessibleDataTable />`     | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`buildAccessibleChartSummary` in `accessibility.ts`)                                                    | `STITCH-02`, `STITCH-06` |
| `<ChartExportMenu />`         | `NOT IMPLEMENTED — AWAITING STITCH` | `useVisualization` (`use-visualization.ts`)                                  | `@/lib/visualization` (`buildChartCsv`, `buildChartExportMetadata`, `prepareSvgExportMarkup` in `export.ts`)                   | `STITCH-02`, `STITCH-06` |

### 2.3 `/requirements` — Universal Commercial Requirement Intake

| Component                         | Status            | Hooks (`src/hooks/`)                                              | Client Modules (`src/lib/client/`)                                                                                                                                | Stitch Design |
| :-------------------------------- | :---------------- | :---------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------ |
| `<RequirementIntakeForm />`       | `NOT IMPLEMENTED` | `useRequirementForm` (`use-requirement-form.ts`), `useSubmission` | `submitRequirement` (`requirements.ts`), `saveConfirmationContext`, `buildFieldErrorId`, `buildFieldDescriptionId` (`a11y.ts`), `trackToolEvent` (`analytics.ts`) | `STITCH-03`   |
| `<DiagnosticAttachmentPreview />` | `NOT IMPLEMENTED` | `useRequirementForm` (`use-requirement-form.ts`), `useCalculator` | —                                                                                                                                                                 | `STITCH-03`   |
| `<ConsentChecklist />`            | `NOT IMPLEMENTED` | `useRequirementForm` (`use-requirement-form.ts`)                  | `buildFieldErrorId`, `buildFieldDescriptionId` (`a11y.ts`)                                                                                                        | `STITCH-03`   |

### 2.4 `/network` — Community, Contributor & Service Provider Interest

| Component                 | Status            | Hooks (`src/hooks/`)                                      | Client Modules (`src/lib/client/`)                                                                                                                               | Stitch Design |
| :------------------------ | :---------------- | :-------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------ |
| `<NetworkInterestTabs />` | `NOT IMPLEMENTED` | `useNetworkForm` (`use-network-form.ts`)                  | —                                                                                                                                                                | `STITCH-04`   |
| `<NetworkInterestForm />` | `NOT IMPLEMENTED` | `useNetworkForm` (`use-network-form.ts`), `useSubmission` | `submitNetworkInterest` (`network.ts`), `saveConfirmationContext`, `buildFieldErrorId`, `buildFieldDescriptionId` (`a11y.ts`), `trackToolEvent` (`analytics.ts`) | `STITCH-04`   |

### 2.5 `/about` — About JAS Tools & Methodology

| Component                 | Status            | Hooks (`src/hooks/`) | Client Modules (`src/lib/client/`) | Stitch Design |
| :------------------------ | :---------------- | :------------------- | :--------------------------------- | :------------ |
| `<AboutPageContent />`    | `NOT IMPLEMENTED` | —                    | `trackToolEvent` (`analytics.ts`)  | `STITCH-05`   |
| `<MethodologyOverview />` | `NOT IMPLEMENTED` | —                    | —                                  | `STITCH-05`   |

### 2.6 `/privacy` — Privacy Notice & Data Boundaries

| Component                  | Status            | Hooks (`src/hooks/`)                | Client Modules (`src/lib/client/`) | Stitch Design |
| :------------------------- | :---------------- | :---------------------------------- | :--------------------------------- | :------------ |
| `<PrivacyPolicyContent />` | `NOT IMPLEMENTED` | —                                   | —                                  | `STITCH-06`   |
| `<DeviceDataControls />`   | `NOT IMPLEMENTED` | `useCalculator` (`clearStoredData`) | —                                  | `STITCH-06`   |

### 2.7 `/terms` — Terms of Use & Planning Disclaimer

| Component               | Status            | Hooks (`src/hooks/`) | Client Modules (`src/lib/client/`) | Stitch Design |
| :---------------------- | :---------------- | :------------------- | :--------------------------------- | :------------ |
| `<TermsOfUseContent />` | `NOT IMPLEMENTED` | —                    | —                                  | `STITCH-06`   |

### 2.8 `/thank-you` — Genuine Submission Confirmation

| Component                         | Status            | Hooks (`src/hooks/`) | Client Modules (`src/lib/client/`)                                | Stitch Design |
| :-------------------------------- | :---------------- | :------------------- | :---------------------------------------------------------------- | :------------ |
| `<SubmissionConfirmationCard />`  | `NOT IMPLEMENTED` | —                    | `readConfirmationContext`, `clearConfirmationContext` (`a11y.ts`) | `STITCH-06`   |
| `<MissingConfirmationFallback />` | `NOT IMPLEMENTED` | —                    | `readConfirmationContext` (`a11y.ts`)                             | `STITCH-06`   |

---

## 3. Required Owner Deliverables Before Phase 4 UI Implementation

1. **Google Stitch Design Exports (All 6 Required):**
   - `STITCH-01`: JAS Tools Homepage (`/`)
   - `STITCH-02`: JAS Funnel Calculator (`/funnel`)
   - `STITCH-03`: Business Requirement Submission (`/requirements`)
   - `STITCH-04`: Community & Contributor Network (`/network`)
   - `STITCH-05`: About Page (`/about`)
   - `STITCH-06`: Shared Navigation, Footer & Supporting Pages (`/privacy`, `/terms`, `/thank-you`)
2. **JAS Brand Assets (`UNVERIFIED`):**
   - Exact hex codes for _Pantone Surf the Web_ blue and _Ethereal Green_ (plus semantic surface/border/text tokens).
   - Approved typography / Google Font or self-hosted font family names.
   - Official JAS Connect / JAS Tools SVG logo marks and favicon set.
