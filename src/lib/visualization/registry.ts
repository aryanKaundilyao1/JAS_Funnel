import type { AnalysisSection, VisualizationDefinition } from "@/types/visualization";

export const VISUALIZATION_REGISTRY: readonly VisualizationDefinition[] = [
  {
    id: "required-funnel-stage",
    displayName: "Required Sales Funnel",
    chartType: "funnel",
    description:
      "Stage-by-stage reverse-engineered activity funnel from prospects to won deals with conversion rates and width scaling disclosure.",
    analysisSection: "REQUIRED_FUNNEL",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["vertical"],
    supportedSettings: ["showLabels", "showConversions", "showComparison"],
    availabilityRequirements: [
      "Target revenue >= 0",
      "Average deal value > 0 and all conversion rates > 0 when required revenue > 0",
    ],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Ordered funnel stages showing required counts, stage-to-stage conversion rates, and optional confirmed current activity.",
    isMvpCore: true,
  },
  {
    id: "required-funnel-pictorial",
    displayName: "Required Funnel Pictorial Scale",
    chartType: "pictorial",
    description:
      "Bounded unit-scaled icon grid representing required funnel volume without rendering unbounded DOM icons.",
    analysisSection: "REQUIRED_FUNNEL",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["horizontal"],
    supportedSettings: ["showLabels"],
    availabilityRequirements: [
      "Target revenue >= 0",
      "Valid funnel calculation for the selected mode",
    ],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Scaled icon series with explicit unit-per-icon disclosures for each funnel stage.",
    isMvpCore: false,
  },
  {
    id: "revenue-progress-donut",
    displayName: "Revenue Target Progress",
    chartType: "donut",
    description:
      "Circular attainment breakdown showing current expected revenue, remaining gap, and any surplus above target.",
    analysisSection: "REVENUE_PROGRESS",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["vertical"],
    supportedSettings: ["showLabels"],
    availabilityRequirements: ["Non-negative target and current expected revenue"],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Donut chart summarizing target revenue, expected revenue, remaining gap, and attainment percentage.",
    isMvpCore: true,
  },
  {
    id: "revenue-progress-waterfall",
    displayName: "Revenue Bridge Waterfall",
    chartType: "revenue_waterfall",
    description:
      "Stepwise revenue bridge from current expected revenue through remaining gap or modeled scenario estimate to target.",
    analysisSection: "REVENUE_PROGRESS",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["vertical"],
    supportedSettings: ["showLabels", "scenarioSelector"],
    availabilityRequirements: ["Non-negative target and current expected revenue"],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Waterfall bridge distinguishing current expected revenue, remaining gap, surplus, and modeled scenario estimates.",
    isMvpCore: false,
  },
  {
    id: "current-vs-required-grouped",
    displayName: "Current vs. Required Activity (Grouped)",
    chartType: "grouped_bar",
    description:
      "Side-by-side comparison of confirmed current activity against required funnel counts across all five stages.",
    analysisSection: "CURRENT_VS_REQUIRED",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["vertical", "horizontal"],
    supportedSettings: ["orientation", "showLabels", "showComparison"],
    availabilityRequirements: [
      "Confirmed comparable current activity counts (currentComparisonConfirmed === true)",
    ],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Grouped bar chart comparing confirmed current activity with required volume per funnel stage.",
    isMvpCore: true,
  },
  {
    id: "current-vs-required-horizontal",
    displayName: "Current vs. Required Activity (Horizontal)",
    chartType: "horizontal_bar",
    description:
      "Horizontal stage comparison emphasizing additional activity needed when current counts are confirmed.",
    analysisSection: "CURRENT_VS_REQUIRED",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["horizontal"],
    supportedSettings: ["showLabels", "showComparison"],
    availabilityRequirements: [
      "Confirmed comparable current activity counts (currentComparisonConfirmed === true)",
    ],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Horizontal bar chart comparing confirmed current activity against required targets and shortfall.",
    isMvpCore: false,
  },
  {
    id: "scenario-comparison-bar",
    displayName: "Scenario Activity Comparison",
    chartType: "scenario_bar",
    description:
      "Compares required funnel activity and booked-meeting reductions across baseline and modeled scenarios.",
    analysisSection: "SCENARIO_COMPARISON",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["vertical", "horizontal"],
    supportedSettings: ["orientation", "showLabels", "scenarioSelector"],
    availabilityRequirements: ["At least one scenario comparison result"],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Bar chart comparing required funnel counts and meeting deltas across modeled scenarios.",
    isMvpCore: true,
  },
  {
    id: "conversion-sensitivity-line",
    displayName: "Conversion & Deal Value Sensitivity",
    chartType: "sensitivity_line",
    description:
      "Shows how required funnel activity changes as a single conversion rate or deal value varies while all other assumptions stay fixed.",
    analysisSection: "CONVERSION_SENSITIVITY",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["vertical"],
    supportedSettings: ["showLabels"],
    availabilityRequirements: ["Valid baseline funnel calculation or targetRevenue === 0"],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Line chart showing sensitivity of required prospects and meetings to a single input variable.",
    isMvpCore: false,
  },
  {
    id: "conversion-radar-profile",
    displayName: "Conditional Conversion Rate Profile",
    chartType: "conversion_radar",
    description:
      "Radar profile of the four conditional stage-to-stage conversion assumptions, optionally overlaid with a comparison scenario.",
    analysisSection: "SALES_ECONOMICS",
    compatibleModes: ["total", "gap"],
    supportedOrientations: ["vertical"],
    supportedSettings: ["showLabels", "scenarioSelector"],
    availabilityRequirements: ["Valid conversion rate assumptions (0-100%)"],
    exportCapabilities: ["svg", "png", "csv", "print"],
    accessibilitySummary:
      "Radar chart of conditional conversion rates with optional scenario overlay and zero invented benchmarks.",
    isMvpCore: false,
  },
] as const;

export function getAllVisualizations(): VisualizationDefinition[] {
  return [...VISUALIZATION_REGISTRY];
}

export function getVisualizationById(id: string): VisualizationDefinition | undefined {
  return VISUALIZATION_REGISTRY.find((item) => item.id === id);
}

export function getVisualizationsBySection(section: AnalysisSection): VisualizationDefinition[] {
  return VISUALIZATION_REGISTRY.filter((item) => item.analysisSection === section);
}
