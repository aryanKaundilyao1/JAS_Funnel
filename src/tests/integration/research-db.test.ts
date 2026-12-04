import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/database/client";
import { businessContacts, researchContributions } from "@/lib/database/schema";
import { ResearchPrivacyViolationError, submitResearchContribution } from "@/lib/research/service";

const execFileAsync = promisify(execFile);

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

describe.skipIf(!hasDatabaseUrl)(
  "PostgreSQL Integration — Banded Research Contributions & Contact Isolation",
  () => {
    const createdContributionIds: string[] = [];

    beforeAll(async () => {
      await execFileAsync("node", ["scripts/db-migrate.mjs"], {
        env: process.env,
      });
    });

    afterAll(async () => {
      const db = getDb();
      if (!db || createdContributionIds.length === 0) {
        return;
      }

      for (const id of createdContributionIds) {
        await db.delete(researchContributions).where(eq(researchContributions.id, id));
      }
    });

    it("persists banded research contribution without touching business_contacts", async () => {
      const db = getDb();
      expect(db).not.toBeNull();
      if (!db) return;

      const matchingContacts = await db
        .select()
        .from(businessContacts)
        .where(eq(businessContacts.industry, "test-b2b-saas"));
      expect(matchingContacts).toHaveLength(0);

      const result = await submitResearchContribution(
        {
          toolId: "JAS-TOOL-001",
          toolVersion: "1.0.0",
          currency: "USD",
          industry: "test-b2b-saas",
          companySizeBand: "11_TO_50",
          market: "North America",
          dealValueBand: "25K_TO_100K",
          revenueGapBand: "100K_TO_500K",
          meetingVolumeBand: "10_TO_25_PER_MONTH",
          qualificationRateBand: "25_TO_50_PCT",
          winRateBand: "10_TO_25_PCT",
          salesTeamSizeBand: "2_TO_5",
          primaryBottleneck: "Meeting Volume",
          noticeVersion: "2026-01",
          researchConsent: true,
        },
        db
      );

      createdContributionIds.push(result.id);

      expect(result.status).toBe("RECORDED");
      expect(result.toolId).toBe("JAS-TOOL-001");

      const rows = await db
        .select()
        .from(researchContributions)
        .where(eq(researchContributions.id, result.id));
      expect(rows).toHaveLength(1);
      expect(rows[0]?.industry).toBe("test-b2b-saas");
      expect(rows[0]?.revenueGapBand).toBe("100K_TO_500K");
      expect(rows[0]).not.toHaveProperty("contactId");
      expect(rows[0]).not.toHaveProperty("requirementId");

      const afterContacts = await db
        .select()
        .from(businessContacts)
        .where(eq(businessContacts.industry, "test-b2b-saas"));
      expect(afterContacts).toHaveLength(0);
    });

    it("rejects research contributions containing embedded email addresses", async () => {
      const db = getDb();
      expect(db).not.toBeNull();
      if (!db) return;

      await expect(
        submitResearchContribution(
          {
            toolId: "JAS-TOOL-001",
            industry: "leak@example.com",
            noticeVersion: "2026-01",
            researchConsent: true,
          },
          db
        )
      ).rejects.toBeInstanceOf(ResearchPrivacyViolationError);
    });
  }
);
