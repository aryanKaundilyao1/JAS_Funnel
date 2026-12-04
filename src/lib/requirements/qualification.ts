import type { BusinessContact, BusinessRequirement } from "@/types/requirements";

/**
 * PROPOSED — NOT PRODUCTION ACTIVATED
 *
 * This 100-point rule-based qualification model is a proposed internal triage
 * aid pending Product Owner approval. It must never be used to auto-reject
 * requirements, fabricate missing inputs, or trigger automated outreach.
 */
export const QUALIFICATION_PROPOSAL_STATUS = "PROPOSED — NOT PRODUCTION ACTIVATED" as const;

export const QUALIFICATION_WEIGHTS = {
  problemAndOutcomeClarity: 25,
  budgetClarity: 20,
  timelineUrgency: 20,
  targetMarketSpecificity: 15,
  diagnosticEvidence: 10,
  categoryAlignment: 5,
  companyContextCompleteness: 5,
} as const;

export type QualificationPriorityBand = "PRIORITY_A" | "PRIORITY_B" | "PRIORITY_C" | "LOWER";

export interface QualificationInput {
  requirement: Pick<
    BusinessRequirement,
    | "category"
    | "description"
    | "productsServices"
    | "targetCustomers"
    | "targetMarkets"
    | "budgetRange"
    | "budgetCurrency"
    | "purchaseTimeline"
    | "desiredOutcome"
    | "diagnosticSummary"
  >;
  contact?: Partial<
    Pick<BusinessContact, "companyWebsite" | "industry" | "country" | "companySize" | "designation">
  > | null;
}

export interface QualificationResult {
  proposalStatus: typeof QUALIFICATION_PROPOSAL_STATUS;
  provisionalScore: number;
  priorityBand: QualificationPriorityBand;
  knownInputs: string[];
  missingInputs: string[];
  reasons: string[];
  nextVerificationAction: string;
}

function hasNonEmptyText(value: string | null | undefined, minLength = 1): boolean {
  return typeof value === "string" && value.trim().length >= minLength;
}

function derivePriorityBand(score: number): QualificationPriorityBand {
  if (score >= 80) return "PRIORITY_A";
  if (score >= 60) return "PRIORITY_B";
  if (score >= 40) return "PRIORITY_C";
  return "LOWER";
}

const JAS_CORE_CATEGORIES: ReadonlySet<string> = new Set([
  "Customer acquisition",
  "Lead generation",
  "Qualified meeting generation",
  "Marketing services",
  "CRM and sales software",
]);

/**
 * Evaluates a commercial requirement using the proposed 100-point rubric
 * (25/20/20/15/10/5/5). Missing inputs are recorded as missing and never fabricated.
 */
