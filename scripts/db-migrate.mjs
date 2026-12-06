import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Client } = pg;

const MIGRATIONS_DIR = path.resolve(process.cwd(), "database/migrations");

async function listMigrationFiles() {
  const entries = await readdir(MIGRATIONS_DIR, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

async function reportMigrationStatus(client, migrationFiles) {
  const tableCheck = await client.query(
    "SELECT to_regclass('public.schema_migrations') AS table_name"
  );
  const hasMigrationsTable = Boolean(tableCheck.rows[0]?.table_name);

  let appliedSet = new Set();
  if (hasMigrationsTable) {
    const appliedResult = await client.query(
      "SELECT filename FROM schema_migrations ORDER BY filename ASC"
    );
    appliedSet = new Set(appliedResult.rows.map((row) => row.filename));
  }

  const applied = migrationFiles.filter((file) => appliedSet.has(file));
  const pending = migrationFiles.filter((file) => !appliedSet.has(file));

  console.log(`Applied migrations (${applied.length}):`);
  if (applied.length === 0) {
    console.log("  (none)");
  } else {
    for (const file of applied) {
      console.log(`  - ${file}`);
    }
  }

  console.log(`Pending migrations (${pending.length}):`);
  if (pending.length === 0) {
    console.log("  (none)");
  } else {
    for (const file of pending) {
      console.log(`  - ${file}`);
    }
  }
}

async function main() {
  const isStrict = process.argv.includes("--strict") || process.env.DB_STRICT === "true";
  const isStatusOnly = process.argv.includes("--status");
  const databaseUrl = process.env.DIRECT_DATABASE_URL?.trim() || process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    if (isStrict) {
      console.error("DATABASE_URL is not configured (strict mode).");
      process.exit(1);
    }
    console.log(
      isStatusOnly
        ? "DATABASE_URL is not set; skipping database migration status check."
        : "DATABASE_URL is not set; skipping database migrations."
    );
    process.exit(0);
  }

  const migrationFiles = await listMigrationFiles();

  if (migrationFiles.length === 0) {
    console.log("No SQL migration files found.");
    return;
  }

  const client = new Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 10000,
  });

  try {
    await client.connect();

    if (isStatusOnly) {
      await reportMigrationStatus(client, migrationFiles);
      return;
    }

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const appliedResult = await client.query("SELECT filename FROM schema_migrations");
    const appliedSet = new Set(appliedResult.rows.map((row) => row.filename));

    let appliedCount = 0;

    for (const filename of migrationFiles) {
      if (appliedSet.has(filename)) {
        console.log(`Skipping already applied migration: ${filename}`);
        continue;
      }

      const fullPath = path.join(MIGRATIONS_DIR, filename);
      const sql = await readFile(fullPath, "utf8");

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
        await client.query("COMMIT");
        console.log(`Applied migration: ${filename}`);
        appliedCount += 1;
      } catch (err) {
        await client.query("ROLLBACK");
        const code = err && typeof err === "object" && "code" in err ? String(err.code) : "UNKNOWN";
        throw new Error(`Migration failed for ${filename} (code: ${code})`);
      }
    }

    console.log(`Migration run complete. Applied ${appliedCount} new migration(s).`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown migration error";
    console.error(message);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

main();
