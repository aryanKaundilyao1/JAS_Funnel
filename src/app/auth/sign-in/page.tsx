import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPageShell } from "@/components/auth/AuthPageShell";
import { getVerifiedSession, sanitizeReturnTo } from "@/lib/auth/session";
import { isLocalAuthHarnessEnabled, isWorkOsConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your free JAS Tools account.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawReturnTo = typeof params.returnTo === "string" ? params.returnTo : undefined;
  const safeReturnTo = sanitizeReturnTo(rawReturnTo);

  const session = await getVerifiedSession();
  if (session) {
    if (!session.user.profileCompleted || session.user.accountStatus === "PROFILE_INCOMPLETE") {
      redirect(`/onboarding?returnTo=${encodeURIComponent(safeReturnTo)}`);
    }
    if (session.user.accountStatus === "ACTIVE") {
      redirect(safeReturnTo);
    }
  }

  return (
    <AuthPageShell
      mode="sign-in"
      returnTo={safeReturnTo}
      workOsConfigured={isWorkOsConfigured()}
      localHarnessEnabled={isLocalAuthHarnessEnabled()}
    />
  );
}
