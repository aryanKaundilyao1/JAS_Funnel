import { describe, expect, it } from "vitest";
import { getAllTools, getPublicTools, getToolById, getToolBySlug } from "@/lib/tools/registry";

describe("Tool Registry", () => {
  it("returns all registered tools including JAS-TOOL-001", () => {
    const tools = getAllTools();
    expect(tools.length).toBeGreaterThanOrEqual(1);
    expect(tools.some((tool) => tool.id === "JAS-TOOL-001")).toBe(true);
  });

  it("finds JAS-TOOL-001 by id with expected Phase 1 metadata", () => {
    const tool = getToolById("JAS-TOOL-001");
    expect(tool).toBeDefined();
    expect(tool?.slug).toBe("sales-funnel-calculator");
    expect(tool?.canonicalRoute).toBe("/funnel");
    expect(tool?.status).toBe("INTERNAL_DEV");
    expect(tool?.isPublic).toBe(false);
    expect(tool?.requirementIntakeEnabled).toBe(true);
  });

  it("finds JAS-TOOL-001 by slug", () => {
    const tool = getToolBySlug("sales-funnel-calculator");
    expect(tool?.id).toBe("JAS-TOOL-001");
  });

  it("returns undefined for unknown tool ids and slugs", () => {
    expect(getToolById("JAS-TOOL-999")).toBeUndefined();
    expect(getToolBySlug("non-existent-tool")).toBeUndefined();
  });

  it("returns empty public tools list while JAS-TOOL-001 is INTERNAL_DEV", () => {
    const publicTools = getPublicTools();
    expect(publicTools).toEqual([]);
  });
});
