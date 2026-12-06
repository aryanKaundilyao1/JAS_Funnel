import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import {
  businessContacts,
  businessRequirements,
  consentRecords,
  networkInterests,
  rateLimitBuckets,
  requirementReviews,
  researchContributions,
  toolkitUserActivities,
  toolkitUserProfiles,
  toolkitUsers,
  toolEvents,
  toolRegistry,
} from "@/lib/database/schema";

const execFileAsync = promisify(execFile);

const ROOT_DIR = process.cwd();

function buildEnvWithoutDatabaseUrl(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.DATABASE_URL;
  delete env.DB_STRICT;
  return env;
}

describe("Database CLI Scripts (without DATABASE_URL)", () => {
  it("scripts/db-check.mjs (non-strict) exits 0 when DATABASE_URL is unset", async () => {
    const { stdout } = await execFileAsync("node", ["scripts/db-check.mjs"], {
      cwd: ROOT_DIR,
      env: buildEnvWithoutDatabaseUrl(),
    });

    expect(stdout).toContain("DATABASE_URL is not set");
  });

  it("scripts/db-check.mjs --strict exits non-zero when DATABASE_URL is unset", async () => {
    let exitCode = 0;
    let combinedOutput = "";

    try {
      await execFileAsync("node", ["scripts/db-check.mjs", "--strict"], {
        cwd: ROOT_DIR,
        env: buildEnvWithoutDatabaseUrl(),
      });
    } catch (error) {
      const err = error as { code?: number; stdout?: string; stderr?: string };
      exitCode = err.code ?? 1;
      combinedOutput = `${err.stdout ?? ""}\n${err.stderr ?? ""}`;
    }

    expect(exitCode).toBe(1);
    expect(combinedOutput).toContain("DATABASE_URL is not configured (strict mode).");
  });

  it("scripts/db-migrate.mjs --status exits 0 when DATABASE_URL is unset in non-strict mode", async () => {
    const { stdout } = await execFileAsync("node", ["scripts/db-migrate.mjs", "--status"], {
      cwd: ROOT_DIR,
      env: buildEnvWithoutDatabaseUrl(),
    });

    expect(stdout).toContain("DATABASE_URL is not set");
  });

  it("scripts/db-migrate.mjs --strict exits non-zero when DATABASE_URL is unset", async () => {
    let exitCode = 0;
    let combinedOutput = "";

    try {
      await execFileAsync("node", ["scripts/db-migrate.mjs", "--strict"], {
        cwd: ROOT_DIR,
        env: buildEnvWithoutDatabaseUrl(),
      });
    } catch (error) {
      const err = error as { code?: number; stdout?: string; stderr?: string };
      exitCode = err.code ?? 1;
      combinedOutput = `${err.stdout ?? ""}\n${err.stderr ?? ""}`;
    }

    expect(exitCode).toBe(1);
    expect(combinedOutput).toContain("DATABASE_URL is not configured (strict mode).");
  });
});

describe("Database Schema Consistency (Drizzle vs SQL Migrations)", () => {
  const drizzleTables = [
    toolRegistry,
    businessContacts,
    businessRequirements,
    networkInterests,
    consentRecords,
    toolEvents,
    researchContributions,
    requirementReviews,
    rateLimitBuckets,
    toolkitUsers,
    toolkitUserProfiles,
    toolkitUserActivities,
  ];

  it("matches all 12 Drizzle table names and columns against 0001 through 0005 SQL migrations", async () => {
    const migration0001 = await readFile(
      path.join(ROOT_DIR, "database/migrations/0001_initial_schema.sql"),
      "utf8"
    );
    const migration0002 = await readFile(
      path.join(ROOT_DIR, "database/migrations/0002_phase3a_idempotency_and_indexes.sql"),
      "utf8"
    );
    const migration0003 = await readFile(
      path.join(ROOT_DIR, "database/migrations/0003_phase6_rate_limit_buckets.sql"),
      "utf8"
    );
    const migration0004 = await readFile(
      path.join(ROOT_DIR, "database/migrations/0004_submission_entry_point.sql"),
      "utf8"
    );
    const migration0005 = await readFile(
      path.join(ROOT_DIR, "database/migrations/0005_toolkit_auth_and_profiles.sql"),
      "utf8"
    );

    const createTableMatches = [
      ...Array.from(
        migration0001.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-z_]+)\s*\(([\s\S]*?)\);/g)
      ),
      ...Array.from(
        migration0003.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-z_]+)\s*\(([\s\S]*?)\);/g)
      ),
      ...Array.from(
        migration0005.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-z_]+)\s*\(([\s\S]*?)\);/g)
      ),
    ];
    expect(createTableMatches).toHaveLength(12);

    const sqlColumnsByTable = new Map<string, Set<string>>();

    for (const match of createTableMatches) {
      const tableName = match[1]!;
      const body = match[2]!;
      const columns = new Set<string>();

      for (const rawLine of body.split("\n")) {
        const line = rawLine.trim();
        if (!line || line.startsWith("--") || line.startsWith("CONSTRAINT")) {
          continue;
        }
        const colMatch = line.match(/^([a-z_]+)\s+/);
        if (colMatch) {
          columns.add(colMatch[1]!);
        }
      }
      sqlColumnsByTable.set(tableName, columns);
    }

    const alterTableMatches = [
      ...Array.from(migration0002.matchAll(/ALTER TABLE\s+([a-z_]+)\s+([\s\S]*?);/g)),
      ...Array.from(migration0004.matchAll(/ALTER TABLE\s+([a-z_]+)\s+([\s\S]*?);/g)),
      ...Array.from(migration0005.matchAll(/ALTER TABLE\s+([a-z_]+)\s+([\s\S]*?);/g)),
    ];
    for (const match of alterTableMatches) {
      const tableName = match[1]!;
      const body = match[2]!;
      const tableCols = sqlColumnsByTable.get(tableName);
      expect(tableCols).toBeDefined();
      for (const addColMatch of body.matchAll(/ADD COLUMN IF NOT EXISTS\s+([a-z_]+)\s+/g)) {
        tableCols!.add(addColMatch[1]!);
      }
    }

    expect(drizzleTables).toHaveLength(12);

    for (const table of drizzleTables) {
      const config = getTableConfig(table);
      const sqlCols = sqlColumnsByTable.get(config.name);
      expect(sqlCols, `Missing SQL table for ${config.name}`).toBeDefined();

      const drizzleColNames = config.columns.map((col) => col.name).sort();
      const sqlColNames = Array.from(sqlCols!).sort();

      expect(drizzleColNames).toEqual(sqlColNames);
    }
  });
});
