import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/database/client";
import { businessContacts, consentRecords, networkInterests } from "@/lib/database/schema";
import { DuplicateSubmissionError, registerNetworkInterest } from "@/lib/network/service";
import type { NetworkInterestInput } from "@/lib/validation/network";
import type { NetworkInterestType } from "@/types/network";

const execFileAsync = promisify(execFile);

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

function buildNetworkInput(interestType: NetworkInterestType, email: string): NetworkInterestInput {
  return {
    interestType,
    fullName: `Test ${interestType} Member`,
    email,
    companyName: `Test ${interestType} Co`,
    designation: "Director",
    linkedinUrl: "https://www.linkedin.com/in/test-network-member",
    expertiseIndustries: ["B2B SaaS"],
    geographicCoverage: ["North America"],
    opportunityCategories: ["Customer acquisition"],
    capabilitiesSummary: `Capabilities summary for ${interestType} integration test.`,
    sourceToolId: "JAS-TOOL-001",
    guidelinesAccepted: true,
    noticeVersion: "2026-01",
    honeypot: "",
  };
}

describe.skipIf(!hasDatabaseUrl)("PostgreSQL Integration — Network Interests & Consents", () => {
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
        await db.delete(networkInterests).where(eq(networkInterests.contactId, contact.id));
        await db.delete(businessContacts).where(eq(businessContacts.id, contact.id));
      }
    }
  });

  it("persists COMMUNITY, CONTRIBUTOR, and SERVICE_PROVIDER interests with NET- references and consent records", async () => {
    const db = getDb();
    expect(db).not.toBeNull();
    if (!db) return;

    const cases: Array<{ type: NetworkInterestType; expectedPurpose: string }> = [
      { type: "COMMUNITY", expectedPurpose: "COMMUNITY_INTEREST" },
      { type: "CONTRIBUTOR", expectedPurpose: "CONTRIBUTOR_INTEREST" },
      { type: "SERVICE_PROVIDER", expectedPurpose: "PROVIDER_INTEREST" },
    ];

    for (const { type, expectedPurpose } of cases) {
      const email = `test-net-${type.toLowerCase()}-${Date.now()}@example.com`;
      createdEmails.push(email);

      const input = buildNetworkInput(type, email);
      const result = await registerNetworkInterest(input, db);

      expect(result.interestType).toBe(type);
      expect(result.status).toBe("REGISTERED");
      expect(result.referenceCode).toMatch(/^NET-\d{4}-[A-F0-9]{6}$/);

      const contactRows = await db
        .select()
        .from(businessContacts)
        .where(eq(businessContacts.email, email));
      expect(contactRows).toHaveLength(1);
      const contactId = contactRows[0]!.id;

      const interestRows = await db
        .select()
        .from(networkInterests)
        .where(eq(networkInterests.referenceCode, result.referenceCode));
      expect(interestRows).toHaveLength(1);
      expect(interestRows[0]?.interestType).toBe(type);
      expect(interestRows[0]?.contactId).toBe(contactId);

      const consents = await db
        .select()
        .from(consentRecords)
        .where(eq(consentRecords.contactId, contactId));
      expect(consents).toHaveLength(1);
      expect(consents[0]?.purpose).toBe(expectedPurpose);
      expect(consents[0]?.granted).toBe(true);
      expect(consents[0]?.requirementId).toBeNull();
    }
  });

  it("rejects duplicate network registration within cooldown", async () => {
    const db = getDb();
    expect(db).not.toBeNull();
    if (!db) return;

    const email = `test-net-dup-${Date.now()}@example.com`;
    createdEmails.push(email);

    const input = buildNetworkInput("CONTRIBUTOR", email);
    const firstResult = await registerNetworkInterest(input, db);
    expect(firstResult.referenceCode).toMatch(/^NET-/);

    await expect(registerNetworkInterest(input, db)).rejects.toBeInstanceOf(
      DuplicateSubmissionError
    );
  });
});
