import { describe, expect, it } from "vitest";
import { evaluateRecordRetention, RETENTION_POLICY_STATUS } from "@/lib/consent/retention";
import {
  executeAuthorizedDeletionRequest,
  executeConsentWithdrawal,
} from "@/lib/consent/withdrawal";
import type { DatabaseClient } from "@/lib/database/client";
import {
  buildJasRequirementTransferV1,
  DeferredJasConnectAdapter,
  JAS_TRANSFER_SCHEMA_VERSION_V1,
  UNVERIFIED_TARGET_MAPPING_NOTE,
} from "@/lib/integrations/jas-adapter";
import { UnauthorizedOperatorError, type OperatorContext } from "@/lib/internal/authorization";
import type { ConsentRecord } from "@/types/analytics";
import type { BusinessContact, BusinessRequirement } from "@/types/requirements";

const ADMIN_OP: OperatorContext = {
  operatorId: "op-admin-01",
  role: "ADMIN",
  authSource: "VERIFIED_INTERNAL_AUTH",
};

const REVIEWER_OP: OperatorContext = {
  operatorId: "op-reviewer-01",
  role: "REVIEWER",
  authSource: "OPERATOR_CLI",
};

describe("Retention policy & consent withdrawal", () => {
  it("evaluates retention as PENDING_LEGAL_POLICY and never auto-purges", () => {
    expect(RETENTION_POLICY_STATUS).toBe("PENDING_LEGAL_POLICY");
    const result = evaluateRecordRetention({
      recordClass: "BUSINESS_REQUIREMENT",
      createdAt: "2025-01-01T00:00:00Z",
      optionalConsentWithdrawn: true,
    });

    expect(result.policyStatus).toBe("PENDING_LEGAL_POLICY");
    expect(result.autoPurgePermitted).toBe(false);
    expect(result.action).toBe("RETAIN_PENDING_POLICY");
    expect(result.optionalConsentWithdrawalErasesRequirement).toBe(false);
  });

  it("preserves requirement records when withdrawing optional marketing/network consent", async () => {
    const mockDb = {
      update: () => ({
        set: () => ({
          where: () => ({
            returning: async () => [{ id: "consent-1" }],
          }),
        }),
      }),
    } as unknown as DatabaseClient;

    const result = await executeConsentWithdrawal(
      REVIEWER_OP,
      {
        contactId: "contact-1",
        purpose: "MARKETING_OPT_IN",
      },
      mockDb
    );

    expect(result.updatedCount).toBe(1);
    expect(result.requirementRecordsPreserved).toBe(true);
    expect(result.isOptionalConsentPurpose).toBe(true);
  });

  it("requires ADMIN for deletion requests and never executes automated deletion", async () => {
    await expect(
      executeAuthorizedDeletionRequest(REVIEWER_OP, {
        contactId: "contact-1",
        requestedBy: "user",
      })
    ).rejects.toThrow(UnauthorizedOperatorError);

    const res = await executeAuthorizedDeletionRequest(ADMIN_OP, {
      contactId: "contact-1",
      requestedBy: "op-admin-01",
      reason: "User request",
    });

    expect(res.policyStatus).toBe("PENDING_OPERATIONAL_POLICY");
    expect(res.accepted).toBe(false);
  });
});

describe("JAS Connect Adapter & JasRequirementTransferV1", () => {
  const sampleContact: BusinessContact = {
    id: "contact-1",
    fullName: "Asha Rao",
    email: "asha@acme.example",
    companyName: "Acme Corp",
    designation: "VP Growth",
    phone: "+1-555-0100",
    companyWebsite: "https://acme.example",
    industry: "SaaS",
    country: "US",
    companySize: "51-200",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  const sampleRequirement: BusinessRequirement = {
    id: "req-1",
    referenceCode: "REQ-2026-ABCDEF",
    contactId: "contact-1",
    sourceToolId: "JAS-TOOL-001",
    toolVersion: "1.0.0",
    category: "Lead generation",
    description: "Need B2B outbound pipeline generation for North America enterprise segment.",
    budgetRange: "$10k-$25k",
    budgetCurrency: "USD",
    purchaseTimeline: "Within 30 days",
    desiredOutcome: "15 qualified enterprise demos per month",
    diagnosticSummary: { revenueGapBand: "250k-500k" },
    status: "VERIFIED",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  const sampleConsents: ConsentRecord[] = [
    {
      id: "c-1",
      contactId: "contact-1",
      requirementId: "req-1",
      purpose: "REQUIREMENT_CONTACT",
      granted: true,
      noticeVersion: "1.0.0",
      grantedAt: "2026-01-01T00:00:00Z",
      withdrawnAt: null,
    },
  ];

  it("builds versioned JasRequirementTransferV1 with provenance and unverified mapping note", () => {
    const transfer = buildJasRequirementTransferV1({
      contact: sampleContact,
      requirement: sampleRequirement,
      consents: sampleConsents,
      now: new Date("2026-02-01T00:00:00Z"),
    });

    expect(transfer.schemaVersion).toBe(JAS_TRANSFER_SCHEMA_VERSION_V1);
    expect(transfer.schemaVersion).toBe("1.0.0");
    expect(transfer.idempotencyKey).toBe("jas-transfer-v1:REQ-2026-ABCDEF:VERIFIED");
    expect(transfer.provenance).toBe("INTERNALLY_REVIEWED");
    expect(transfer.unverifiedTargetMappingNote).toBe(UNVERIFIED_TARGET_MAPPING_NOTE);
    expect(transfer.consentVerified).toBe(true);
    expect(transfer.createdAt).toBe("2026-02-01T00:00:00.000Z");
  });

  it("keeps DeferredJasConnectAdapter strictly no-op", async () => {
    const adapter = new DeferredJasConnectAdapter();
    const res = await adapter.syncVerifiedRequirement(
      sampleContact,
      sampleRequirement,
      sampleConsents
    );
    expect(res.synced).toBe(false);
    expect(res.reason).toContain("DEFERRED");
  });
});
