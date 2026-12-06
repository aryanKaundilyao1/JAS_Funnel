import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postRequirements } from "@/app/api/requirements/route";
import { getVerifiedSession } from "@/lib/auth/session";
import {
  buildRequirementConsentRecords,
  CONSENT_PURPOSES,
  requestContactDeletion,
} from "@/lib/consent/service";
import * as dbClientModule from "@/lib/database/client";
import {
  extractWebsiteDomain,
  normalizeRequirementSubmission,
} from "@/lib/requirements/normalization";
import {
  createRequirementSubmission,
  DuplicateSubmissionError,
  IdempotencyConflictError,
  InvalidStatusTransitionError,
  isAllowedStatusTransition,
  recordRequirementStatusTransition,
} from "@/lib/requirements/repository";
import { MAX_JSON_PAYLOAD_BYTES } from "@/lib/security";
import { clearRateLimitBuckets } from "@/lib/security/rate-limit";
import type { RequirementSubmissionInput } from "@/lib/validation/requirements";
import type { AuthenticatedSessionContext } from "@/types/auth";

vi.mock("@/lib/auth/session", () => ({
  getVerifiedSession: vi.fn(),
}));

const ACTIVE_TEST_SESSION: AuthenticatedSessionContext = {
  user: {
    id: "user-uuid-active-1",
    authProvider: "local_test_harness",
    providerUserId: "provider-active-1",
    email: "jane.doe@acme.com",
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
    fullName: "Jane Doe",
    companyName: "Acme Corp",
    designation: "VP Sales",
    phone: "+1 555 0100",
    country: "United States",
    industry: "B2B SaaS",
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

function createValidPayload(
  overrides: Partial<RequirementSubmissionInput> = {}
): RequirementSubmissionInput {
  return {
    fullName: "  Jane   Doe ",
    email: "  JANE.DOE@ACME.COM ",
    companyName: "  Acme   Corp  ",
    designation: "VP Sales",
    phone: " +1 555 0100 ",
    companyWebsite: "https://www.acme.com/solutions",
    industry: " B2B SaaS ",
    country: " United States ",
    companySize: "51-200",
    requirementCategory: "Qualified meeting generation",
    requirementDescription:
      "We need help improving qualified enterprise meeting generation across North America.",
    budgetRange: "$10k-$25k/mo",
    budgetCurrency: "USD",
    purchaseTimeline: "Within 30 days",
    sourceToolId: "JAS-TOOL-001",
    toolVersion: "1.0.0",
    honeypot: "",
    consents: {
      requirementContact: true,
      diagnosticAttachment: false,
      communityInterest: false,
      contributorInterest: false,
      providerInterest: false,
      marketingOptIn: false,
      thirdPartyIntro: false,
      noticeVersion: "2026-01",
    },
    ...overrides,
  };
}

function makeJsonRequest(
  body: unknown,
  options: {
    headers?: Record<string, string>;
    ip?: string;
    rawBody?: string;
  } = {}
): Request {
  const serialized = options.rawBody ?? JSON.stringify(body);
  return new Request("http://localhost:3000/api/requirements", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": options.ip ?? "198.51.100.10",
      ...options.headers,
    },
    body: serialized,
  });
}

/**
 * Creates a minimal Drizzle-like transaction mock for repository unit tests.
 */
