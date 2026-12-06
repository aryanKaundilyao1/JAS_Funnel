import { NextRequest, NextResponse } from "next/server";
import { sanitizeReturnTo } from "@/lib/auth/session";
import { getWorkOsSignUpUrl } from "@/lib/auth/workos";
import { isWorkOsConfigured } from "@/lib/env";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const safeReturnTo = sanitizeReturnTo(request.nextUrl.searchParams.get("returnTo"));

  if (isWorkOsConfigured()) {
    const signUpUrl = await getWorkOsSignUpUrl({ returnTo: safeReturnTo });
    return NextResponse.redirect(signUpUrl);
  }

  const localSignUpUrl = new URL("/auth/sign-up", request.url);
  localSignUpUrl.searchParams.set("returnTo", safeReturnTo);
  return NextResponse.redirect(localSignUpUrl);
}
