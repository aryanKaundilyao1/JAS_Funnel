/**
 * Core type definitions for the JAS Tools registry (`JAS-TOOL-001` and future tools).
 *
 * Aligns with Section 8 of the Phase 1 specification and `docs/02-architecture/DATABASE_SCHEMA.md`.
 */

/**
 * Lifecycle and public availability status of a JAS Tool.
 *
 * - `INTERNAL_DEV`: In active engineering; not publicly available until release approved.
 * - `COMING_SOON`: Listed as upcoming in the directory, not yet interactive.
 * - `BETA`: Publicly accessible preview pending full release.
 * - `LIVE`: Approved and publicly available.
 * - `ARCHIVED`: Retired from active use.
 */
export type ToolAvailabilityStatus = "INTERNAL_DEV" | "COMING_SOON" | "BETA" | "LIVE" | "ARCHIVED";

/**
 * Functional domain category for grouping tools in the JAS Tools portfolio.
 */
export type ToolCategory =
  | "SALES_AND_REVENUE"
  | "PROCUREMENT_AND_RFQ"
  | "LEAD_GENERATION"
  | "RFP_AND_PROPOSALS"
  | "OUTSOURCING_AND_OPERATIONS"
  | "GENERAL";

/**
 * Discrete capabilities a tool can declare for shared UI, export, and intake wiring.
 */
export type ToolCapability =
  | "BROWSER_ONLY_CALCULATION"
  | "PRINT_EXPORT"
  | "REQUIREMENT_INTAKE"
  | "RESEARCH_CONTRIBUTION"
  | "DIAGNOSTIC_PREVIEW";

/**
 * Canonical metadata contract for registering a tool in `src/config/tools.ts`.
 */
export interface ToolDefinition {
  /** Stable tool identifier (e.g. `JAS-TOOL-001`). */
  readonly id: string;
  /** URL-safe descriptive slug (e.g. `sales-funnel-calculator`). */
  readonly slug: string;
  /** Canonical App Router path for the tool (e.g. `/funnel`). */
  readonly canonicalRoute: string;
  /** Optional legacy or alias routes that redirect to `canonicalRoute`. */
  readonly legacyRoutes?: readonly string[];
  /** Display name (e.g. `JAS Funnel`). */
  readonly name: string;
  /** Short product tagline. */
  readonly tagline: string;
  /** Concise summary of what the tool helps B2B teams do. */
  readonly description: string;
  /** Semantic version of the tool implementation. */
  readonly version: string;
  /** Current lifecycle / release status. */
  readonly status: ToolAvailabilityStatus;
  /** Explicit gate controlling whether the tool is exposed as publicly available. */
  readonly isPublic: boolean;
  /** Portfolio category. */
  readonly category: ToolCategory;
  /** Declared capabilities supported by this tool. */
  readonly capabilities: readonly ToolCapability[];
  /** Whether the shared requirement intake pipeline (`/requirements`) accepts `sourceToolId` from this tool. */
  readonly requirementIntakeEnabled: boolean;
  /** Optional privacy/consent notice version associated with this tool. */
  readonly privacyNoticeVersion?: string;
  /** Optional non-sensitive metadata for SEO and ownership tracking. */
  readonly metadata?: {
    readonly keywords?: readonly string[];
    readonly owner?: string;
  };
}
