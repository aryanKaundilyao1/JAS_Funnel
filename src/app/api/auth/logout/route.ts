import { NextRequest, NextResponse } from "next/server";
import { errorResponse, okResponse } from "@/lib/api/response";
import { sanitizeReturnTo } from "@/lib/auth/session";
import {
  LOCAL_SESSION_COOKIE_NAME,
  WORKOS_SESSION_COOKIE_NAME,
  getLocalSessionCookieOptions,
  signOutWorkOs,
} from "@/lib/auth/workos";
import { isWorkOsConfigured } from "@/lib/env";
import { generateRequestId } from "@/lib/security";
import { isAllowedOrigin } from "@/lib/security/origin";

function clearAuthCookies(response: NextResponse): void {
  const expiredOpts = getLocalSessionCookieOptions(0);
  response.cookies.set(LOCAL_SESSION_COOKIE_NAME, "", expiredOpts);
  response.cookies.set(WORKOS_SESSION_COOKIE_NAME, "", expiredOpts);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const requestId = generateRequestId();
  if (!isAllowedOrigin(request)) {
    return errorResponse("FORBIDDEN_ORIGIN", "Origin not allowed.", 403, undefined, requestId);
  }
  const response = okResponse({ loggedOut: true }, 200, requestId);
  clearAuthCookies(response);
  return response;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rawReturnTo = request.nextUrl.searchParams.get("returnTo");
  const safeReturnTo = rawReturnTo ? sanitizeReturnTo(rawReturnTo) : "/";

  if (isWorkOsConfigured()) {
    await signOutWorkOs({ returnTo: safeReturnTo });
  }

  const redirectUrl = new URL(safeReturnTo, request.url);
  const response = NextResponse.redirect(redirectUrl);
  clearAuthCookies(response);
  return response;
}
