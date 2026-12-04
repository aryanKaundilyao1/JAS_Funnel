import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { AnalyticsPrivacyViolationError, recordAnalyticsEvent } from "@/lib/analytics/service";
import { getDb } from "@/lib/database/client";
import { toolEvents } from "@/lib/database/schema";
import type { AnalyticsEventInput } from "@/lib/validation/analytics";

const execFileAsync = promisify(execFile);

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());

describe.skipIf(!hasDatabaseUrl)(
  "PostgreSQL Integration — Privacy-Safe Tool Analytics Events",
  () => {
    const createdEventIds: string[] = [];

    beforeAll(async () => {
      await execFileAsync("node", ["scripts/db-migrate.mjs"], {
        env: process.env,
      });
    });

    afterAll(async () => {
      const db = getDb();
      if (!db || createdEventIds.length === 0) {
        return;
      }

      for (const id of createdEventIds) {
        await db.delete(toolEvents).where(eq(toolEvents.id, id));
      }
    });

    it("persists valid allowlisted tool_events without PII or financials", async () => {
      const db = getDb();
      expect(db).not.toBeNull();
      if (!db) return;

      const sessionNonce = `test-nonce-${Date.now()}`;
      const result = await recordAnalyticsEvent(
        {
          toolId: "JAS-TOOL-001",
          eventName: "tool_viewed",
          sessionNonce,
          attribution: {
            utmSource: "integration-test",
            utmMedium: "vitest",
          },
          metadata: {
            reportingPeriod: "quarterly",
            currency: "USD",
            mode: "gap",
            hasDiagnostics: true,
          },
        },
        db
      );

      createdEventIds.push(result.id);

      expect(result.status).toBe("RECORDED");
      expect(result.eventName).toBe("tool_viewed");

      const rows = await db.select().from(toolEvents).where(eq(toolEvents.id, result.id));
      expect(rows).toHaveLength(1);
      expect(rows[0]?.sessionNonce).toBe(sessionNonce);
      expect(rows[0]?.metadata).toMatchObject({
        reportingPeriod: "quarterly",
        currency: "USD",
        mode: "gap",
      });
    });

    it("rejects analytics payloads containing PII or raw calculator financials before DB write", async () => {
      const db = getDb();
      expect(db).not.toBeNull();
      if (!db) return;

      const sessionNonce = `test-rejected-${Date.now()}`;

      const payloadWithFinancials = {
        toolId: "JAS-TOOL-001",
        eventName: "calculation_updated",
        sessionNonce,
        metadata: {
          targetRevenue: 500000,
        },
      } as unknown as AnalyticsEventInput;

      await expect(recordAnalyticsEvent(payloadWithFinancials, db)).rejects.toBeInstanceOf(
        ZodError
      );

      const payloadWithEmailInMetadata: AnalyticsEventInput = {
        toolId: "JAS-TOOL-001",
        eventName: "tool_viewed",
        sessionNonce,
        metadata: {
          changedField: "user@example.com",
        },
      };

      await expect(recordAnalyticsEvent(payloadWithEmailInMetadata, db)).rejects.toBeInstanceOf(
        AnalyticsPrivacyViolationError
      );

      const persisted = await db
        .select()
        .from(toolEvents)
        .where(eq(toolEvents.sessionNonce, sessionNonce));
      expect(persisted).toHaveLength(0);
    });
  }
);
