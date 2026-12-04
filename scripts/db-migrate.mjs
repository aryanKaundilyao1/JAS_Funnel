import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Client } = pg;

const MIGRATIONS_DIR = path.resolve(process.cwd(), "database/migrations");

async function main() {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    console.log("DATABASE_URL is not set; skipping database migrations.");
    process.exit(0);
  }

  const entries = await readdir(MIGRATIONS_DIR, { withFileTypes: true });
  const migrationFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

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
