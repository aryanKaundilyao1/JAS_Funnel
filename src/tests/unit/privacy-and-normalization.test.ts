import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { generateActionPlan } from "@/lib/calculator/action-plan";
import { generateDiagnostics } from "@/lib/calculator/diagnostics";
import { analyzeSalesCycle } from "@/lib/calculator/sales-cycle";
import { generateSafeDiagnosticSummary } from "@/lib/requirements/diagnostic-summary";
import { normalizeResearchContribution } from "@/lib/research/normalization";
import { researchContributionSchema } from "@/lib/validation/research";
import type { CalculatorInput, CalculatorResult, CapacityResult } from "@/types/calculator";

const SAMPLE_INPUT: CalculatorInput = {
  currency: "INR",
  planningPeriod: "quarterly",
  revenueMeasurement: "booked_arr",
  mode: "gap",
  targetRevenue: 987_654,
  currentExpectedRevenue: 123_456,
  averageDealValue: 43_210,
  assumptions: {
    contactToBookingRate: 8,
    meetingAttendanceRate: 75,
    qualificationRate: 35,
    opportunityWinRate: 20,
  },
  businessContext: {
    industry: "B2B SaaS",
    country: "India",
    companySize: "11-50",
    salesTeamSize: 4,
    salesCycleDays: 110,
  },
};

const SAMPLE_RESULT: CalculatorResult = {
  status: "VALID",
  mode: "gap",
  currency: "INR",
  planningPeriod: "quarterly",
  targetRevenue: 987_654,
  currentExpectedRevenue: 123_456,
  revenueGap: 864_198,
  relevantRevenue: 864_198,
  attainmentPercentage: 12.5,
  nominalQualifiedPipelineValue: 4_320_990,
  overallConversionRate: 0.42,
  requiredFunnel: {
    wonDeals: 20,
    qualifiedOpportunities: 100,
    attendedMeetings: 286,
    bookedMeetings: 382,
    prospects: 4775,
  },
  stages: [],
  diagnostics: [],
  planningDisclaimer: "Planning estimate only.",
};

const SAMPLE_CAPACITY: CapacityResult = {
  teamSize: 4,
  prospectsPerRep: 1194,
  bookedMeetingsPerRep: 96,
  attendedMeetingsPerRep: 72,
  qualifiedOpportunitiesPerRep: 25,
  reportedCapacityPerRep: null,
  additionalCapacityNeeded: null,
  requiredTeamSizeAtSuppliedProductivity: null,
  status: "UNAVAILABLE",
};

describe("Privacy-Safe Diagnostic Summary & Research Normalization", () => {
  it("generates strictly allowlisted SafeDiagnosticSummary with no exact financials or PII", () => {
    const salesCycle = analyzeSalesCycle(SAMPLE_INPUT);
    const diagnostics = generateDiagnostics({
      input: SAMPLE_INPUT,
      result: SAMPLE_RESULT,
      comparison: [],
      capacity: SAMPLE_CAPACITY,
      salesCycle,
    });
    const actionPlan = generateActionPlan(diagnostics, SAMPLE_RESULT);

    const summary = generateSafeDiagnosticSummary({
      input: SAMPLE_INPUT,
      result: SAMPLE_RESULT,
      diagnostics,
      actionPlan,
    });

    const allowedKeys = new Set([
      "toolId",
      "calculationVersion",
      "reportingPeriod",
      "currency",
      "selectedMode",
      "bottleneckCategories",
      "revenueGapBand",
      "meetingRequirementBand",
      "dealValueBand",
      "selectedActionTitles",
    ]);

    expect(Object.keys(summary).every((k) => allowedKeys.has(k))).toBe(true);
    expect(summary.currency).toBe("INR");
    expect(summary.reportingPeriod).toBe("quarterly");
    expect(summary.selectedMode).toBe("gap");

    const serialized = JSON.stringify(summary);
    // Must not leak exact financial numbers or raw funnel counts
    expect(serialized).not.toContain("987654");
    expect(serialized).not.toContain("123456");
    expect(serialized).not.toContain("864198");
    expect(serialized).not.toContain("43210");
    expect(serialized).not.toContain("4775");
    expect(serialized).not.toContain("382");
  });

  it("normalizes research contribution into valid bands preserving currency label", () => {
    const salesCycle = analyzeSalesCycle(SAMPLE_INPUT);
    const diagnostics = generateDiagnostics({
      input: SAMPLE_INPUT,
      result: SAMPLE_RESULT,
      comparison: [],
      capacity: SAMPLE_CAPACITY,
      salesCycle,
    });

    const contribution = normalizeResearchContribution({
      input: SAMPLE_INPUT,
      result: SAMPLE_RESULT,
      diagnostics,
      noticeVersion: "2026-01",
    });

    expect(() => researchContributionSchema.parse(contribution)).not.toThrow();
    expect(contribution.dealValueBand).toContain("INR");
    expect(contribution.revenueGapBand).toContain("INR");
    expect(contribution.qualificationRateBand).toBe("30%-50%");
    expect(contribution.winRateBand).toBe("15%-30%");
    expect(contribution.salesTeamSizeBand).toBe("3-5");
  });

  it("keeps all 7 pure TS modules free of React, DOM, storage, DB, or HTTP imports", () => {
    const modulePaths = [
      "src/lib/calculator/sales-cycle.ts",
      "src/lib/calculator/scenarios.ts",
      "src/lib/calculator/diagnostics.ts",
      "src/lib/calculator/action-plan.ts",
      "src/lib/requirements/category-suggestions.ts",
      "src/lib/requirements/diagnostic-summary.ts",
      "src/lib/research/normalization.ts",
    ];

    const forbiddenPatterns = [
      /from\s+["']react["']/,
      /from\s+["']next\//,
      /from\s+["']@\/lib\/db/,
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /\bwindow\b/,
      /\bdocument\b/,
      /\bfetch\(/,
      /Math\.random\(/,
    ];

    for (const relPath of modulePaths) {
      const content = readFileSync(resolve(process.cwd(), relPath), "utf8");
      for (const pattern of forbiddenPatterns) {
        expect(content).not.toMatch(pattern);
      }
    }
  });
});
