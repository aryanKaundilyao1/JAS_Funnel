import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getServerEnv } from "@/lib/env";
import type { DatabaseHealthStatus } from "@/types/api";
import * as schema from "./schema";

export type DatabaseClient = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __jasPgPool?: Pool;
  __jasDrizzleDb?: DatabaseClient;
};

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
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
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