export function evaluateCommercialQualification(input: QualificationInput): QualificationResult {
  const { requirement, contact } = input;
  let score = 0;
  const knownInputs: string[] = [];
  const missingInputs: string[] = [];
  const reasons: string[] = [];

  // 1. Problem & outcome clarity (25 pts)
  let clarityScore = 0;
  if (hasNonEmptyText(requirement.description, 60)) {
    clarityScore += 15;
    knownInputs.push("description");
  } else if (hasNonEmptyText(requirement.description, 20)) {
    clarityScore += 8;
    knownInputs.push("description");
    reasons.push(
      "Requirement description is brief; additional scope detail will help verification."
    );
  } else {
    missingInputs.push("description");
    reasons.push("Requirement description is missing or too short to assess scope.");
  }

  if (hasNonEmptyText(requirement.desiredOutcome, 10)) {
    clarityScore += 5;
    knownInputs.push("desiredOutcome");
  } else {
    missingInputs.push("desiredOutcome");
  }

  if (hasNonEmptyText(requirement.productsServices, 5)) {
    clarityScore += 5;
    knownInputs.push("productsServices");
  } else {
    missingInputs.push("productsServices");
  }
  score += clarityScore;

  // 2. Budget clarity (20 pts)
  if (hasNonEmptyText(requirement.budgetRange)) {
    knownInputs.push("budgetRange");
    if (hasNonEmptyText(requirement.budgetCurrency)) {
      knownInputs.push("budgetCurrency");
      score += 20;
      reasons.push("Budget range and currency are explicitly provided.");
    } else {
      missingInputs.push("budgetCurrency");
      score += 14;
      reasons.push("Budget range provided without explicit currency.");
    }
  } else {
    missingInputs.push("budgetRange");
    if (!hasNonEmptyText(requirement.budgetCurrency)) {
      missingInputs.push("budgetCurrency");
    } else {
      knownInputs.push("budgetCurrency");
    }
    reasons.push("Budget range is not specified.");
  }

  // 3. Purchase timeline urgency (20 pts)
  if (hasNonEmptyText(requirement.purchaseTimeline)) {
    knownInputs.push("purchaseTimeline");
    const timelineLower = requirement.purchaseTimeline!.trim().toLowerCase();
    if (
      timelineLower.includes("immediate") ||
      timelineLower.includes("30") ||
      timelineLower.includes("this month") ||
      timelineLower.includes("quarter") ||
      timelineLower.includes("q1") ||
      timelineLower.includes("q2") ||
      timelineLower.includes("q3") ||
      timelineLower.includes("q4") ||
      timelineLower.includes("1-3")
    ) {
      score += 20;
      reasons.push("Near-term purchase timeline indicated.");
    } else {
      score += 12;
      reasons.push("Purchase timeline provided.");
    }
  } else {
    missingInputs.push("purchaseTimeline");
    reasons.push("Purchase timeline is not specified.");
  }

  // 4. Target customer & market specificity (15 pts)
  let targetScore = 0;
  if (hasNonEmptyText(requirement.targetCustomers, 5)) {
    targetScore += 8;
    knownInputs.push("targetCustomers");
  } else {
    missingInputs.push("targetCustomers");
  }

  if (hasNonEmptyText(requirement.targetMarkets, 3)) {
    targetScore += 7;
    knownInputs.push("targetMarkets");
  } else {
    missingInputs.push("targetMarkets");
  }
  score += targetScore;

  // 5. Diagnostic / evidence attachment (10 pts)
  if (requirement.diagnosticSummary && Object.keys(requirement.diagnosticSummary).length > 0) {
    score += 10;
    knownInputs.push("diagnosticSummary");
    reasons.push("Banded diagnostic summary attached for context.");
  } else {
    missingInputs.push("diagnosticSummary");
  }

  // 6. Category alignment (5 pts)
  if (hasNonEmptyText(requirement.category)) {
    knownInputs.push("category");
    if (JAS_CORE_CATEGORIES.has(requirement.category)) {
      score += 5;
      reasons.push(`Category "${requirement.category}" aligns with core JAS commercial services.`);
    } else {
      score += 3;
      reasons.push(`Category "${requirement.category}" is a broader commercial requirement.`);
    }
  } else {
    missingInputs.push("category");
  }

  // 7. Company context completeness (5 pts)
  const companyContextFields = [
    ["companyWebsite", contact?.companyWebsite],
    ["industry", contact?.industry],
    ["companySize", contact?.companySize],
    ["designation", contact?.designation],
    ["country", contact?.country],
  ] as const;

  let presentContextCount = 0;
  for (const [fieldName, value] of companyContextFields) {
    if (hasNonEmptyText(value)) {
      knownInputs.push(fieldName);
      presentContextCount += 1;
    } else {
      missingInputs.push(fieldName);
    }
  }
  const contextScore = Math.min(5, presentContextCount);
  score += contextScore;

  const provisionalScore = Math.max(0, Math.min(100, score));
  const priorityBand = derivePriorityBand(provisionalScore);

  let nextVerificationAction =
    "Verify contact identity and confirm requirement scope with submitter.";
  if (missingInputs.includes("description")) {
    nextVerificationAction =
      "Request clearer problem description before verification (NEEDS_INFORMATION).";
  } else if (missingInputs.includes("budgetRange") || missingInputs.includes("purchaseTimeline")) {
    nextVerificationAction =
      "Confirm indicative budget range and target purchase timeline during verification.";
  } else if (priorityBand === "PRIORITY_A") {
    nextVerificationAction =
      "Proceed to identity/domain verification and mark VERIFIED if legitimate.";
  }

  return {
    proposalStatus: QUALIFICATION_PROPOSAL_STATUS,
    provisionalScore,
    priorityBand,
    knownInputs,
    missingInputs,
    reasons,
    nextVerificationAction,
  };
}
