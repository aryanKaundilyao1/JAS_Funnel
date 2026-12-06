import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPageShell } from "@/components/auth/AuthPageShell";
import { getVerifiedSession, sanitizeReturnTo } from "@/lib/auth/session";
import { isLocalAuthHarnessEnabled, isWorkOsConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Free Account",
  description: "Create a free JAS Tools account to unlock JAS Funnel and requirement intake.",
};

export default async function SignUpPage({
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
      mode="sign-up"
      returnTo={safeReturnTo}
      workOsConfigured={isWorkOsConfigured()}
      localHarnessEnabled={isLocalAuthHarnessEnabled()}
    />
  );
}
