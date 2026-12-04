import type { ToolDefinition } from "@/types/tools";

/**
 * Central registry of JAS Tools.
 *
 * ## Adding Future Tools Without Modifying Shared Architecture
 *
 * Future tools in the JAS Tools portfolio — such as:
 * - **JAS RFQ** (`JAS-TOOL-002`, category: `PROCUREMENT_AND_RFQ`)
 * - **Lead Generation Cost Planner** (`JAS-TOOL-003`, category: `LEAD_GENERATION`)
 * - **Software RFP Generator** (`JAS-TOOL-004`, category: `RFP_AND_PROPOSALS`)
 * - **Outsourcing Calculator** (`JAS-TOOL-005`, category: `OUTSOURCING_AND_OPERATIONS`)
 *
 * can be onboarded without changing the shared root layout, registry helpers
 * (`src/lib/tools/registry.ts`), or the universal requirement intake pipeline:
 *
 * 1. Append a new `ToolDefinition` entry to `TOOLS_REGISTRY` below with a unique
 *    `id`, `slug`, and `canonicalRoute`.
 * 2. Set `status: "INTERNAL_DEV"` and `isPublic: false` while under development;
 *    flip to `"LIVE"` and `isPublic: true` only after owner release approval.
 * 3. Create the tool's dedicated route under `src/app/<canonicalRoute>/page.tsx`
 *    and pure calculation/domain logic under `src/lib/<tool>/`.
 * 4. Pass `sourceToolId` and `toolVersion` into the shared requirement intake
 *    flow (`POST /api/requirements`) when `requirementIntakeEnabled` is `true`.
 *
 * Note: Only `JAS-TOOL-001` (JAS Funnel) is registered here in Phase 1.
 */
export const TOOLS_REGISTRY: readonly ToolDefinition[] = [
  {
    id: "JAS-TOOL-001",
    slug: "sales-funnel-calculator",
    canonicalRoute: "/funnel",
    legacyRoutes: ["/sales-funnel-calculator"],
    name: "JAS Funnel",
    tagline: "Know your gap. Plan your growth.",
    description:
      "B2B sales funnel diagnostic and revenue gap planner. Models lead, qualification, and win-rate targets in the browser without requiring login.",
    version: "0.1.0",
    // Remains INTERNAL_DEV and non-public until owner-approved Stitch UI and release sign-off.
    status: "INTERNAL_DEV",
    isPublic: false,
    category: "SALES_AND_REVENUE",
    capabilities: [
      "BROWSER_ONLY_CALCULATION",
      "PRINT_EXPORT",
      "REQUIREMENT_INTAKE",
      "RESEARCH_CONTRIBUTION",
      "DIAGNOSTIC_PREVIEW",
    ],
    requirementIntakeEnabled: true,
    privacyNoticeVersion: "2026-12-v1",
    metadata: {
      keywords: [
        "B2B sales funnel calculator",
        "revenue gap planner",
        "pipeline diagnostic",
        "JAS Tools",
      ],
      owner: "JAS Connect",
    },
  },
] as const;
