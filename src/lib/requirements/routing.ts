import type { BusinessRequirement } from "@/types/requirements";

export const ROUTING_DESTINATIONS = [
  "JAS_SERVICE_ENQUIRY",
  "OTHER_COMMERCIAL_REQUIREMENT",
  "INSUFFICIENT_INFORMATION",
  "INVALID_OR_UNSUITABLE",
] as const;

export type RequirementRoutingDestination = (typeof ROUTING_DESTINATIONS)[number];

export interface RequirementRoutingSuggestion {
  destination: RequirementRoutingDestination;
  reasons: string[];
  category: string;
  automaticOutreachTriggered: false;
  crmWritePerformed: false;
}

const JAS_SERVICE_CATEGORIES: ReadonlySet<string> = new Set([
  "Customer acquisition",
  "Lead generation",
  "Qualified meeting generation",
  "Marketing services",
  "CRM and sales software",
]);

const UNSUITABLE_STATUSES: ReadonlySet<string> = new Set(["REJECTED", "DUPLICATE", "WITHDRAWN"]);

const SPAM_OR_TEST_PATTERNS: readonly RegExp[] = [
  /^(test|asdf|qwerty|lorem ipsum|n\/a|none)$/i,
  /(viagra|casino|crypto giveaway|click here to win)/i,
];

/**
 * Pure routing suggestion helper for internal review triage.
 * Triggers zero automatic outreach and zero external CRM writes.
 */
export function suggestRequirementRouting(
  req: Pick<
    BusinessRequirement,
    "category" | "description" | "status" | "desiredOutcome" | "productsServices"
  >
): RequirementRoutingSuggestion {
  const description = (req.description ?? "").trim();
  const category = (req.category ?? "").trim();
  const reasons: string[] = [];

  if (UNSUITABLE_STATUSES.has(req.status)) {
    reasons.push(
      `Requirement is in ${req.status} status and is not eligible for commercial routing.`
    );
    return {
      destination: "INVALID_OR_UNSUITABLE",
      reasons,
      category,
      automaticOutreachTriggered: false,
      crmWritePerformed: false,
    };
  }

  if (SPAM_OR_TEST_PATTERNS.some((pattern) => pattern.test(description))) {
    reasons.push("Description matches placeholder, test, or unsolicited spam patterns.");
    return {
      destination: "INVALID_OR_UNSUITABLE",
      reasons,
      category,
      automaticOutreachTriggered: false,
      crmWritePerformed: false,
    };
  }

  if (description.length < 20) {
    reasons.push("Requirement description is shorter than 20 characters.");
    if (!req.desiredOutcome?.trim() && !req.productsServices?.trim()) {
      reasons.push("No supporting desired outcome or products/services context provided.");
    }
    return {
      destination: "INSUFFICIENT_INFORMATION",
      reasons,
      category,
      automaticOutreachTriggered: false,
      crmWritePerformed: false,
    };
  }

  if (JAS_SERVICE_CATEGORIES.has(category)) {
    reasons.push(
      `Category "${category}" maps directly to JAS core commercial service capabilities.`
    );
    return {
      destination: "JAS_SERVICE_ENQUIRY",
      reasons,
      category,
      automaticOutreachTriggered: false,
      crmWritePerformed: false,
    };
  }

  reasons.push(
    `Category "${category || "Other commercial requirements"}" falls outside core JAS direct services and should be triaged as a broader commercial requirement.`
  );
  return {
    destination: "OTHER_COMMERCIAL_REQUIREMENT",
    reasons,
    category,
    automaticOutreachTriggered: false,
    crmWritePerformed: false,
  };
}
