import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { analyzeFunnel } from "@/lib/calculator";
import type { CalculatorInput, FunnelCounts } from "@/types/calculator";

const SECTION_11_INPUT: CalculatorInput = {
  currency: "USD",
  planningPeriod: "quarterly",
  revenueMeasurement: "closed_won",
  mode: "gap",
  targetRevenue: 100_000,
  currentExpectedRevenue: 40_000,
  averageDealValue: 10_000,
  assumptions: {
    contactToBookingRate: 10,
    meetingAttendanceRate: 80,
    qualificationRate: 25,
    opportunityWinRate: 20,
  },
};

function getAllTsFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getAllTsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".ts")) {
      files.push(fullPath);
    }
  }
  return files;
}

function expectFunnelLessOrEqual(a: FunnelCounts, b: FunnelCounts): void {
  expect(a.wonDeals).toBeLessThanOrEqual(b.wonDeals);
  expect(a.qualifiedOpportunities).toBeLessThanOrEqual(b.qualifiedOpportunities);
  expect(a.attendedMeetings).toBeLessThanOrEqual(b.attendedMeetings);
  expect(a.bookedMeetings).toBeLessThanOrEqual(b.bookedMeetings);
  expect(a.prospects).toBeLessThanOrEqual(b.prospects);
}

