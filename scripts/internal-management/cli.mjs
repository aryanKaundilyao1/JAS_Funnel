import { parseArgs } from "node:util";
import pg from "pg";

const { Client } = pg;
const VALID_COMMANDS = new Set(["status", "list-pending"]);

function printUsage() {
  console.error(
    "Usage: node scripts/internal-management/cli.mjs --operator <id> --command <status|list-pending>"
  );
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs({
      options: {
        operator: { type: "string" },
        command: { type: "string" },
      },
      strict: true,
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Invalid CLI arguments.");
    printUsage();
    process.exit(1);
  }

  const operatorId = parsed.values.operator?.trim() ?? "";
  const command = parsed.values.command?.trim() ?? "";

  if (!operatorId) {
    console.error("Error: --operator <id> is required and cannot be empty.");
    printUsage();
    process.exit(1);
  }

  if (!VALID_COMMANDS.has(command)) {
    console.error("Error: --command must be one of: status, list-pending.");
    printUsage();
    process.exit(1);
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    console.log(
      "DATABASE_URL is not set; internal management CLI skipped (no database configured)."
    );
    process.exit(0);
  }

  const client = new Client({
    connectionString: databaseUrl,
    connectionTimeoutMillis: 5000,
  });

  try {
    await client.connect();

    if (command === "status") {
      const result = await client.query(
        `SELECT status, COUNT(*)::int AS total
         FROM business_requirements
         GROUP BY status
         ORDER BY status ASC`
      );
      console.log(
        JSON.stringify(
          {
            operatorId,
            authSource: "OPERATOR_CLI",
            command: "status",
            countsByStatus: result.rows,
          },
          null,
          2
        )
      );
      return;
    }

    if (command === "list-pending") {
      // Strictly omit contact PII (email, full_name, phone) from CLI stdout.
      const result = await client.query(
        `SELECT reference_code, source_tool_id, submission_entry_point, category, status, created_at
         FROM business_requirements
         WHERE status = 'PENDING_VERIFICATION'
         ORDER BY created_at DESC
         LIMIT 25`
      );
      console.log(
        JSON.stringify(
          {
            operatorId,
            authSource: "OPERATOR_CLI",
            command: "list-pending",
            count: result.rows.length,
            items: result.rows,
          },
          null,
          2
        )
      );
    }
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error ? String(error.code) : "UNKNOWN";
    console.error(`Internal management CLI query failed (code: ${code}).`);
    process.exitCode = 1;
  } finally {
    await client.end().catch(() => {});
  }
}

main();
