import { NextResponse } from "next/server";
import { checkDatabaseConnection } from "@/lib/database/client";
import type { HealthResponse } from "@/types/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Service and PostgreSQL readiness probe.
 * Never leaks environment variables, connection strings, or credentials.
 */
export async function GET(): Promise<NextResponse<HealthResponse>> {
  const database = await checkDatabaseConnection();
  const statusCode = database === "unavailable" ? 503 : 200;

  const payload: HealthResponse = {
    status: "ok",
    service: "jas-funnel",
    database,
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(payload, { status: statusCode });
}
