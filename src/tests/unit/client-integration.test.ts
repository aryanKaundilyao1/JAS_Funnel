import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeFunnel, PLANNING_DISCLAIMER, TOOL_ID } from "@/lib/calculator";
import {
  buildFieldDescriptionId,
  buildFieldErrorId,
  clearConfirmationContext,
  readConfirmationContext,
  saveConfirmationContext,
  type ConfirmationContext,
} from "@/lib/client/a11y";
import { trackToolEvent } from "@/lib/client/analytics";
import { ApiClientError, getJson, postJson } from "@/lib/client/api";
import { submitNetworkInterest } from "@/lib/client/network";
import { formatSalesPlanText } from "@/lib/client/report-export";
import { submitRequirement } from "@/lib/client/requirements";
import { submitResearchContribution } from "@/lib/client/research";
import type { CalculatorInput } from "@/types/calculator";

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Phase 3B Client Integration & Safety", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    clearConfirmationContext();
  });

  describe("api.ts (postJson, getJson, ApiClientError)", () => {
    it("unwraps ApiSuccessResponse for postJson and getJson", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(makeJsonResponse({ ok: true, data: { saved: true } }, 201))
        .mockResolvedValueOnce(makeJsonResponse({ ok: true, data: { status: "ok" } }, 200));

      vi.stubGlobal("fetch", fetchMock);

      const postResult = await postJson<{ hello: string }, { saved: boolean }>(
        "/api/example",
        { hello: "world" },
        { idempotencyKey: "idem-123" }
      );
      expect(postResult).toEqual({ saved: true });
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "/api/example",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            "Content-Type": "application/json",
            Accept: "application/json",
            "Idempotency-Key": "idem-123",
          }),
        })
      );

      const getResult = await getJson<{ status: string }>("/api/health");
      expect(getResult).toEqual({ status: "ok" });
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        "/api/health",
        expect.objectContaining({
          method: "GET",
          headers: { Accept: "application/json" },
        })
      );
    });

    it.each([
      {
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Invalid input fields.",
        details: { email: ["Enter a valid work email."] },
      },
      {
        status: 409,
        code: "DUPLICATE_SUBMISSION",
        message: "A matching submission already exists.",
      },
      {
        status: 429,
        code: "RATE_LIMITED",
        message: "Too many requests. Please slow down.",
      },
      {
        status: 503,
        code: "SERVICE_UNAVAILABLE",
        message: "Persistence is temporarily unavailable.",
      },
    ])(
      "maps structured $status error responses to ApiClientError",
      async ({ status, code, message, details }) => {
        const fetchMock = vi.fn().mockResolvedValueOnce(
          makeJsonResponse(
            {
              ok: false,
              requestId: `req-${status}`,
              error: { code, message, ...(details ? { details } : {}) },
            },
            status
          )
        );
        vi.stubGlobal("fetch", fetchMock);

        await expect(postJson("/api/test", {})).rejects.toMatchObject({
          name: "ApiClientError",
          status,
          code,
          message,
          requestId: `req-${status}`,
          ...(details ? { details } : {}),
        });
      }
    );

    it.each([
      { status: 400, expectedCode: "BAD_REQUEST" },
      { status: 409, expectedCode: "CONFLICT" },
      { status: 429, expectedCode: "RATE_LIMITED" },
      { status: 503, expectedCode: "SERVICE_UNAVAILABLE" },
    ])(
      "maps empty/non-JSON $status responses to fallback ApiClientError",
      async ({ status, expectedCode }) => {
        const fetchMock = vi
          .fn()
          .mockResolvedValueOnce(new Response("<html>error</html>", { status }));
        vi.stubGlobal("fetch", fetchMock);

        try {
          await getJson("/api/test");
          expect.unreachable("Expected getJson to throw ApiClientError");
        } catch (err) {
          expect(err).toBeInstanceOf(ApiClientError);
          const apiErr = err as ApiClientError;
          expect(apiErr.status).toBe(status);
          expect(apiErr.code).toBe(expectedCode);
        }
      }
    );
  });

  describe("Domain submission clients", () => {
    it("submitRequirement passes Idempotency-Key header and posts to /api/requirements", async () => {
      const fetchMock = vi.fn().mockResolvedValueOnce(
        makeJsonResponse(
          {
            ok: true,
            data: {
              referenceCode: "JAS-REQ-2026-0001",
              status: "NEW",
              message: "Requirement recorded.",
            },
          },
          201
        )
      );
      vi.stubGlobal("fetch", fetchMock);

      const response = await submitRequirement(
        {
          sourceToolId: TOOL_ID,
          toolVersion: "0.1.0",
          fullName: "Asha Rao",
          email: "asha@acme.example",
          companyName: "Acme Corp",
          requirementCategory: "Lead generation",
          requirementDescription: "Need outbound pipeline support for APAC enterprise accounts.",
          honeypot: "",
          consents: {
            requirementContact: true,
            diagnosticAttachment: false,
            communityInterest: false,
            contributorInterest: false,
            providerInterest: false,
            marketingOptIn: false,
            thirdPartyIntro: false,
            noticeVersion: "2026-12-v1",
          },
        },
        "idem-req-001"
      );

      expect(response.referenceCode).toBe("JAS-REQ-2026-0001");
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("/api/requirements");
      expect(init.method).toBe("POST");
      expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe("idem-req-001");
      expect(JSON.parse(String(init.body))).toMatchObject({ idempotencyKey: "idem-req-001" });
    });

    it("submitNetworkInterest posts to /api/network/interests", async () => {
      const fetchMock = vi.fn().mockResolvedValueOnce(
        makeJsonResponse(
          {
            ok: true,
            data: {
              referenceCode: "JAS-NET-2026-0001",
              interestType: "COMMUNITY",
              status: "NEW",
              message: "Interest recorded.",
            },
          },
          201
        )
      );
      vi.stubGlobal("fetch", fetchMock);

      const response = await submitNetworkInterest({
        interestType: "COMMUNITY",
        fullName: "Vikram Mehta",
        email: "vikram@example.com",
        companyName: "Mehta Advisory",
        expertiseIndustries: ["B2B SaaS"],
        geographicCoverage: ["APAC"],
        opportunityCategories: ["Lead generation"],
        guidelinesAccepted: true,
        honeypot: "",
        sourceToolId: TOOL_ID,
        noticeVersion: "2026-12-v1",
      });

      expect(response.referenceCode).toBe("JAS-NET-2026-0001");
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/network/interests",
        expect.objectContaining({ method: "POST" })
      );
    });

    it("submitResearchContribution posts to /api/research", async () => {
      const fetchMock = vi.fn().mockResolvedValueOnce(
        makeJsonResponse(
          {
            ok: true,
            data: {
              id: "res-001",
              toolId: TOOL_ID,
              status: "RECORDED",
              createdAt: "2026-12-04T00:00:00.000Z",
            },
          },
          201
        )
      );
      vi.stubGlobal("fetch", fetchMock);

      const response = await submitResearchContribution({
        toolId: TOOL_ID,
        currency: "USD",
        dealValueBand: "10k_25k",
        revenueGapBand: "50k_100k",
        noticeVersion: "2026-12-v1",
        researchConsent: true,
      });

      expect(response.status).toBe("RECORDED");
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/research",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  describe("analytics.ts (trackToolEvent)", () => {
    it("never throws when fetch rejects", async () => {
      const fetchMock = vi.fn().mockRejectedValue(new Error("Network down"));
      vi.stubGlobal("fetch", fetchMock);

      await expect(
        trackToolEvent({
          toolId: TOOL_ID,
          eventName: "scenario_changed",
          metadata: { mode: "gap" },
        })
      ).resolves.toBeUndefined();
    });

    it("deduplicates tool_viewed calls for the same session key", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        makeJsonResponse({
          ok: true,
          data: {
            id: "evt-1",
            toolId: TOOL_ID,
            eventName: "tool_viewed",
            status: "RECORDED",
            createdAt: "2026-12-04T00:00:00.000Z",
          },
        })
      );
      vi.stubGlobal("fetch", fetchMock);

      await trackToolEvent({
        toolId: TOOL_ID,
        eventName: "tool_viewed",
        sessionNonce: "dedupe-session-alpha",
        metadata: { sourceRoute: "/funnel" },
      });
      await trackToolEvent({
        toolId: TOOL_ID,
        eventName: "tool_viewed",
        sessionNonce: "dedupe-session-alpha",
        metadata: { sourceRoute: "/funnel" },
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);

      await trackToolEvent({
        toolId: TOOL_ID,
        eventName: "tool_viewed",
        sessionNonce: "dedupe-session-beta",
        metadata: { sourceRoute: "/funnel" },
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe("report-export.ts (formatSalesPlanText)", () => {
    it("formats the Section 12 reference case with exact totals, disclaimer, and attribution", () => {
      const input: CalculatorInput = {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "total",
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

      const analysis = analyzeFunnel(input);
      const text = formatSalesPlanText(analysis, input);

      expect(text).toContain("Target Revenue: $100,000");
      expect(text).toContain("Current Expected Revenue: $40,000");
      expect(text).toContain("Average Deal Value: $10,000");
      expect(text).toContain("Won Deals: 10");
      expect(text).toContain("Prospects / Accounts Contacted: 2,500");
      expect(text).toContain("Nominal Qualified Pipeline Required: $500,000");
      expect(text).toContain(PLANNING_DISCLAIMER);
      expect(text).toContain("tools.jasconnect.co.in/funnel");
    });
  });

  describe("a11y.ts", () => {
    it("builds deterministic field error and description IDs", () => {
      expect(buildFieldErrorId("fullName")).toBe("fullName-error");
      expect(buildFieldErrorId(" consents.email ")).toBe("consents-email-error");
      expect(buildFieldDescriptionId("requirementDescription")).toBe(
        "requirementDescription-description"
      );
    });

    it("saves, reads, and clears only non-PII confirmation metadata", () => {
      const store = new Map<string, string>();
      vi.stubGlobal("window", {
        sessionStorage: {
          getItem: (key: string) => store.get(key) ?? null,
          setItem: (key: string, value: string) => {
            store.set(key, value);
          },
          removeItem: (key: string) => {
            store.delete(key);
          },
        },
      });

      const dirtyPayload = {
        submissionType: "REQUIREMENT",
        referenceCode: "JAS-REQ-2026-0042",
        status: "NEW",
        submittedAt: "2026-12-04T12:00:00.000Z",
        email: "should-not-be-stored@example.com",
        fullName: "Should Not Be Stored",
      } as unknown as ConfirmationContext;

      saveConfirmationContext(dirtyPayload);

      const storedRaw = store.get("jas_funnel_confirmation_v1");
      expect(storedRaw).toBeDefined();
      expect(storedRaw).not.toContain("should-not-be-stored@example.com");
      expect(storedRaw).not.toContain("Should Not Be Stored");

      const readBack = readConfirmationContext();
      expect(readBack).toEqual({
        submissionType: "REQUIREMENT",
        referenceCode: "JAS-REQ-2026-0042",
        status: "NEW",
        submittedAt: "2026-12-04T12:00:00.000Z",
      });

      clearConfirmationContext();
      expect(readConfirmationContext()).toBeNull();
    });
  });

  describe("Static privacy & client-safety scan", () => {
    it("ensures src/lib/client/ and src/hooks/ never import server-only modules", () => {
      const targetDirs = [
        path.resolve(process.cwd(), "src/lib/client"),
        path.resolve(process.cwd(), "src/hooks"),
      ];

      const forbiddenPatterns = [
        /from\s+["']pg["']/,
        /require\(["']pg["']\)/,
        /from\s+["']drizzle-orm/,
        /@\/lib\/database/,
        /\bgetServerEnv\b/,
      ];

      const scannedFiles: string[] = [];
      for (const dir of targetDirs) {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
            const fullPath = path.join(dir, entry.name);
            scannedFiles.push(fullPath);
            const content = fs.readFileSync(fullPath, "utf8");
            for (const pattern of forbiddenPatterns) {
              expect(
                pattern.test(content),
                `Forbidden server pattern ${pattern.source} found in ${fullPath}`
              ).toBe(false);
            }
          }
        }
      }

      expect(scannedFiles.length).toBeGreaterThanOrEqual(13);
    });
  });
});
