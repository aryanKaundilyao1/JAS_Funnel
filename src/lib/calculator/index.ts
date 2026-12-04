/**
 * Public browser-safe entry point for the JAS Funnel Calculation & Sales
 * Intelligence Engine (`JAS-TOOL-001`).
 *
 * Strictly pure TypeScript: zero database, network, DOM, React, or secret
 * dependencies. Safe to import directly in client components.
 */

export * from "./constants";
export * from "./errors";
export * from "./conversions";
export * from "./revenue";
export * from "./funnel";
export * from "./historical";
export * from "./comparison";
export * from "./economics";
export * from "./capacity";
export * from "./sales-cycle";
export * from "./scenarios";
export * from "./diagnostics";
export * from "./action-plan";
export * from "./formatters";
export * from "./engine";

export {
  suggestRequirementCategories,
  type RequirementCategorySuggestion,
} from "../requirements/category-suggestions";
export {
  generateSafeDiagnosticSummary,
  type SafeDiagnosticSummary,
} from "../requirements/diagnostic-summary";
export { normalizeResearchContribution } from "../research/normalization";

export type * from "@/types/calculator";
