import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/database/client";
import {
  businessContacts,
  businessRequirements,
  consentRecords,
  toolkitUserActivities,
  toolkitUserProfiles,
  toolkitUsers,
} from "@/lib/database/schema";
import {
  getUserDetailForOperator,
  getUserStats,
  listToolkitUsers,
  updateUserAccountStatusByOperator,
} from "@/lib/internal/user-management";
import {
  computeSubmissionHash,
  normalizeRequirementSubmission,
} from "@/lib/requirements/normalization";
import { createRequirementSubmission } from "@/lib/requirements/repository";
import {
  completeUserOnboarding,
  exportUserOwnData,
  recordUserActivity,
  requestAccountDeletion,
  updateUserProfile,
  upsertToolkitUserFromProvider,
} from "@/lib/users/repository";
import type { RequirementSubmissionInput } from "@/lib/validation/requirements";

const execFileAsync = promisify(execFile);
const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

describe.skipIf(!hasDatabaseUrl)(
  "PostgreSQL Integration — Toolkit Users, Profiles, Activities & Isolation",
  () => {
    const createdUserIds: string[] = [];
    const createdEmails: string[] = [];
    const runTag = `user_it_${Date.now()}`;

    beforeAll(async () => {
      await execFileAsync("node", ["scripts/db-migrate.mjs"], {
        env: process.env,
      });
    });

    afterAll(async () => {
      const db = getDb();
      if (!db) return;

      if (createdUserIds.length > 0) {
        await db.delete(consentRecords).where(inArray(consentRecords.userId, createdUserIds));
        await db
          .delete(businessRequirements)
          .where(inArray(businessRequirements.userId, createdUserIds));
        await db
          .delete(toolkitUserActivities)
          .where(inArray(toolkitUserActivities.userId, createdUserIds));
        await db
          .delete(toolkitUserProfiles)
          .where(inArray(toolkitUserProfiles.userId, createdUserIds));
        await db.delete(toolkitUsers).where(inArray(toolkitUsers.id, createdUserIds));
      }

      for (const email of createdEmails) {
        const contacts = await db
          .select({ id: businessContacts.id })
          .from(businessContacts)
          .where(eq(businessContacts.email, email));
        for (const c of contacts) {
          await db.delete(consentRecords).where(eq(consentRecords.contactId, c.id));
          await db.delete(businessRequirements).where(eq(businessRequirements.contactId, c.id));
          await db.delete(businessContacts).where(eq(businessContacts.id, c.id));
        }
      }
    });

    it("idempotently provisions users, completes onboarding without fake leads, and tracks sanitized activity", async () => {
      const db = getDb()!;
      const emailA = `${runTag}_alice@example.com`;
      createdEmails.push(emailA);

      // 1. First provisioning
      const provisioned1 = await upsertToolkitUserFromProvider(db, {
        authProvider: "local_test_harness",
        providerUserId: `${runTag}_provider_a`,
        email: `  ${emailA.toUpperCase()} `,
        emailVerified: true,
      });
      createdUserIds.push(provisioned1.id);

      expect(provisioned1.email).toBe(emailA);
      expect(provisioned1.accountStatus).toBe("PROFILE_INCOMPLETE");
      expect(provisioned1.profileCompleted).toBe(false);
      expect(provisioned1.staffRole).toBe("NONE");

      // 2. Onboarding transaction
      const onboarded = await completeUserOnboarding(db, provisioned1.id, {
        fullName: "Alice Founder",
        companyName: "Alpha Growth Co",
        designation: "Founder",
        phone: "+1 555 0199",
        country: "United States",
        industry: "B2B SaaS",
        acceptTerms: true,
        acknowledgePrivacy: true,
        policyVersion: "2026-12-v1",
      });

      expect(onboarded.user.profileCompleted).toBe(true);
      expect(onboarded.user.accountStatus).toBe("ACTIVE");
      expect(onboarded.profile.companyName).toBe("Alpha Growth Co");

      // Ensure NO fake business_contacts row was created for Alice during onboarding
      const fakeContacts = await db
        .select()
        .from(businessContacts)
        .where(eq(businessContacts.email, emailA));
      expect(fakeContacts).toHaveLength(0);

      // 3. Re-provisioning on subsequent login preserves ACTIVE + profileCompleted
      const provisioned2 = await upsertToolkitUserFromProvider(db, {
        authProvider: "local_test_harness",
        providerUserId: `${runTag}_provider_a`,
        email: emailA,
        emailVerified: true,
      });
      expect(provisioned2.id).toBe(provisioned1.id);
      expect(provisioned2.accountStatus).toBe("ACTIVE");
      expect(provisioned2.profileCompleted).toBe(true);

      // 4. Activity tracking strips forbidden PII/financial keys
      const act = await recordUserActivity(db, {
        userId: provisioned1.id,
        toolId: "JAS-TOOL-001",
        activityType: "CALCULATOR_COMPLETED",
        metadata: {
          mode: "bottom_up",
          email: "should-be-stripped@example.com",
          targetRevenue: 500000,
          dealValue: 25000,
          prospects: 1000,
        },
      });
      expect(act.activityType).toBe("CALCULATOR_COMPLETED");

      const storedActs = await db
        .select()
        .from(toolkitUserActivities)
        .where(eq(toolkitUserActivities.id, act.id));
      expect(storedActs[0]?.metadata).toEqual({ mode: "bottom_up" });

      // 5. Profile update
      const updatedProfile = await updateUserProfile(db, provisioned1.id, {
        designation: "Managing Partner",
        country: "Canada",
      });
      expect(updatedProfile.designation).toBe("Managing Partner");
      expect(updatedProfile.country).toBe("Canada");
    });

    it("associates requirements with userId and enforces strict 2-user isolation", async () => {
      const db = getDb()!;
      const emailB = `${runTag}_bob@example.com`;
      createdEmails.push(emailB);

      const userAId = createdUserIds[0]!;
      const userB = await upsertToolkitUserFromProvider(db, {
        authProvider: "local_test_harness",
        providerUserId: `${runTag}_provider_b`,
        email: emailB,
        emailVerified: true,
      });
      createdUserIds.push(userB.id);

      await completeUserOnboarding(db, userB.id, {
        fullName: "Bob Consultant",
        companyName: "Beta Advisory",
        designation: "Consultant",
        country: "United Kingdom",
        industry: "Consulting",
        acceptTerms: true,
        acknowledgePrivacy: true,
        policyVersion: "2026-12-v1",
      });

      const reqInput: RequirementSubmissionInput = {
        fullName: "Bob Consultant",
        email: emailB,
        companyName: "Beta Advisory",
        requirementCategory: "Lead generation",
        requirementDescription:
          "Looking to improve our enterprise pipeline qualification and win-rate tracking.",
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
          noticeVersion: "2026-12-v1",
        },
      };

      const normalized = normalizeRequirementSubmission(reqInput, { userId: userB.id });
      const submissionHash = computeSubmissionHash(normalized);
      const reqResult = await createRequirementSubmission(db, {
        normalized,
        submissionHash,
        userId: userB.id,
      });

      // Verify User A's export does NOT contain User B's requirement or consents
      const exportA = await exportUserOwnData(db, userAId);
      const exportB = await exportUserOwnData(db, userB.id);

      expect(exportA.user.id).toBe(userAId);
      expect(exportA.requirements.some((r) => r.referenceCode === reqResult.referenceCode)).toBe(
        false
      );
      expect(exportB.requirements.some((r) => r.referenceCode === reqResult.referenceCode)).toBe(
        true
      );
      expect(exportA.consentRecords.length).toBeGreaterThanOrEqual(3);
      expect(exportA.activitySummary.countsByType.PROFILE_COMPLETED).toBe(1);
    });

    it("supports internal user management queries, filters, and status updates", async () => {
      const db = getDb()!;
      const operator = {
        operatorId: "op-integration-1",
        role: "ADMIN" as const,
        authSource: "OPERATOR_CLI" as const,
      };

      const stats = await getUserStats(operator, db);
      expect(stats.totalUsers).toBeGreaterThanOrEqual(2);
      expect(stats.linkedRequirementsCount).toBeGreaterThanOrEqual(1);

      const filtered = await listToolkitUsers(
        operator,
        { company: "Alpha Growth", country: "Canada" },
        db
      );
      expect(filtered.some((u) => u.id === createdUserIds[0])).toBe(true);
      expect(filtered.some((u) => u.id === createdUserIds[1])).toBe(false);

      const detail = await getUserDetailForOperator(operator, createdUserIds[1]!, db);
      expect(detail).not.toBeNull();
      expect(detail?.requirementCount).toBe(1);
      expect(detail?.contactPermissions.length).toBeGreaterThanOrEqual(3);

      // Account deletion request + operator restriction
      const deletedReq = await requestAccountDeletion(db, createdUserIds[1]!);
      expect(deletedReq.accountStatus).toBe("DELETION_REQUESTED");
      expect(deletedReq.deletionRequestedAt).not.toBeNull();

      const opUpdate = await updateUserAccountStatusByOperator(
        operator,
        { userId: createdUserIds[1]!, newStatus: "DELETED", reason: "User requested erasure" },
        db
      );
      expect(opUpdate.previousStatus).toBe("DELETION_REQUESTED");
      expect(opUpdate.newStatus).toBe("DELETED");
    });
  }
);
