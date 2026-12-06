import { NextRequest, NextResponse } from "next/server";
import {
  LOCAL_SESSION_COOKIE_NAME,
  runWorkOsAuthkitMiddleware,
  verifyLocalSessionToken,
} from "@/lib/auth/workos";
import { isWorkOsConfigured } from "@/lib/env";

const PROTECTED_PREFIXES = [
  "/funnel",
  "/requirements",
  "/thank-you",
  "/onboarding",
  "/account",
  "/sales-funnel-calculator",
] as const;

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function buildSignInRedirect(request: NextRequest): NextResponse {
  const returnTo = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const signInUrl = request.nextUrl.clone();
  signInUrl.pathname = "/auth/sign-in";
  signInUrl.search = "";
  signInUrl.searchParams.set("returnTo", returnTo);
  return NextResponse.redirect(signInUrl);
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  if (!isProtectedPath(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  if (isWorkOsConfigured()) {
    try {
      const authkitResult = await runWorkOsAuthkitMiddleware(request);
      if (!authkitResult.authenticated) {
        return authkitResult.applyResponseHeaders(buildSignInRedirect(request));
      }
      return authkitResult.nextResponse();
    } catch {
      return buildSignInRedirect(request);
    }
  }

  const token = request.cookies.get(LOCAL_SESSION_COOKIE_NAME)?.value;
  const verifiedPayload = await verifyLocalSessionToken(token);
  if (!verifiedPayload) {
    return buildSignInRedirect(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/funnel/:path*",
    "/requirements/:path*",
    "/thank-you/:path*",
    "/onboarding/:path*",
    "/account/:path*",
    "/sales-funnel-calculator/:path*",
  ],
};
