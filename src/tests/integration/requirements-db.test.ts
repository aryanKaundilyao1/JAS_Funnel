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
  }
);
