import { NextResponse } from "next/server";
import { checkDatabaseConnection, checkDatabaseSchemaReadiness } from "@/lib/database/client";
import type { HealthResponse } from "@/types/api";

export const dynamic = "force-dynamic";

export interface HealthReadinessResponse extends HealthResponse {
  schemaReady: boolean;
  submissionsOperational: boolean;
}

/**
 * GET /api/health
 * Service and PostgreSQL readiness probe.
 * Never leaks environment variables, connection strings, or credentials.
 */
export async function GET(): Promise<NextResponse<HealthReadinessResponse>> {
  const database = await checkDatabaseConnection();
  const schemaReadiness = database === "connected" ? await checkDatabaseSchemaReadiness() : null;
  const schemaReady = schemaReadiness === "ready";
  const submissionsOperational = database === "connected" && schemaReady;
  const statusCode = database === "unavailable" ? 503 : 200;

  const payload: HealthReadinessResponse = {
    status: "ok",
    service: "jas-funnel",
    database,
    schemaReady,
    submissionsOperational,
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(payload, { status: statusCode });
}
