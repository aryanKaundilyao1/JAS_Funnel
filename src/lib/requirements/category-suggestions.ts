import type { DiagnosticCategory, SalesDiagnostic } from "@/types/calculator";
import { REQUIREMENT_CATEGORIES, type RequirementCategory } from "@/types/requirements";

export interface RequirementCategorySuggestion {
  category: RequirementCategory;
  reason: string;
  relatedDiagnosticId: string;
}

const VALID_CATEGORIES = new Set<string>(REQUIREMENT_CATEGORIES);

const CATEGORY_MAP: Partial<Record<DiagnosticCategory, RequirementCategory>> = {
  INSUFFICIENT_PROSPECT_VOLUME: "Lead generation",
  INSUFFICIENT_MEETING_VOLUME: "Qualified meeting generation",
  BOOKING_CONVERSION_GAP: "Lead generation",
  ATTENDANCE_CONVERSION_GAP: "Qualified meeting generation",
  QUALIFICATION_CONVERSION_GAP: "Customer acquisition",
  OPPORTUNITY_WIN_RATE_GAP: "Business consulting",
  LOW_DEAL_VALUE_RELATIVE_TO_TARGET: "Customer acquisition",
  CAPACITY_CONSTRAINT: "Recruitment",
  SALES_CYCLE_TIMING_RISK: "Business consulting",
};

/**
 * Maps diagnostic findings to valid RequirementCategory suggestions.
 * Suggestions are advisory only and never auto-select or force submission.
 */
export function suggestRequirementCategories(
  diagnostics: SalesDiagnostic[]
): RequirementCategorySuggestion[] {
  const seenCategories = new Set<RequirementCategory>();
  const suggestions: RequirementCategorySuggestion[] = [];

  for (const diagnostic of diagnostics) {
    const candidate = diagnostic.suggestedRequirementCategory ?? CATEGORY_MAP[diagnostic.category];

    if (!candidate || !VALID_CATEGORIES.has(candidate)) {
      continue;
    }

    if (seenCategories.has(candidate)) {
      continue;
    }

    seenCategories.add(candidate);
    suggestions.push({
      category: candidate,
      reason: diagnostic.title,
      relatedDiagnosticId: diagnostic.id,
    });
  }

  return suggestions;
}
