import { TOOLS_REGISTRY } from "@/config/tools";
import type { ToolDefinition } from "@/types/tools";

/**
 * Returns all registered JAS Tools regardless of availability status.
 */
export function getAllTools(): readonly ToolDefinition[] {
  return TOOLS_REGISTRY;
}

/**
 * Looks up a registered tool by its stable ID (e.g. `JAS-TOOL-001`).
 */
export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS_REGISTRY.find((tool) => tool.id === id);
}

/**
 * Looks up a registered tool by its URL slug (e.g. `sales-funnel-calculator`).
 */
export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS_REGISTRY.find((tool) => tool.slug === slug);
}

/**
 * Returns only tools explicitly approved for public availability (`LIVE` or `BETA`
 * with `isPublic: true`). Tools in `INTERNAL_DEV`, `COMING_SOON`, or `ARCHIVED`
 * are excluded.
 */
export function getPublicTools(): readonly ToolDefinition[] {
  return TOOLS_REGISTRY.filter(
    (tool) => tool.isPublic && (tool.status === "LIVE" || tool.status === "BETA")
  );
}
