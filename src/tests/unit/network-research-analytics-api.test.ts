import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postEvents } from "@/app/api/events/route";
import { POST as postNetworkInterests } from "@/app/api/network/interests/route";
import { POST as postResearch } from "@/app/api/research/route";
import { GET as getTools } from "@/app/api/tools/route";
import { getVerifiedSession } from "@/lib/auth/session";
import { getDb, type DatabaseClient } from "@/lib/database/client";
import {
  businessContacts,
  consentRecords,
  networkInterests,
  researchContributions,
  toolEvents,
} from "@/lib/database/schema";
import { MAX_JSON_PAYLOAD_BYTES, RATE_LIMITS } from "@/lib/security";
import { clearRateLimitBuckets } from "@/lib/security/rate-limit";
import type { AuthenticatedSessionContext } from "@/types/auth";

vi.mock("@/lib/auth/session", () => ({
  getVerifiedSession: vi.fn(),
}));

const ACTIVE_TEST_SESSION: AuthenticatedSessionContext = {
  user: {
    id: "user-uuid-active-1",
    authProvider: "local_test_harness",
    providerUserId: "provider-active-1",
    email: "aarav@acme.example",
    emailVerified: true,
    accountStatus: "ACTIVE",
    profileCompleted: true,
    staffRole: "NONE",
    lastAuthenticatedAt: "2026-12-06T00:00:00.000Z",
    lastActiveAt: "2026-12-06T00:00:00.000Z",
    deletionRequestedAt: null,
    createdAt: "2026-12-06T00:00:00.000Z",
    updatedAt: "2026-12-06T00:00:00.000Z",
  },
  profile: {
    userId: "user-uuid-active-1",
    fullName: "Aarav Mehta",
    companyName: "Acme B2B",
    designation: "Head of Growth",
    phone: null,
    country: "India",
    industry: "SaaS",
    termsAcceptedVersion: "2026-12-v1",
    termsAcceptedAt: "2026-12-06T00:00:00.000Z",
    privacyAcknowledgedVersion: "2026-12-v1",
    privacyAcknowledgedAt: "2026-12-06T00:00:00.000Z",
    createdAt: "2026-12-06T00:00:00.000Z",
    updatedAt: "2026-12-06T00:00:00.000Z",
  },
  authMode: "local_test_harness",
  sessionId: "sess-test-1",
};

vi.mock("@/lib/database/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/database/client")>();
  return {
    ...actual,
    getDb: vi.fn(),
  };
});

interface MockDbOptions {
  recentDuplicateIds?: string[];
  existingContactIds?: string[];
}

function createMockDb(options: MockDbOptions = {}) {
  const insertedContacts: Array<Record<string, unknown>> = [];
  const insertedNetworkInterests: Array<Record<string, unknown>> = [];
  const insertedConsentRecords: Array<Record<string, unknown>> = [];
  const insertedResearch: Array<Record<string, unknown>> = [];
  const insertedEvents: Array<Record<string, unknown>> = [];

  let selectCallCount = 0;

  const makeTx = () => ({
    select: () => ({
      from: (table: unknown) => ({
        where: () => ({
          limit: async () => {
            selectCallCount += 1;
            if (table === networkInterests) {
              return (options.recentDuplicateIds ?? []).map((id) => ({ id }));
            }
            if (table === businessContacts) {
              return (options.existingContactIds ?? []).map((id) => ({ id }));
            }
            return [];
          },
        }),
      }),
    }),
    insert: (table: unknown) => ({
      values: (vals: Record<string, unknown>) => {
        if (table === businessContacts) {
          insertedContacts.push(vals);
          return {
            returning: async () => [{ id: "contact-uuid-1" }],
          };
        }
        if (table === networkInterests) {
          insertedNetworkInterests.push(vals);
          return Promise.resolve();
        }
        if (table === consentRecords) {
          insertedConsentRecords.push(vals);
          return Promise.resolve();
        }
        return Promise.resolve();
      },
    }),
  });

  const db = {
    transaction: async <T>(fn: (tx: ReturnType<typeof makeTx>) => Promise<T>): Promise<T> => {
      return fn(makeTx());
    },
    insert: (table: unknown) => ({
      values: (vals: Record<string, unknown>) => ({
        returning: async () => {
          const now = new Date("2026-12-04T12:00:00.000Z");
          if (table === researchContributions) {
            insertedResearch.push(vals);
            return [
              {
                id: "research-uuid-1",
                toolId: vals.toolId as string,
                createdAt: now,
              },
            ];
          }
          if (table === toolEvents) {
            insertedEvents.push(vals);
            return [
              {
                id: "event-uuid-1",
                toolId: vals.toolId as string,
                eventName: vals.eventName as string,
                createdAt: now,
              },
            ];
          }
          return [];
        },
      }),
    }),
  };

  return {
    db: db as unknown as DatabaseClient,
    insertedContacts,
    insertedNetworkInterests,
    insertedConsentRecords,
    insertedResearch,
    insertedEvents,
    getSelectCallCount: () => selectCallCount,
  };
}

