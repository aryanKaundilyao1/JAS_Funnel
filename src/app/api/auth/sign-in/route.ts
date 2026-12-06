import { NextRequest, NextResponse } from "next/server";
import { sanitizeReturnTo } from "@/lib/auth/session";
import { getWorkOsSignInUrl } from "@/lib/auth/workos";
import { isWorkOsConfigured } from "@/lib/env";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const safeReturnTo = sanitizeReturnTo(request.nextUrl.searchParams.get("returnTo"));

  if (isWorkOsConfigured()) {
    const signInUrl = await getWorkOsSignInUrl({ returnTo: safeReturnTo });
    return NextResponse.redirect(signInUrl);
  }

  const localSignInUrl = new URL("/auth/sign-in", request.url);
  localSignInUrl.searchParams.set("returnTo", safeReturnTo);
  return NextResponse.redirect(localSignInUrl);
}
