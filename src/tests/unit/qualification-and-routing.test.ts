import { describe, expect, it } from "vitest";
import {
  evaluateCommercialQualification,
  QUALIFICATION_PROPOSAL_STATUS,
  QUALIFICATION_WEIGHTS,
} from "@/lib/requirements/qualification";
import { suggestRequirementRouting } from "@/lib/requirements/routing";

describe("Proposed commercial qualification scoring", () => {
  it("keeps weights summing to 100 and marks output as PROPOSED — NOT PRODUCTION ACTIVATED", () => {
    const totalWeight = Object.values(QUALIFICATION_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(totalWeight).toBe(100);
    expect(QUALIFICATION_PROPOSAL_STATUS).toBe("PROPOSED — NOT PRODUCTION ACTIVATED");
  });

  it("scores complete high-clarity requirement as PRIORITY_A (80–100)", () => {
    const result = evaluateCommercialQualification({
      requirement: {
        category: "Qualified meeting generation",
        description:
          "We need 20 qualified enterprise sales meetings per month across UK fintech buyers with our outbound SDR team.",
        productsServices: "B2B treasury automation SaaS",
        targetCustomers: "Mid-market CFOs and Heads of Treasury",
        targetMarkets: "United Kingdom and Ireland",
        budgetRange: "$5,000 - $15,000 / month",
        budgetCurrency: "USD",
        purchaseTimeline: "Immediate (within 30 days)",
        desiredOutcome: "Add 20 qualified pipeline meetings per month",
        diagnosticSummary: { revenueGapBand: "100k-250k", primaryBottleneck: "MEETING_VOLUME" },
      },
      contact: {
        companyWebsite: "https://example.com",
        industry: "Fintech",
        companySize: "51-200",
        designation: "VP Sales",
        country: "UK",
      },
    });

    expect(result.proposalStatus).toBe("PROPOSED — NOT PRODUCTION ACTIVATED");
    expect(result.provisionalScore).toBe(100);
    expect(result.priorityBand).toBe("PRIORITY_A");
    expect(result.missingInputs).toEqual([]);
  });

  it("never fabricates missing inputs and assigns LOWER (<40) when details are sparse", () => {
    const result = evaluateCommercialQualification({
      requirement: {
        category: "Other commercial requirements",
        description: "Need help with growth",
        productsServices: null,
        targetCustomers: null,
        targetMarkets: null,
        budgetRange: null,
        budgetCurrency: null,
        purchaseTimeline: null,
        desiredOutcome: null,
        diagnosticSummary: null,
      },
      contact: null,
    });

    expect(result.provisionalScore).toBeLessThan(40);
    expect(result.priorityBand).toBe("LOWER");
    expect(result.missingInputs).toContain("budgetRange");
    expect(result.missingInputs).toContain("purchaseTimeline");
    expect(result.missingInputs).toContain("diagnosticSummary");
  });
});

describe("Requirement routing suggestions", () => {
  it("routes core JAS categories to JAS_SERVICE_ENQUIRY with zero outreach or CRM writes", () => {
    const suggestion = suggestRequirementRouting({
      category: "Lead generation",
      description: "Looking for outbound B2B lead generation support for our SaaS sales team.",
      status: "PENDING_VERIFICATION",
      desiredOutcome: "More qualified leads",
      productsServices: "B2B SaaS",
    });

    expect(suggestion.destination).toBe("JAS_SERVICE_ENQUIRY");
    expect(suggestion.automaticOutreachTriggered).toBe(false);
    expect(suggestion.crmWritePerformed).toBe(false);
  });

  it("routes non-core commercial categories to OTHER_COMMERCIAL_REQUIREMENT", () => {
    const suggestion = suggestRequirementRouting({
      category: "Recruitment",
      description: "Hiring two senior backend engineers in Bangalore for Q3 product delivery.",
      status: "VERIFIED",
      desiredOutcome: "Hire 2 engineers",
      productsServices: "Enterprise software",
    });

    expect(suggestion.destination).toBe("OTHER_COMMERCIAL_REQUIREMENT");
    expect(suggestion.automaticOutreachTriggered).toBe(false);
    expect(suggestion.crmWritePerformed).toBe(false);
  });

  it("flags short descriptions as INSUFFICIENT_INFORMATION", () => {
    const suggestion = suggestRequirementRouting({
      category: "Marketing services",
      description: "Need marketing",
      status: "PENDING_VERIFICATION",
      desiredOutcome: null,
      productsServices: null,
    });

    expect(suggestion.destination).toBe("INSUFFICIENT_INFORMATION");
  });

  it("flags rejected/spam/duplicate records as INVALID_OR_UNSUITABLE", () => {
    const byStatus = suggestRequirementRouting({
      category: "Lead generation",
      description: "Valid looking description of sufficient length for testing.",
      status: "DUPLICATE",
      desiredOutcome: null,
      productsServices: null,
    });
    expect(byStatus.destination).toBe("INVALID_OR_UNSUITABLE");

    const bySpam = suggestRequirementRouting({
      category: "Lead generation",
      description: "test",
      status: "PENDING_VERIFICATION",
      desiredOutcome: null,
      productsServices: null,
    });
    expect(bySpam.destination).toBe("INVALID_OR_UNSUITABLE");
  });
});
