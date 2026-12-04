import { okResponse } from "@/lib/api/response";
import { generateRequestId } from "@/lib/security";
import { getPublicTools } from "@/lib/tools/registry";

export const dynamic = "force-dynamic";

/**
 * GET /api/tools
 * Returns only publicly approved tools (`LIVE` or `BETA` with `isPublic: true`).
 * Internal development, coming-soon, and archived tools are never exposed.
 */
export async function GET() {
  const requestId = generateRequestId();
  const tools = getPublicTools();
  return okResponse({ tools }, 200, requestId);
}