function createMockDb(config: {
  existingByIdempotency?: Array<{
    referenceCode: string;
    status: string;
    submissionHash: string | null;
  }>;
  recentDuplicate?: Array<{ id: string }>;
  existingContact?: Array<{ id: string }>;
  insertedContactId?: string;
  insertedRequirement?: { id: string; referenceCode: string; status: string };
  throwInTransaction?: Error;
}) {
  const insertedContactsLog: unknown[] = [];
  const insertedRequirementsLog: unknown[] = [];
  const insertedConsentsLog: unknown[] = [];

  let selectCall = 0;

  const tx = {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn(async () => {
            selectCall += 1;
            // Call 1: idempotency check (only if idempotencyKey is passed)
            // Call 2 (or 1 if no idempotencyKey): duplicate hash check
            // Call 3 (or 2): contact lookup
            if (config.existingByIdempotency !== undefined && selectCall === 1) {
              return config.existingByIdempotency;
            }
            const hasIdempotencyCheck = config.existingByIdempotency !== undefined;
            const duplicateStep = hasIdempotencyCheck ? 2 : 1;
            const contactStep = hasIdempotencyCheck ? 3 : 2;

            if (selectCall === duplicateStep) {
              return config.recentDuplicate ?? [];
            }
            if (selectCall === contactStep) {
              return config.existingContact ?? [];
            }
            return [];
          }),
        })),
      })),
    })),
    insert: vi.fn(() => ({
      values: vi.fn((vals: unknown) => {
        if (Array.isArray(vals)) {
          insertedConsentsLog.push(...vals);
          return Promise.resolve();
        }
        const record = vals as Record<string, unknown>;
        if ("email" in record) {
          insertedContactsLog.push(record);
          return {
            returning: vi.fn(async () => [{ id: config.insertedContactId ?? "contact-uuid-1" }]),
          };
        }
        if ("referenceCode" in record) {
          insertedRequirementsLog.push(record);
          return {
            returning: vi.fn(async () => [
              config.insertedRequirement ?? {
                id: "req-uuid-1",
                referenceCode: String(record.referenceCode),
                status: "PENDING_VERIFICATION",
              },
            ]),
          };
        }
        return Promise.resolve();
      }),
    })),
  };

  const db = {
    transaction: vi.fn(async (cb: (txArg: typeof tx) => Promise<unknown>) => {
      if (config.throwInTransaction) {
        throw config.throwInTransaction;
      }
      return cb(tx);
    }),
  };

  return {
    db: db as unknown as dbClientModule.DatabaseClient,
    insertedContactsLog,
    insertedRequirementsLog,
    insertedConsentsLog,
  };
}

