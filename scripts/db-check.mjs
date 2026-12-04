import pg from "pg";

const { Client } = pg;

async function main() {
  const isStrict = process.argv.includes("--strict") || process.env.DB_STRICT === "true";
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    if (isStrict) {
      console.error("DATABASE_URL is not configured (strict mode).");
      process.exit(1);
    }
    console.log("DATABASE_URL is not set; skipping database connectivity check.");
    process.exit(0);
  }

  const client = new Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5000,
  });

  try {
    await client.connect();
    await client.query("SELECT 1");
    console.log("Database connectivity check succeeded.");
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error ? String(error.code) : "UNKNOWN";
    console.error(`Database connectivity check failed (code: ${code}).`);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

main();
