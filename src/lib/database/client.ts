import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getServerEnv } from "@/lib/env";
import type { DatabaseHealthStatus } from "@/types/api";
import * as schema from "./schema";

export type DatabaseClient = NodePgDatabase<typeof schema>;

export type DatabaseSchemaReadiness = "ready" | "missing_schema" | "unconfigured" | "unavailable";

const DEFAULT_POOL_MAX = process.env.NODE_ENV === "production" ? 5 : 10;
const MIN_POOL_MAX = 1;
const MAX_POOL_MAX = 100;

const globalForDb = globalThis as unknown as {
  __jasPgPool?: Pool;
  __jasDrizzleDb?: DatabaseClient;
};

function getBoundedPoolMax(): number {
  const raw = process.env.DATABASE_POOL_MAX?.trim();
  if (!raw) {
    return DEFAULT_POOL_MAX;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < MIN_POOL_MAX) {
    return DEFAULT_POOL_MAX;
  }
  return Math.min(MAX_POOL_MAX, parsed);
}

/**
 * Returns true if DATABASE_URL is configured in the server environment.
 */
export function isDatabaseConfigured(): boolean {
  if (typeof window !== "undefined") {
    return false;
  }
  const env = getServerEnv();
  return Boolean(env.DATABASE_URL);
}

/**
 * Returns the singleton Drizzle PostgreSQL client, or null if DATABASE_URL is unset.
 * Safe for local calculator-only development without PostgreSQL.
 */
export function getDb(): DatabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("getDb() must only be called on the server.");
  }

  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    return null;
  }

  if (!globalForDb.__jasPgPool) {
    globalForDb.__jasPgPool = new Pool({
      connectionString: env.DATABASE_URL,
      max: getBoundedPoolMax(),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      statement_timeout: 10_000,
    });
  }

  if (!globalForDb.__jasDrizzleDb) {
    globalForDb.__jasDrizzleDb = drizzle(globalForDb.__jasPgPool, { schema });
  }

  return globalForDb.__jasDrizzleDb;
}

/**
 * Probes PostgreSQL connectivity without leaking connection strings or credentials.
 */
export async function checkDatabaseConnection(): Promise<DatabaseHealthStatus> {
  if (!isDatabaseConfigured()) {
    return "unconfigured";
  }

  try {
    getDb();
    const pool = globalForDb.__jasPgPool;
    if (!pool) {
      return "unconfigured";
    }
    await pool.query("SELECT 1");
    return "connected";
  } catch {
    return "unavailable";
  }
}

/**
 * Verifies that required Phase 2/3 tables exist in PostgreSQL.
 * Never leaks connection strings, credentials, or raw SQL errors.
 */
export async function checkDatabaseSchemaReadiness(): Promise<DatabaseSchemaReadiness> {
  if (!isDatabaseConfigured()) {
    return "unconfigured";
  }

  try {
    getDb();
    const pool = globalForDb.__jasPgPool;
    if (!pool) {
      return "unconfigured";
    }

    const result = await pool.query<{
      tool_registry: string | null;
      business_requirements: string | null;
      consent_records: string | null;
    }>(
      `SELECT
        to_regclass('tool_registry') AS tool_registry,
        to_regclass('business_requirements') AS business_requirements,
        to_regclass('consent_records') AS consent_records`
    );

    const row = result.rows[0];
    if (row?.tool_registry && row?.business_requirements && row?.consent_records) {
      return "ready";
    }
    return "missing_schema";
  } catch {
    return "unavailable";
  }
}

/**
 * Gracefully closes the singleton PostgreSQL pool and clears cached clients.
 */
export async function shutdownDatabasePool(): Promise<void> {
  const pool = globalForDb.__jasPgPool;
  globalForDb.__jasPgPool = undefined;
  globalForDb.__jasDrizzleDb = undefined;

  if (pool) {
    await pool.end();
  }
}