describe("Phase 3A — Normalization, Consent, Repository & POST /api/requirements", () => {
  beforeEach(() => {
    clearRateLimitBuckets();
    vi.restoreAllMocks();
    vi.mocked(getVerifiedSession).mockResolvedValue(ACTIVE_TEST_SESSION);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Normalization & Provenance", () => {
    it("normalizes email, company name, website domain, phone, country, industry and tags SELF_REPORTED provenance", () => {
      const normalized = normalizeRequirementSubmission(createValidPayload());

      expect(normalized.contact.email).toBe("jane.doe@acme.com");
      expect(normalized.contact.companyName).toBe("Acme Corp");
      expect(normalized.contact.fullName).toBe("Jane Doe");
      expect(normalized.contact.companyDomain).toBe("acme.com");
      expect(normalized.contact.phone).toBe("+1 555 0100");
      expect(normalized.contact.country).toBe("United States");
      expect(normalized.contact.industry).toBe("B2B SaaS");
      expect(normalized.provenance).toEqual({
        contact: "SELF_REPORTED",
        requirement: "SELF_REPORTED",
        diagnosticSummary: null,
        verificationStatus: "SELF_REPORTED",
      });
    });

    it("extractWebsiteDomain strips www. and rejects non-http URLs", () => {
      expect(extractWebsiteDomain("https://WWW.Example.co.uk/path")).toBe("example.co.uk");
      expect(extractWebsiteDomain("javascript:alert(1)")).toBeNull();
      expect(extractWebsiteDomain("")).toBeNull();
    });
  });

  describe("Consent Service", () => {
    it("builds independent consent_records payloads for all 7 purposes", () => {
      const records = buildRequirementConsentRecords({
        contactId: "c-1",
        requirementId: "r-1",
        sourceToolId: "JAS-TOOL-001",
        consents: {
          requirementContact: true,
          diagnosticAttachment: true,
          communityInterest: false,
          contributorInterest: true,
          providerInterest: false,
          marketingOptIn: false,
          thirdPartyIntro: false,
          noticeVersion: "2026-01",
        },
      });

      expect(records).toHaveLength(CONSENT_PURPOSES.length);
      const byPurpose = Object.fromEntries(records.map((r) => [r.purpose, r]));
      expect(byPurpose.REQUIREMENT_CONTACT?.granted).toBe(true);
      expect(byPurpose.DIAGNOSTIC_ATTACHMENT?.granted).toBe(true);
      expect(byPurpose.CONTRIBUTOR_INTEREST?.granted).toBe(true);
      expect(byPurpose.MARKETING_OPT_IN?.granted).toBe(false);
      expect(byPurpose.THIRD_PARTY_INTRO?.granted).toBe(false);
    });

    it("marks contact deletion requests as pending operational policy", async () => {
      const result = await requestContactDeletion({
        contactId: "c-1",
        requestedBy: "ops-reviewer",
      });
      expect(result.policyStatus).toBe("PENDING_OPERATIONAL_POLICY");
      expect(result.accepted).toBe(false);
    });
  });

  describe("Repository Atomicity, Idempotency & Status Transitions", () => {
    it("reuses existing business_contacts row without overwriting identity when email already exists", async () => {
      const { db, insertedContactsLog, insertedRequirementsLog, insertedConsentsLog } =
        createMockDb({
          existingContact: [{ id: "existing-contact-123" }],
        });

      const normalized = normalizeRequirementSubmission(createValidPayload());
      const result = await createRequirementSubmission(db, {
        normalized,
        submissionHash: "hash-abc",
      });

      expect(result.status).toBe("PENDING_VERIFICATION");
      expect(result.referenceCode).toMatch(/^REQ-\d{4}-[0-9A-F]{6}$/);
      expect(result.idempotentReplay).toBe(false);
      expect(insertedContactsLog).toHaveLength(0);
      expect(insertedRequirementsLog).toHaveLength(1);
      expect(insertedConsentsLog).toHaveLength(7);
    });

    it("returns idempotentReplay=true when idempotencyKey matches same submissionHash", async () => {
      const { db } = createMockDb({
        existingByIdempotency: [
          {
            referenceCode: "REQ-2026-AABBCC",
            status: "PENDING_VERIFICATION",
            submissionHash: "same-hash",
          },
        ],
      });

      const normalized = normalizeRequirementSubmission(createValidPayload());
      const result = await createRequirementSubmission(db, {
        normalized,
        submissionHash: "same-hash",
        idempotencyKey: "idem-key-12345678",
      });

      expect(result).toEqual({
        referenceCode: "REQ-2026-AABBCC",
        status: "PENDING_VERIFICATION",
        idempotentReplay: true,
      });
    });

    it("throws IdempotencyConflictError when idempotencyKey is reused with different submissionHash", async () => {
      const { db } = createMockDb({
        existingByIdempotency: [
          {
            referenceCode: "REQ-2026-AABBCC",
            status: "PENDING_VERIFICATION",
            submissionHash: "original-hash",
          },
        ],
      });

      const normalized = normalizeRequirementSubmission(createValidPayload());
      await expect(
        createRequirementSubmission(db, {
          normalized,
          submissionHash: "different-hash",
          idempotencyKey: "idem-key-12345678",
        })
      ).rejects.toBeInstanceOf(IdempotencyConflictError);
    });

    it("throws DuplicateSubmissionError when matching submissionHash exists within cooldown window", async () => {
      const { db } = createMockDb({
        recentDuplicate: [{ id: "existing-req-1" }],
      });

      const normalized = normalizeRequirementSubmission(createValidPayload());
      await expect(
        createRequirementSubmission(db, {
          normalized,
          submissionHash: "dup-hash",
        })
      ).rejects.toBeInstanceOf(DuplicateSubmissionError);
    });

    it("enforces ALLOWED_STATUS_TRANSITIONS state machine", async () => {
      expect(isAllowedStatusTransition("PENDING_VERIFICATION", "VERIFIED")).toBe(true);
      expect(isAllowedStatusTransition("PENDING_VERIFICATION", "CONVERTED")).toBe(false);
      expect(isAllowedStatusTransition("CLOSED", "VERIFIED")).toBe(false);

      const mockDb = {
        transaction: vi.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
          cb({
            select: vi.fn(() => ({
              from: vi.fn(() => ({
                where: vi.fn(() => ({
                  limit: vi.fn(async () => [
                    {
                      id: "req-1",
                      referenceCode: "REQ-2026-112233",
                      status: "PENDING_VERIFICATION",
                    },
                  ]),
                })),
              })),
            })),
          })
        ),
      } as unknown as dbClientModule.DatabaseClient;

      await expect(
        recordRequirementStatusTransition(mockDb, {
          requirementId: "req-1",
          reviewerRef: "admin-1",
          newStatus: "CONVERTED",
        })
      ).rejects.toBeInstanceOf(InvalidStatusTransitionError);
    });
  });

  describe("POST /api/requirements", () => {
    it("returns 401 when unauthenticated", async () => {
      vi.mocked(getVerifiedSession).mockResolvedValueOnce(null);

      const res = await postRequirements(makeJsonRequest(createValidPayload()));
      expect(res.status).toBe(401);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error.code).toBe("UNAUTHENTICATED");
    });

    it("returns 403 when user profile is incomplete", async () => {
      vi.mocked(getVerifiedSession).mockResolvedValueOnce({
        ...ACTIVE_TEST_SESSION,
        user: {
          ...ACTIVE_TEST_SESSION.user,
          accountStatus: "PROFILE_INCOMPLETE",
          profileCompleted: false,
        },
        profile: null,
      });

      const res = await postRequirements(makeJsonRequest(createValidPayload()));
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.ok).toBe(false);
      expect(json.error.code).toBe("PROFILE_INCOMPLETE");
    });

    it("creates a requirement and returns 201 with referenceCode and PENDING_VERIFICATION", async () => {
      const { db, insertedRequirementsLog } = createMockDb({});
      vi.spyOn(dbClientModule, "getDb").mockReturnValue(db);

      const res = await postRequirements(makeJsonRequest(createValidPayload()));
      expect(res.status).toBe(201);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.data.referenceCode).toMatch(/^REQ-\d{4}-[0-9A-F]{6}$/);
      expect(json.data.status).toBe("PENDING_VERIFICATION");
      expect(typeof json.data.message).toBe("string");
      expect(insertedRequirementsLog[0]).toMatchObject({
        userId: ACTIVE_TEST_SESSION.user.id,
      });

      const serialized = JSON.stringify(json);
      expect(serialized).not.toContain("jane.doe@acme.com");
      expect(serialized).not.toContain("Acme Corp");
    });

    it("returns 200 on idempotent replay via Idempotency-Key header", async () => {
      const normalized = normalizeRequirementSubmission(createValidPayload());
      const { computeSubmissionHash } = await import("@/lib/requirements/normalization");
      const hash = computeSubmissionHash(normalized);

      const { db } = createMockDb({
        existingByIdempotency: [
          {
            referenceCode: "REQ-2026-REPLAY1",
            status: "PENDING_VERIFICATION",
            submissionHash: hash,
          },
        ],
      });
      vi.spyOn(dbClientModule, "getDb").mockReturnValue(db);

      const res = await postRequirements(
        makeJsonRequest(createValidPayload(), {
          headers: { "idempotency-key": "idem-header-123456" },
        })
      );
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.data.referenceCode).toBe("REQ-2026-REPLAY1");
    });

    it("returns 409 on idempotency conflict", async () => {
      const { db } = createMockDb({
        existingByIdempotency: [
          {
            referenceCode: "REQ-2026-CONFLICT",
            status: "PENDING_VERIFICATION",
            submissionHash: "different-hash-value",
          },
        ],
      });
      vi.spyOn(dbClientModule, "getDb").mockReturnValue(db);

      const res = await postRequirements(
        makeJsonRequest(createValidPayload(), {
          headers: { "idempotency-key": "idem-conflict-1234" },
        })
      );
      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.error.code).toBe("IDEMPOTENCY_CONFLICT");
    });

    it("returns 409 on duplicate submission within cooldown", async () => {
      const { db } = createMockDb({
        recentDuplicate: [{ id: "dup-id" }],
      });
      vi.spyOn(dbClientModule, "getDb").mockReturnValue(db);

      const res = await postRequirements(makeJsonRequest(createValidPayload()));
      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.error.code).toBe("DUPLICATE_SUBMISSION");
    });

    it("returns 400 for missing fields, invalid email, invalid category, missing requirementContact, and unconsented diagnosticSummary", async () => {
      const { db } = createMockDb({});
      vi.spyOn(dbClientModule, "getDb").mockReturnValue(db);

      // Missing fields
      const missingRes = await postRequirements(makeJsonRequest({ email: "a@b.com" }));
      expect(missingRes.status).toBe(400);

      // Invalid email
      const badEmailRes = await postRequirements(
        makeJsonRequest(createValidPayload({ email: "not-an-email" }))
      );
      expect(badEmailRes.status).toBe(400);

      // Invalid category
      const badCategoryRes = await postRequirements(
        makeJsonRequest({
          ...createValidPayload(),
          requirementCategory: "Unknown Category",
        })
      );
      expect(badCategoryRes.status).toBe(400);

      // Missing requirementContact consent
      const noConsentRes = await postRequirements(
        makeJsonRequest({
          ...createValidPayload(),
          consents: {
            ...createValidPayload().consents,
            requirementContact: false,
          },
        })
      );
      expect(noConsentRes.status).toBe(400);

      // Diagnostic summary attached without diagnosticAttachment consent
      const badDiagRes = await postRequirements(
        makeJsonRequest(
          createValidPayload({
            diagnosticSummary: {
              toolId: "JAS-TOOL-001",
              calculationVersion: "1.0.0",
              reportingPeriod: "monthly",
              currency: "USD",
              selectedMode: "gap",
              bottleneckCategories: ["ATTENDANCE_CONVERSION_GAP"],
              revenueGapBand: "$10k-$50k",
              meetingRequirementBand: "10-25",
              dealValueBand: "$10k-$25k",
              selectedActionTitles: ["Improve attendance rate"],
            },
          })
        )
      );
      expect(badDiagRes.status).toBe(400);
    });

    it("returns 400 when honeypot field is populated", async () => {
      const res = await postRequirements(
        makeJsonRequest(createValidPayload({ honeypot: "bot-filled" }))
      );
      expect(res.status).toBe(400);
    });

    it("returns 415 when Content-Type is not application/json", async () => {
      const req = new Request("http://localhost:3000/api/requirements", {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: "hello",
      });
      const res = await postRequirements(req);
      expect(res.status).toBe(415);
    });

    it("returns 413 for oversized payloads", async () => {
      const oversizedReq = makeJsonRequest(createValidPayload(), {
        headers: { "content-length": String(MAX_JSON_PAYLOAD_BYTES + 1) },
      });
      const resHeader = await postRequirements(oversizedReq);
      expect(resHeader.status).toBe(413);

      const hugeString = "a".repeat(MAX_JSON_PAYLOAD_BYTES + 100);
      const resBody = await postRequirements(
        makeJsonRequest(null, { rawBody: JSON.stringify({ hugeString }) })
      );
      expect(resBody.status).toBe(413);
    });

    it("returns 503 when database is unavailable", async () => {
      vi.spyOn(dbClientModule, "getDb").mockReturnValue(null);

      const res = await postRequirements(makeJsonRequest(createValidPayload()));
      expect(res.status).toBe(503);
      const json = await res.json();
      expect(json.error.code).toBe("DATABASE_UNAVAILABLE");
    });

    it("returns 500 without leaking SQL or stack traces when transaction fails", async () => {
      const { db } = createMockDb({
        throwInTransaction: new Error(
          "insert into business_requirements failed: column constraint error"
        ),
      });
      vi.spyOn(dbClientModule, "getDb").mockReturnValue(db);
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      const res = await postRequirements(makeJsonRequest(createValidPayload()));
      expect(res.status).toBe(500);
      const json = await res.json();
      expect(json.error.code).toBe("INTERNAL_ERROR");
      const serialized = JSON.stringify(json);
      expect(serialized).not.toContain("business_requirements");
      expect(serialized).not.toContain("constraint");
      expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    it("returns 429 after exceeding rate limit", async () => {
      const { db } = createMockDb({});
      vi.spyOn(dbClientModule, "getDb").mockReturnValue(db);

      for (let i = 0; i < 5; i += 1) {
        const res = await postRequirements(
          makeJsonRequest(createValidPayload(), { ip: "203.0.113.77" })
        );
        expect(res.status).toBe(201);
      }

      const limitedRes = await postRequirements(
        makeJsonRequest(createValidPayload(), { ip: "203.0.113.77" })
      );
      expect(limitedRes.status).toBe(429);
      const json = await limitedRes.json();
      expect(json.error.code).toBe("RATE_LIMITED");
    });
  });
});
