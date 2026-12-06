import { parseArgs } from "node:util";
import pg from "pg";

const { Client } = pg;
const VALID_COMMANDS = new Set([
  "status",
  "list-pending",
  "user-stats",
  "list-users",
  "user-detail",
]);
const VALID_ACCOUNT_STATUSES = new Set([
  "PROFILE_INCOMPLETE",
  "ACTIVE",
  "RESTRICTED",
  "DELETION_REQUESTED",
  "DELETED",
]);

function printUsage() {
  console.error(
    "Usage: node scripts/internal-management/cli.mjs --operator <id> --command <status|list-pending|user-stats|list-users|user-detail> [options]"
  );
  console.error(
    "  list-users options: --company <name> --designation <role> --country <country> --industry <industry> --account-status <status> --registered-after <iso> --limit <n>"
  );
  console.error(
    "  user-detail options: --user-id <uuid> [--set-status <ACTIVE|RESTRICTED|DELETED>]"
  );
}

async function main() {
  let parsed;
  try {
    parsed = parseArgs({
      options: {
        operator: { type: "string" },
        command: { type: "string" },
        "user-id": { type: "string" },
        "set-status": { type: "string" },
        company: { type: "string" },
        designation: { type: "string" },
        country: { type: "string" },
        industry: { type: "string" },
        "account-status": { type: "string" },
        "registered-after": { type: "string" },
        limit: { type: "string" },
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
    console.error(
      "Error: --command must be one of: status, list-pending, user-stats, list-users, user-detail."
    );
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
      return;
    }

    if (command === "user-stats") {
      const [statusRes, completedRes, activityRes, reqRes] = await Promise.all([
        client.query(
          `SELECT account_status, COUNT(*)::int AS total
           FROM toolkit_users
           GROUP BY account_status
           ORDER BY account_status ASC`
        ),
        client.query(
          `SELECT COUNT(*)::int AS total
           FROM toolkit_users
           WHERE profile_completed = true`
        ),
        client.query(
          `SELECT activity_type, COUNT(*)::int AS total
           FROM toolkit_user_activities
           GROUP BY activity_type
           ORDER BY activity_type ASC`
        ),
        client.query(
          `SELECT COUNT(*)::int AS total
           FROM business_requirements
           WHERE user_id IS NOT NULL`
        ),
      ]);

      console.log(
        JSON.stringify(
          {
            operatorId,
            authSource: "OPERATOR_CLI",
            command: "user-stats",
            byAccountStatus: statusRes.rows,
            profileCompletedCount: completedRes.rows[0]?.total ?? 0,
            activitiesByType: activityRes.rows,
            linkedRequirementsCount: reqRes.rows[0]?.total ?? 0,
          },
          null,
          2
        )
      );
      return;
    }

    if (command === "list-users") {
      const whereClauses = [];
      const values = [];

      if (parsed.values.company?.trim()) {
        values.push(`%${parsed.values.company.trim()}%`);
        whereClauses.push(`p.company_name ILIKE $${values.length}`);
      }
      if (parsed.values.designation?.trim()) {
        values.push(`%${parsed.values.designation.trim()}%`);
        whereClauses.push(`p.designation ILIKE $${values.length}`);
      }
      if (parsed.values.country?.trim()) {
        values.push(`%${parsed.values.country.trim()}%`);
        whereClauses.push(`p.country ILIKE $${values.length}`);
      }
      if (parsed.values.industry?.trim()) {
        values.push(`%${parsed.values.industry.trim()}%`);
        whereClauses.push(`p.industry ILIKE $${values.length}`);
      }
      if (parsed.values["account-status"]?.trim()) {
        const statusFilter = parsed.values["account-status"].trim();
        if (!VALID_ACCOUNT_STATUSES.has(statusFilter)) {
          console.error("Error: invalid --account-status value.");
          process.exitCode = 1;
          return;
        }
        values.push(statusFilter);
        whereClauses.push(`u.account_status = $${values.length}`);
      }
      if (parsed.values["registered-after"]?.trim()) {
        const afterDate = new Date(parsed.values["registered-after"].trim());
        if (Number.isNaN(afterDate.getTime())) {
          console.error("Error: --registered-after must be a valid ISO date.");
          process.exitCode = 1;
          return;
        }
        values.push(afterDate.toISOString());
        whereClauses.push(`u.created_at >= $${values.length}`);
      }

      const rawLimit = Number.parseInt(parsed.values.limit ?? "25", 10);
      const boundedLimit = Number.isFinite(rawLimit) ? Math.min(Math.max(1, rawLimit), 100) : 25;
      values.push(boundedLimit);

      const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";
      const result = await client.query(
        `SELECT u.id, u.account_status, u.profile_completed, p.company_name, p.designation, p.country, p.industry, u.last_active_at, u.created_at
         FROM toolkit_users u
         LEFT JOIN toolkit_user_profiles p ON p.user_id = u.id
         ${whereSql}
         ORDER BY u.created_at DESC
         LIMIT $${values.length}`,
        values
      );

      console.log(
        JSON.stringify(
          {
            operatorId,
            authSource: "OPERATOR_CLI",
            command: "list-users",
            count: result.rows.length,
            items: result.rows,
          },
          null,
          2
        )
      );
      return;
    }

    if (command === "user-detail") {
      const userId = parsed.values["user-id"]?.trim() ?? "";
      if (!userId) {
        console.error("Error: --user-id <uuid> is required for user-detail.");
        process.exitCode = 1;
        return;
      }

      const setStatus = parsed.values["set-status"]?.trim();
      if (setStatus) {
        if (!VALID_ACCOUNT_STATUSES.has(setStatus)) {
          console.error("Error: invalid --set-status value.");
          process.exitCode = 1;
          return;
        }
        await client.query(
          `UPDATE toolkit_users
           SET account_status = $1, updated_at = NOW()
           WHERE id = $2`,
          [setStatus, userId]
        );
      }

      const [userRes, profileRes, activityRes, reqRes, consentRes] = await Promise.all([
        client.query(
          `SELECT id, auth_provider, email_verified, account_status, profile_completed, staff_role, last_authenticated_at, last_active_at, deletion_requested_at, created_at
           FROM toolkit_users
           WHERE id = $1
           LIMIT 1`,
          [userId]
        ),
        client.query(
          `SELECT company_name, designation, country, industry, terms_accepted_version, privacy_acknowledged_version
           FROM toolkit_user_profiles
           WHERE user_id = $1
           LIMIT 1`,
          [userId]
        ),
        client.query(
          `SELECT activity_type, COUNT(*)::int AS total
           FROM toolkit_user_activities
           WHERE user_id = $1
           GROUP BY activity_type`,
          [userId]
        ),
        client.query(
          `SELECT COUNT(*)::int AS total
           FROM business_requirements
           WHERE user_id = $1`,
          [userId]
        ),
        client.query(
          `SELECT purpose, granted, notice_version, granted_at, withdrawn_at
           FROM consent_records
           WHERE user_id = $1
           ORDER BY granted_at DESC`,
          [userId]
        ),
      ]);

      if (!userRes.rows[0]) {
        console.error("User not found.");
        process.exitCode = 1;
        return;
      }

      console.log(
        JSON.stringify(
          {
            operatorId,
            authSource: "OPERATOR_CLI",
            command: "user-detail",
            user: userRes.rows[0],
            profile: profileRes.rows[0] ?? null,
            activitySummary: activityRes.rows,
            requirementCount: reqRes.rows[0]?.total ?? 0,
            contactPermissions: consentRes.rows,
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
