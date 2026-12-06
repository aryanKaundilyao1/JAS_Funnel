import { redirect } from "next/navigation";
import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/lib/api/response";
import { upsertToolkitUser } from "@/lib/auth/session";
import { handleWorkOsCallback } from "@/lib/auth/workos";
import { isWorkOsConfigured } from "@/lib/env";
import { logApiError, logApiEvent } from "@/lib/monitoring/logger";
import { generateRequestId } from "@/lib/security";

export async function GET(request: NextRequest): Promise<Response> {
  const requestId = generateRequestId();

  if (!isWorkOsConfigured()) {
    return errorResponse(
      "AUTH_UNCONFIGURED",
      "WorkOS authentication is not configured.",
      503,
      undefined,
      requestId
    );
  }

  return handleWorkOsCallback(request, {
    returnPathname: "/funnel",
    onSuccess: async ({ user }) => {
      const upsertedUser = await upsertToolkitUser({
        authProvider: "workos",
        providerUserId: user.id,
        email: user.email,
        emailVerified: Boolean(user.emailVerified),
      });

      if (!upsertedUser) {
        throw new Error("Unable to persist toolkit user during authentication callback.");
      }

      if (upsertedUser.accountStatus === "RESTRICTED" || upsertedUser.accountStatus === "DELETED") {
        throw new Error("Account is restricted or deleted.");
      }

      logApiEvent({
        event: "auth.workos.callback_success",
        route: "/auth/callback",
        status: 302,
        requestId,
        meta: {
          profileCompleted: upsertedUser.profileCompleted,
        },
      });

      if (!upsertedUser.profileCompleted || upsertedUser.accountStatus === "PROFILE_INCOMPLETE") {
        redirect("/onboarding");
      }
    },
    onError: async ({ error, request: req }) => {
      logApiError({
        event: "auth.workos.callback_error",
        route: "/auth/callback",
        status: 401,
        error,
        requestId,
      });

      const signInUrl = new URL("/auth/sign-in", req.url);
      signInUrl.searchParams.set("error", "auth_failed");
      return NextResponse.redirect(signInUrl);
    },
  });
}