function makeJsonRequest(
  url: string,
  body: unknown,
  headers: Record<string, string> = {}
): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "203.0.113.10",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const VALID_NETWORK_BASE = {
  fullName: "Aarav Mehta",
  email: "aarav@acme.example",
  companyName: "Acme B2B",
  designation: "Head of Growth",
  linkedinUrl: "https://www.linkedin.com/in/aarav-mehta",
  expertiseIndustries: ["SaaS"],
  geographicCoverage: ["India", "SEA"],
  opportunityCategories: ["Pipeline Architecture"],
  capabilitiesSummary: "Fractional B2B GTM advisory.",
  sourceToolId: "JAS-TOOL-001",
  guidelinesAccepted: true,
  noticeVersion: "2026-12-v1",
};

describe("Phase 3A APIs — Network, Research, Analytics & Tools", () => {
  const mockedGetDb = vi.mocked(getDb);
  const mockedGetVerifiedSession = vi.mocked(getVerifiedSession);

  beforeEach(() => {
    clearRateLimitBuckets();
    mockedGetDb.mockReset();
    mockedGetVerifiedSession.mockReset();
    mockedGetVerifiedSession.mockResolvedValue(ACTIVE_TEST_SESSION);
  });

  afterEach(() => {
    clearRateLimitBuckets();
  });

  describe("POST /api/network/interests", () => {
    it("returns 401 when unauthenticated", async () => {
      mockedGetVerifiedSession.mockResolvedValueOnce(null);

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "COMMUNITY",
        })
      );
      expect(res.status).toBe(401);
    });

    it("returns 403 when user profile is incomplete", async () => {
      mockedGetVerifiedSession.mockResolvedValueOnce({
        ...ACTIVE_TEST_SESSION,
        user: {
          ...ACTIVE_TEST_SESSION.user,
          accountStatus: "PROFILE_INCOMPLETE",
          profileCompleted: false,
        },
        profile: null,
      });

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "COMMUNITY",
        })
      );
      expect(res.status).toBe(403);
    });

    it("registers COMMUNITY interest, creates contact + consent record, and returns 201 with NET-YYYY-XXXXXX", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "COMMUNITY",
        })
      );

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.data.interestType).toBe("COMMUNITY");
      expect(json.data.status).toBe("REGISTERED");
      expect(json.data.referenceCode).toMatch(/^NET-\d{4}-[A-F0-9]{6}$/);

      expect(mock.insertedContacts).toHaveLength(1);
      expect(mock.insertedNetworkInterests).toHaveLength(1);
      expect(mock.insertedConsentRecords).toHaveLength(1);
      expect(mock.insertedConsentRecords[0]).toMatchObject({
        contactId: "contact-uuid-1",
        requirementId: null,
        purpose: "COMMUNITY_INTEREST",
        granted: true,
        noticeVersion: "2026-12-v1",
      });
    });

    it("registers CONTRIBUTOR interest and maps consent purpose to CONTRIBUTOR_INTEREST", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "CONTRIBUTOR",
          contributionPreferences: "Weekly warm B2B introductions.",
        })
      );

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.data.interestType).toBe("CONTRIBUTOR");
      expect(mock.insertedConsentRecords[0]?.purpose).toBe("CONTRIBUTOR_INTEREST");
    });

    it("registers SERVICE_PROVIDER interest and reuses existing contact without overwriting identity", async () => {
      const mock = createMockDb({ existingContactIds: ["existing-contact-99"] });
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "SERVICE_PROVIDER",
          minEngagementValue: "USD 15k+",
          commercialPreferences: "Retainer + success fee",
        })
      );

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.data.interestType).toBe("SERVICE_PROVIDER");
      expect(mock.insertedContacts).toHaveLength(0);
      expect(mock.insertedNetworkInterests[0]?.contactId).toBe("existing-contact-99");
      expect(mock.insertedConsentRecords[0]).toMatchObject({
        contactId: "existing-contact-99",
        purpose: "PROVIDER_INTEREST",
      });
    });

    it("rejects missing or false guidelinesAccepted with 400", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "COMMUNITY",
          guidelinesAccepted: false,
        })
      );

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error.code).toBe("VALIDATION_ERROR");
      expect(mock.insertedNetworkInterests).toHaveLength(0);
    });

    it("rejects honeypot-populated submissions with 400", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "COMMUNITY",
          honeypot: "https://spam.example",
        })
      );

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error.code).toBe("INVALID_SUBMISSION");
    });

    it("returns 409 Conflict for duplicate submission within cooldown window", async () => {
      const mock = createMockDb({ recentDuplicateIds: ["existing-interest-1"] });
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "CONTRIBUTOR",
        })
      );

      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error.code).toBe("DUPLICATE_SUBMISSION");
    });

    it("enforces rate limiting with 429 Too Many Requests", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      for (let i = 0; i < RATE_LIMITS.NETWORK_INTERESTS_POST.maxRequests; i += 1) {
        const res = await postNetworkInterests(
          makeJsonRequest("http://localhost/api/network/interests", {
            ...VALID_NETWORK_BASE,
            email: `user${i}@acme.example`,
            interestType: "COMMUNITY",
          })
        );
        expect(res.status).toBe(201);
      }

      const blocked = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          email: "extra@acme.example",
          interestType: "COMMUNITY",
        })
      );
      expect(blocked.status).toBe(429);
      const json = await blocked.json();
      expect(json.error.code).toBe("RATE_LIMITED");
    });

    it("fails safely with 503 when database is unavailable", async () => {
      mockedGetDb.mockReturnValue(null);

      const res = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "COMMUNITY",
        })
      );

      expect(res.status).toBe(503);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error.code).toBe("DATABASE_UNAVAILABLE");
    });

    it("enforces JSON content-type (415) and payload size (413)", async () => {
      const nonJson = await postNetworkInterests(
        new Request("http://localhost/api/network/interests", {
          method: "POST",
          headers: { "content-type": "text/plain" },
          body: "hello",
        })
      );
      expect(nonJson.status).toBe(415);

      const oversized = await postNetworkInterests(
        makeJsonRequest("http://localhost/api/network/interests", {
          ...VALID_NETWORK_BASE,
          interestType: "COMMUNITY",
          capabilitiesSummary: "x".repeat(MAX_JSON_PAYLOAD_BYTES + 100),
        })
      );
      expect(oversized.status).toBe(413);
    });
  });

  describe("POST /api/research", () => {
    it("returns 401 when unauthenticated", async () => {
      mockedGetVerifiedSession.mockResolvedValueOnce(null);

      const res = await postResearch(
        makeJsonRequest("http://localhost/api/research", {
          toolId: "JAS-TOOL-001",
          noticeVersion: "2026-12-v1",
        })
      );
      expect(res.status).toBe(401);
    });

    it("returns 403 when user profile is incomplete", async () => {
      mockedGetVerifiedSession.mockResolvedValueOnce({
        ...ACTIVE_TEST_SESSION,
        user: {
          ...ACTIVE_TEST_SESSION.user,
          accountStatus: "PROFILE_INCOMPLETE",
          profileCompleted: false,
        },
        profile: null,
      });

      const res = await postResearch(
        makeJsonRequest("http://localhost/api/research", {
          toolId: "JAS-TOOL-001",
          noticeVersion: "2026-12-v1",
        })
      );
      expect(res.status).toBe(403);
    });
    const validResearchPayload = {
      toolId: "JAS-TOOL-001",
      currency: "USD",
      industry: "B2B SaaS",
      companySizeBand: "11-50",
      market: "North America",
      dealValueBand: "USD 25k-100k",
      revenueGapBand: "USD 250k-1M",
      qualificationRateBand: "30%-50%",
      winRateBand: "15%-30%",
      salesTeamSizeBand: "3-5",
      primaryBottleneck: "QUALIFICATION_RATE",
      noticeVersion: "2026-12-v1",
      researchConsent: true,
    };

    it("persists valid banded research payload with no contactId or requirementId", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postResearch(
        makeJsonRequest("http://localhost/api/research", validResearchPayload)
      );

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.data.status).toBe("RECORDED");
      expect(json.data.toolId).toBe("JAS-TOOL-001");

      expect(mock.insertedResearch).toHaveLength(1);
      expect(mock.insertedResearch[0]).not.toHaveProperty("contactId");
      expect(mock.insertedResearch[0]).not.toHaveProperty("requirementId");
    });

    it("rejects missing researchConsent with 400", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postResearch(
        makeJsonRequest("http://localhost/api/research", {
          ...validResearchPayload,
          researchConsent: false,
        })
      );

      expect(res.status).toBe(400);
      expect(mock.insertedResearch).toHaveLength(0);
    });

    it("rejects PII fields and embedded email addresses with 400", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const withPiiKey = await postResearch(
        makeJsonRequest("http://localhost/api/research", {
          ...validResearchPayload,
          email: "founder@acme.example",
        })
      );
      expect(withPiiKey.status).toBe(400);

      const withEmbeddedEmail = await postResearch(
        makeJsonRequest("http://localhost/api/research", {
          ...validResearchPayload,
          industry: "founder@acme.example",
        })
      );
      expect(withEmbeddedEmail.status).toBe(400);
      expect(mock.insertedResearch).toHaveLength(0);
    });

    it("rejects raw financial inputs with 400", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postResearch(
        makeJsonRequest("http://localhost/api/research", {
          ...validResearchPayload,
          targetRevenue: 1500000,
          averageDealValue: 45000,
        })
      );

      expect(res.status).toBe(400);
      expect(mock.insertedResearch).toHaveLength(0);
    });

    it("rejects unknown toolId with 400 and fails safely with 503 when DB is unavailable", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const badTool = await postResearch(
        makeJsonRequest("http://localhost/api/research", {
          ...validResearchPayload,
          toolId: "JAS-TOOL-999",
        })
      );
      expect(badTool.status).toBe(400);

      mockedGetDb.mockReturnValue(null);
      const noDb = await postResearch(
        makeJsonRequest("http://localhost/api/research", validResearchPayload)
      );
      expect(noDb.status).toBe(503);
    });
  });

  describe("POST /api/events", () => {
    const validEventPayload = {
      toolId: "JAS-TOOL-001",
      eventName: "calculator_completed",
      sessionNonce: "sess-abc123",
      attribution: {
        utmSource: "linkedin",
        utmMedium: "organic",
      },
      metadata: {
        reportingPeriod: "annual",
        currency: "USD",
        mode: "gap",
        hasDiagnostics: true,
      },
    };

    it("persists allowlisted analytics event to tool_events", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postEvents(
        makeJsonRequest("http://localhost/api/events", validEventPayload)
      );

      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.data.status).toBe("RECORDED");
      expect(json.data.eventName).toBe("calculator_completed");
      expect(mock.insertedEvents).toHaveLength(1);
    });

    it("rejects unsupported event names with 400", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const res = await postEvents(
        makeJsonRequest("http://localhost/api/events", {
          ...validEventPayload,
          eventName: "arbitrary_custom_event",
        })
      );

      expect(res.status).toBe(400);
      expect(mock.insertedEvents).toHaveLength(0);
    });

    it("rejects PII, raw calculator financials, and unapproved metadata keys with 400", async () => {
      const mock = createMockDb();
      mockedGetDb.mockReturnValue(mock.db);

      const withPii = await postEvents(
        makeJsonRequest("http://localhost/api/events", {
          ...validEventPayload,
          metadata: {
            ...validEventPayload.metadata,
            email: "ceo@acme.example",
          },
        })
      );
      expect(withPii.status).toBe(400);

      const withFinancials = await postEvents(
        makeJsonRequest("http://localhost/api/events", {
          ...validEventPayload,
          metadata: {
            ...validEventPayload.metadata,
            targetRevenue: 2000000,
          },
        })
      );
      expect(withFinancials.status).toBe(400);

      const withArbitraryKey = await postEvents(
        makeJsonRequest("http://localhost/api/events", {
          ...validEventPayload,
          metadata: {
            ...validEventPayload.metadata,
            arbitraryObject: { nested: true },
          },
        })
      );
      expect(withArbitraryKey.status).toBe(400);
      expect(mock.insertedEvents).toHaveLength(0);
    });

    it("fails safely with 503 when DB is unavailable", async () => {
      mockedGetDb.mockReturnValue(null);

      const res = await postEvents(
        makeJsonRequest("http://localhost/api/events", validEventPayload)
      );
      expect(res.status).toBe(503);
    });
  });

  describe("GET /api/tools", () => {
    it("returns only public tools and never exposes INTERNAL_DEV tools", async () => {
      const res = await getTools();
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.data.tools).toEqual([]);

      const serialized = JSON.stringify(json);
      expect(serialized).not.toContain("JAS-TOOL-001");
      expect(serialized).not.toContain("sales-funnel-calculator");
    });
  });
});
