import { describe, expect, it } from "vitest";
import type { DatabaseClient } from "@/lib/database/client";
import {
  getCommercialDemandSummary,
  getInternalToolAnalyticsSummary,
  getNetworkGrowthSummary,
  SMALL_SAMPLE_THRESHOLD,
  suppressSmallSample,
} from "@/lib/internal/analytics";
import { UnauthorizedOperatorError, type OperatorContext } from "@/lib/internal/authorization";
import {
  exportNetworkInterestsData,
  exportRequirementsData,
  exportResearchData,
  RESEARCH_EXPORT_ALLOWLIST,
  sanitizeCsvCell,
  serializeRowsToCsv,
} from "@/lib/internal/exports";

const OPERATOR: OperatorContext = {
  operatorId: "op-analyst-01",
  role: "ADMIN",
  authSource: "VERIFIED_INTERNAL_AUTH",
};

function createMockAnalyticsDb(rows: Array<Record<string, unknown>>): DatabaseClient {
  const chain = {
    from: () => chain,
    where: () => chain,
    groupBy: async () => rows,
  };
  return {
    select: () => chain,
  } as unknown as DatabaseClient;
}

describe("Internal aggregate analytics & small-sample suppression", () => {
  it("suppresses counts below SMALL_SAMPLE_THRESHOLD (5)", () => {
    expect(SMALL_SAMPLE_THRESHOLD).toBe(5);
    expect(suppressSmallSample(0)).toEqual({
      suppressed: true,
      count: null,
      status: "SUPPRESSED_SMALL_SAMPLE",
    });
    expect(suppressSmallSample(4)).toEqual({
      suppressed: true,
      count: null,
      status: "SUPPRESSED_SMALL_SAMPLE",
    });
    expect(suppressSmallSample(5)).toEqual({
      suppressed: false,
      count: 5,
      status: "AVAILABLE",
    });
  });

  it("returns UNAVAILABLE when database is unconfigured (null)", async () => {
    const [toolRes, demandRes, networkRes] = await Promise.all([
      getInternalToolAnalyticsSummary(OPERATOR, {}, null),
      getCommercialDemandSummary(OPERATOR, null),
      getNetworkGrowthSummary(OPERATOR, null),
    ]);

    expect(toolRes).toEqual({
      status: "UNAVAILABLE",
      reason: "DATABASE_UNAVAILABLE",
      threshold: 5,
    });
    expect(demandRes).toEqual({
      status: "UNAVAILABLE",
      reason: "DATABASE_UNAVAILABLE",
      threshold: 5,
    });
    expect(networkRes).toEqual({
      status: "UNAVAILABLE",
      reason: "DATABASE_UNAVAILABLE",
      threshold: 5,
    });
  });

  it("returns UNAVAILABLE when total sample is below threshold (never fabricating counts)", async () => {
    const lowSampleDb = createMockAnalyticsDb([{ eventName: "tool_viewed", total: 3 }]);
    const res = await getInternalToolAnalyticsSummary(OPERATOR, {}, lowSampleDb);
    expect(res).toEqual({
      status: "UNAVAILABLE",
      reason: "INSUFFICIENT_SAMPLE",
      threshold: 5,
    });
  });

  it("returns AVAILABLE with per-bucket small-sample suppression when total >= 5", async () => {
    const db = createMockAnalyticsDb([
      { eventName: "tool_viewed", total: 10 },
      { eventName: "requirement_submitted", total: 2 },
    ]);
    const res = await getInternalToolAnalyticsSummary(OPERATOR, {}, db);
    expect(res.status).toBe("AVAILABLE");
    if (res.status === "AVAILABLE") {
      expect(res.totalEvents).toBe(12);
      expect(res.byEventName.tool_viewed).toEqual({
        suppressed: false,
        count: 10,
        status: "AVAILABLE",
      });
      expect(res.byEventName.requirement_submitted).toEqual({
        suppressed: true,
        count: null,
        status: "SUPPRESSED_SMALL_SAMPLE",
      });
    }
  });
});

describe("Internal exports, CSV formula injection neutralization & research isolation", () => {
  it("neutralizes leading '=', '+', '-', '@', '\\t', '\\r' in CSV cells", () => {
    expect(sanitizeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(sanitizeCsvCell("+1+1")).toBe("'+1+1");
    expect(sanitizeCsvCell("-2+3")).toBe("'-2+3");
    expect(sanitizeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(sanitizeCsvCell("\t=1+1")).toBe("'\t=1+1");
    expect(sanitizeCsvCell("\r=1+1")).toBe('"\'\r=1+1"');
    expect(sanitizeCsvCell('Normal, "quoted" text')).toBe('"Normal, ""quoted"" text"');
  });

  it("serializes rows to CSV safely using allowlisted headers", () => {
    const csv = serializeRowsToCsv(
      ["referenceCode", "description"],
      [
        {
          referenceCode: "REQ-2026-0001",
          description: '=HYPERLINK("http://evil.example")',
          secretInternalField: "should-not-appear",
        },
      ]
    );
    expect(csv).toContain("referenceCode,description");
    expect(csv).toContain('REQ-2026-0001,"\'=HYPERLINK(""http://evil.example"")"');
    expect(csv).not.toContain("should-not-appear");
  });

  it("strictly separates research export allowlist from identifiable contacts", () => {
    const forbidden = [
      "email",
      "contactEmail",
      "fullName",
      "contactName",
      "companyName",
      "contactId",
    ];
    for (const field of forbidden) {
      expect(RESEARCH_EXPORT_ALLOWLIST).not.toContain(field);
    }
  });

  it("requires operator authorization on all export functions", async () => {
    await expect(exportRequirementsData(null, {}, null)).rejects.toThrow(UnauthorizedOperatorError);
    await expect(exportNetworkInterestsData(null, {}, null)).rejects.toThrow(
      UnauthorizedOperatorError
    );
    await expect(exportResearchData(null, {}, null)).rejects.toThrow(UnauthorizedOperatorError);
  });
});
