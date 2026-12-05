import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/database/client";
import { businessContacts, businessRequirements, consentRecords } from "@/lib/database/schema";
import {
  computeSubmissionHash,
  normalizeRequirementSubmission,
} from "@/lib/requirements/normalization";
import {
  createRequirementSubmission,
  DuplicateSubmissionError,
  IdempotencyConflictError,
  listRequirementsForReview,
  recordRequirementStatusTransition,
} from "@/lib/requirements/repository";
import type { RequirementSubmissionInput } from "@/lib/validation/requirements";

const execFileAsync = promisify(execFile);

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

function buildTestInput(
  email: string,
  description: string,
  companyName = "Integration Test Co"
): RequirementSubmissionInput {
  return {
    fullName: "Integration Tester",
    email,
    companyName,
    requirementCategory: "Customer acquisition",
    requirementDescription: description,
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
  };
}

describe.skipIf(!hasDatabaseUrl)(
  "PostgreSQL Integration — Migrations, Requirements, Contacts & Consents",
  () => {
    const createdEmails: string[] = [];

    beforeAll(async () => {
      await execFileAsync("node", ["scripts/db-migrate.mjs"], {
        env: process.env,
      });
    });

    afterAll(async () => {
      const db = getDb();
      if (!db || createdEmails.length === 0) {
        return;
      }

      for (const email of createdEmails) {
        const contacts = await db
          .select({ id: businessContacts.id })
          .from(businessContacts)
          .where(eq(businessContacts.email, email));

        for (const contact of contacts) {
          await db.delete(consentRecords).where(eq(consentRecords.contactId, contact.id));
          await db
            .delete(businessRequirements)
            .where(eq(businessRequirements.contactId, contact.id));
          await db.delete(businessContacts).where(eq(businessContacts.id, contact.id));
        }
      }
    });

    it("persists contact, requirement, and 7 consent rows atomically and supports repeat contact without overwriting identity", async () => {
      const db = getDb();
      expect(db).not.toBeNull();
      if (!db) return;

      const testEmail = `integration-${Date.now()}@example.com`;
      createdEmails.push(testEmail);

      const firstInput = buildTestInput(
        testEmail,
        "First integration requirement for customer acquisition.",
        "Original Company Name"
      );
      const firstNormalized = normalizeRequirementSubmission(firstInput);
      const firstHash = computeSubmissionHash(firstNormalized);
      const idempotencyKey = `integ-idem-${Date.now()}`;

      const firstResult = await createRequirementSubmission(db, {
        normalized: firstNormalized,
        submissionHash: firstHash,
        idempotencyKey,
      });

      expect(firstResult.status).toBe("PENDING_VERIFICATION");
      expect(firstResult.idempotentReplay).toBe(false);

      // Idempotent replay
      const replayResult = await createRequirementSubmission(db, {
        normalized: firstNormalized,
        submissionHash: firstHash,
        idempotencyKey,
      });
      expect(replayResult.idempotentReplay).toBe(true);
      expect(replayResult.referenceCode).toBe(firstResult.referenceCode);

      // Idempotency conflict with different payload
      const secondInput = buildTestInput(
        testEmail,
        "Second distinct integration requirement for lead generation.",
        "Attempted Overwrite Company"
      );
      const secondNormalized = normalizeRequirementSubmission(secondInput);
      const secondHash = computeSubmissionHash(secondNormalized);

      await expect(
        createRequirementSubmission(db, {
          normalized: secondNormalized,
          submissionHash: secondHash,
          idempotencyKey,
        })
      ).rejects.toBeInstanceOf(IdempotencyConflictError);

      // Duplicate submission within cooldown
      await expect(
        createRequirementSubmission(db, {
          normalized: firstNormalized,
          submissionHash: firstHash,
        })
      ).rejects.toBeInstanceOf(DuplicateSubmissionError);

      // Repeat contact with new requirement (no overwrite of companyName)
      const secondResult = await createRequirementSubmission(db, {
        normalized: secondNormalized,
        submissionHash: secondHash,
      });
      expect(secondResult.referenceCode).not.toBe(firstResult.referenceCode);

      const contactRows = await db
        .select()
        .from(businessContacts)
        .where(eq(businessContacts.email, testEmail));
      expect(contactRows).toHaveLength(1);
      expect(contactRows[0]?.companyName).toBe("Original Company Name");

      const contactId = contactRows[0]!.id;
      const reqRows = await db
        .select()
        .from(businessRequirements)
        .where(eq(businessRequirements.contactId, contactId));
      expect(reqRows).toHaveLength(2);

      const consentRows = await db
        .select()
        .from(consentRecords)
        .where(eq(consentRecords.contactId, contactId));
      expect(consentRows).toHaveLength(14);

      const listed = await listRequirementsForReview(db, { limit: 10 });
      expect(listed.length).toBeGreaterThanOrEqual(2);

      const transition = await recordRequirementStatusTransition(db, {
        requirementId: reqRows[0]!.id,
        reviewerRef: "integration-reviewer",
        newStatus: "VERIFIED",
        notes: "Verified during integration test",
      });
      expect(transition.requirement?.status).toBe("VERIFIED");
      expect(transition.review?.previousStatus).toBe("PENDING_VERIFICATION");
    });

    it("persists optional diagnostic attachment when diagnosticAttachment consent is true", async () => {
      const db = getDb();
      expect(db).not.toBeNull();
      if (!db) return;

      const testEmail = `test-diag-${Date.now()}@example.com`;
      createdEmails.push(testEmail);

      const inputWithDiagnostic: RequirementSubmissionInput = {
        ...buildTestInput(
          testEmail,
          "Integration requirement with optional diagnostic attachment."
        ),
        consents: {
          requirementContact: true,
          diagnosticAttachment: true,
          communityInterest: false,
          contributorInterest: false,
          providerInterest: false,
          marketingOptIn: false,
          thirdPartyIntro: false,
          noticeVersion: "2026-01",
        },
        diagnosticSummary: {
          toolId: "JAS-TOOL-001",
          calculationVersion: "1.0.0",
          reportingPeriod: "quarterly",
          currency: "USD",
          selectedMode: "gap",
          bottleneckCategories: ["INSUFFICIENT_MEETING_VOLUME", "QUALIFICATION_CONVERSION_GAP"],
          revenueGapBand: "100K_TO_500K",
          meetingRequirementBand: "10_TO_25_PER_MONTH",
          dealValueBand: "25K_TO_100K",
          selectedActionTitles: ["Increase outbound meeting cadence"],
        },
      };

      const normalized = normalizeRequirementSubmission(inputWithDiagnostic);
      const submissionHash = computeSubmissionHash(normalized);

      const result = await createRequirementSubmission(db, {
        normalized,
        submissionHash,
      });

      expect(result.status).toBe("PENDING_VERIFICATION");

      const reqRows = await db
        .select()
        .from(businessRequirements)
        .where(eq(businessRequirements.referenceCode, result.referenceCode));

      expect(reqRows).toHaveLength(1);
      expect(reqRows[0]?.diagnosticSummary).toMatchObject({
        toolId: "JAS-TOOL-001",
        revenueGapBand: "100K_TO_500K",
      });

      const diagConsents = await db
        .select()
        .from(consentRecords)
        .where(eq(consentRecords.requirementId, reqRows[0]!.id));
      const diagRow = diagConsents.find((row) => row.purpose === "DIAGNOSTIC_ATTACHMENT");
      expect(diagRow?.granted).toBe(true);
    });

    it("rolls back contact and consent inserts when requirement insert fails inside the transaction", async () => {
      const db = getDb();
      expect(db).not.toBeNull();
      if (!db) return;

      const testEmail = `test-rollback-${Date.now()}@example.com`;
      createdEmails.push(testEmail);

      const invalidInput: RequirementSubmissionInput = {
        ...buildTestInput(
          testEmail,
          "Requirement referencing non-existent tool for rollback test."
        ),
        sourceToolId: "JAS-TOOL-DOES-NOT-EXIST",
      };

      const normalized = normalizeRequirementSubmission(invalidInput);
      const submissionHash = computeSubmissionHash(normalized);

      await expect(
        createRequirementSubmission(db, {
          normalized,
          submissionHash,
        })
      ).rejects.toThrow();

      const contactRows = await db
        .select()
        .from(businessContacts)
        .where(eq(businessContacts.email, testEmail));
      expect(contactRows).toHaveLength(0);
    });

    it("persists durable submissionEntryPoint ('quick_enquiry' vs 'detailed_form') and optional international phone", async () => {
      const db = getDb();
      expect(db).not.toBeNull();
      if (!db) return;

      const quickEmail = `test-entry-quick-${Date.now()}@example.com`;
      const detailedEmail = `test-entry-detailed-${Date.now()}@example.com`;
      createdEmails.push(quickEmail, detailedEmail);

      const quickInput: RequirementSubmissionInput = {
        ...buildTestInput(quickEmail, "Quick enquiry integration test with international phone."),
        phone: "+91 98765 43210",
        submissionEntryPoint: "quick_enquiry",
      };
      const quickNormalized = normalizeRequirementSubmission(quickInput);
      const quickResult = await createRequirementSubmission(db, {
        normalized: quickNormalized,
        submissionHash: computeSubmissionHash(quickNormalized),
      });

      const detailedInput: RequirementSubmissionInput = {
        ...buildTestInput(detailedEmail, "Detailed form integration test without phone."),
        submissionEntryPoint: "detailed_form",
      };
      const detailedNormalized = normalizeRequirementSubmission(detailedInput);
      const detailedResult = await createRequirementSubmission(db, {
        normalized: detailedNormalized,
        submissionHash: computeSubmissionHash(detailedNormalized),
      });

      const [quickReq] = await db
        .select()
        .from(businessRequirements)
        .where(eq(businessRequirements.referenceCode, quickResult.referenceCode));
      expect(quickReq?.submissionEntryPoint).toBe("quick_enquiry");

      const [quickContact] = await db
        .select()
        .from(businessContacts)
        .where(eq(businessContacts.email, quickEmail));
      expect(quickContact?.phone).toBe("+91 98765 43210");

      const [detailedReq] = await db
        .select()
        .from(businessRequirements)
        .where(eq(businessRequirements.referenceCode, detailedResult.referenceCode));
      expect(detailedReq?.submissionEntryPoint).toBe("detailed_form");

      const [detailedContact] = await db
        .select()
        .from(businessContacts)
        .where(eq(businessContacts.email, detailedEmail));
      expect(detailedContact?.phone).toBeNull();

      const reviewItems = await listRequirementsForReview(db, { limit: 20 });
      const listedQuick = reviewItems.find(
        (item) => item.referenceCode === quickResult.referenceCode
      );
      const listedDetailed = reviewItems.find(
        (item) => item.referenceCode === detailedResult.referenceCode
      );
      expect(listedQuick?.submissionEntryPoint).toBe("quick_enquiry");
      expect(listedDetailed?.submissionEntryPoint).toBe("detailed_form");
    });
  }
);