describe("analyzeFunnel end-to-end engine", () => {
  it("computes the complete Section 11 reference analysis deterministically", () => {
    const first = analyzeFunnel(SECTION_11_INPUT);
    const second = analyzeFunnel(SECTION_11_INPUT);

    expect(first).toEqual(second);

    // Revenue summary
    expect(first.revenueSummary).toEqual({
      targetRevenue: 100_000,
      currentExpectedRevenue: 40_000,
      revenueGap: 60_000,
      revenueSurplus: 0,
      attainmentPercentage: 40,
      attainmentStatus: "AVAILABLE",
      requiredTotalDeals: 10,
      additionalDealsRequired: 6,
    });

    // Total target mode
    expect(first.totalTarget.status).toBe("VALID");
    expect(first.totalTarget.overallConversionRate).toBe(0.4);
    expect(first.totalTarget.nominalQualifiedPipelineValue).toBe(500_000);
    expect(first.totalTarget.requiredFunnel).toEqual({
      wonDeals: 10,
      qualifiedOpportunities: 50,
      attendedMeetings: 200,
      bookedMeetings: 250,
      prospects: 2500,
    });

    // Incremental gap mode
    expect(first.incrementalGap.status).toBe("VALID");
    expect(first.incrementalGap.overallConversionRate).toBe(0.4);
    expect(first.incrementalGap.nominalQualifiedPipelineValue).toBe(300_000);
    expect(first.incrementalGap.requiredFunnel).toEqual({
      wonDeals: 6,
      qualifiedOpportunities: 30,
      attendedMeetings: 120,
      bookedMeetings: 150,
      prospects: 1500,
    });

    // Economics, capacity, sales cycle, diagnostics, action plan
    expect(first.economics.currency).toBe("USD");
    expect(first.economics.nominalPipelineCoverage.status).toBe("AVAILABLE");
    expect(first.economics.nominalPipelineCoverage.value).toBe(5);
    expect(first.capacity.status).toBe("UNAVAILABLE");
    expect(first.salesCycle.status).toBe("UNAVAILABLE");
    expect(first.salesCycle.planningHorizonDays).toBe(90);
    expect(first.diagnostics.length).toBeGreaterThan(0);
    expect(first.actionPlan.length).toBeGreaterThan(0);
    expect(first.actionPlan.map((item) => item.priority)).toEqual(
      first.actionPlan.map((_, idx) => idx + 1)
    );
  });

  it("switches primary downstream analysis between mode: 'gap' and mode: 'total'", () => {
    const richInput: CalculatorInput = {
      ...SECTION_11_INPUT,
      economics: {
        acquisitionSpend: 30_000,
        grossMarginRate: 70,
      },
      businessContext: {
        salesTeamSize: 2,
        salesCycleDays: 120,
        repCapacityPerPeriod: 60,
        currentComparisonConfirmed: true,
      },
      currentActivity: {
        prospects: 1000,
        bookedMeetings: 100,
      },
    };

    const gapAnalysis = analyzeFunnel({ ...richInput, mode: "gap" });
    const totalAnalysis = analyzeFunnel({ ...richInput, mode: "total" });

    // Both mode results remain identical regardless of selected primary mode
    expect(gapAnalysis.totalTarget).toEqual(totalAnalysis.totalTarget);
    expect(gapAnalysis.incrementalGap).toEqual(totalAnalysis.incrementalGap);

    // Primary downstream modules reflect the selected mode
    expect(gapAnalysis.capacity.bookedMeetingsPerRep).toBe(75); // 150 / 2
    expect(totalAnalysis.capacity.bookedMeetingsPerRep).toBe(125); // 250 / 2

    expect(gapAnalysis.economics.cac.value).toBe(5000); // 30_000 / 6
    expect(totalAnalysis.economics.cac.value).toBe(3000); // 30_000 / 10

    const gapBooked = gapAnalysis.comparison.find((c) => c.stage === "bookedMeetings");
    const totalBooked = totalAnalysis.comparison.find((c) => c.stage === "bookedMeetings");
    expect(gapBooked?.required).toBe(150);
    expect(gapBooked?.additionalNeeded).toBe(50);
    expect(totalBooked?.required).toBe(250);
    expect(totalBooked?.additionalNeeded).toBe(150);

    expect(gapAnalysis.salesCycle.exceedsHorizon).toBe(true);
    expect(totalAnalysis.salesCycle.exceedsHorizon).toBe(true);
  });

  it("enforces privacy & client-safety: zero server, DB, fetch, or localStorage imports in pure libs", () => {
    const root = resolve(process.cwd(), "src/lib");
    const pureFiles = [
      ...getAllTsFiles(join(root, "calculator")),
      join(root, "requirements", "category-suggestions.ts"),
      join(root, "requirements", "diagnostic-summary.ts"),
      join(root, "research", "normalization.ts"),
    ];

    // Also walk all relative/aliased non-type imports reachable from src/lib/calculator/index.ts
    const visited = new Set<string>();
    const queue = [join(root, "calculator", "index.ts")];
    const importRegex = /(?:import|export)\s+(?!type\b)[^"']*from\s+["']([^"']+)["']/g;

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current) || !existsSync(current)) continue;
      visited.add(current);

      const content = readFileSync(current, "utf8");
      for (const match of content.matchAll(importRegex)) {
        const spec = match[1];
        if (!spec) continue;
        let resolvedBase: string | null = null;
        if (spec.startsWith(".")) {
          resolvedBase = resolve(dirname(current), spec);
        } else if (spec.startsWith("@/")) {
          resolvedBase = resolve(process.cwd(), "src", spec.slice(2));
        }
        if (!resolvedBase) continue;
        const candidates = [
          `${resolvedBase}.ts`,
          `${resolvedBase}.tsx`,
          join(resolvedBase, "index.ts"),
        ];
        const target = candidates.find((c) => existsSync(c));
        if (target && !visited.has(target)) {
          queue.push(target);
        }
      }
    }

    const filesToCheck = Array.from(new Set([...pureFiles, ...visited]));
    expect(filesToCheck.length).toBeGreaterThan(0);

    const serverOnlyModules = [
      join(root, "requirements", "repository.ts"),
      join(root, "requirements", "service.ts"),
      join(root, "research", "service.ts"),
    ];
    for (const serverFile of serverOnlyModules) {
      expect(visited.has(serverFile)).toBe(false);
    }

    const forbiddenPatterns = [
      /\bpg\b/,
      /drizzle-orm/,
      /@\/lib\/database/,
      /\bgetServerEnv\b/,
      /\bfetch\s*\(/,
      /\blocalStorage\b/,
    ];

    for (const filePath of filesToCheck) {
      const content = readFileSync(filePath, "utf8");
      for (const pattern of forbiddenPatterns) {
        expect(pattern.test(content), `Forbidden pattern ${pattern} found in ${filePath}`).toBe(
          false
        );
      }
    }
  });

  it("satisfies mathematical monotonicity and zero-revenue invariants", () => {
    const base = analyzeFunnel(SECTION_11_INPUT);

    // 1. Increasing a valid conversion rate never increases reverse-planned activity
    const higherConversion = analyzeFunnel({
      ...SECTION_11_INPUT,
      assumptions: {
        ...SECTION_11_INPUT.assumptions,
        qualificationRate: 35,
      },
    });
    expectFunnelLessOrEqual(
      higherConversion.totalTarget.requiredFunnel,
      base.totalTarget.requiredFunnel
    );
    expectFunnelLessOrEqual(
      higherConversion.incrementalGap.requiredFunnel,
      base.incrementalGap.requiredFunnel
    );

    // 2. Increasing deal value never increases required deals
    const higherDealValue = analyzeFunnel({
      ...SECTION_11_INPUT,
      averageDealValue: 15_000,
    });
    expect(higherDealValue.totalTarget.requiredFunnel.wonDeals).toBeLessThanOrEqual(
      base.totalTarget.requiredFunnel.wonDeals
    );
    expect(higherDealValue.incrementalGap.requiredFunnel.wonDeals).toBeLessThanOrEqual(
      base.incrementalGap.requiredFunnel.wonDeals
    );

    // 3. Reducing positive revenue never increases required funnel
    const lowerTarget = analyzeFunnel({
      ...SECTION_11_INPUT,
      targetRevenue: 80_000,
    });
    expectFunnelLessOrEqual(
      lowerTarget.totalTarget.requiredFunnel,
      base.totalTarget.requiredFunnel
    );
    expectFunnelLessOrEqual(
      lowerTarget.incrementalGap.requiredFunnel,
      base.incrementalGap.requiredFunnel
    );

    // 4. Zero revenue produces zero activity across all stages
    const zeroRevenue = analyzeFunnel({
      ...SECTION_11_INPUT,
      mode: "total",
      targetRevenue: 0,
      currentExpectedRevenue: 0,
    });
    expect(zeroRevenue.totalTarget.requiredFunnel).toEqual({
      wonDeals: 0,
      qualifiedOpportunities: 0,
      attendedMeetings: 0,
      bookedMeetings: 0,
      prospects: 0,
    });
    expect(zeroRevenue.incrementalGap.requiredFunnel).toEqual({
      wonDeals: 0,
      qualifiedOpportunities: 0,
      attendedMeetings: 0,
      bookedMeetings: 0,
      prospects: 0,
    });
  });
});
