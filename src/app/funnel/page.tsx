import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessRestrictedView } from "@/components/auth/AccessRestrictedView";
import type { AuthenticatedProfilePrefill } from "@/components/auth/types";
import { CalculatorWorkspace } from "@/components/calculator";
import { getVerifiedSession } from "@/lib/auth/session";
import { ROUTE_SEO_DEFAULTS, buildPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/funnel"]);

export default async function FunnelCalculatorPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/auth/sign-in?returnTo=%2Ffunnel");
  }

  if (
    session.user.accountStatus === "RESTRICTED" ||
    session.user.accountStatus === "DELETED" ||
    session.user.accountStatus === "DELETION_REQUESTED"
  ) {
    return <AccessRestrictedView status={session.user.accountStatus} />;
  }

  if (!session.user.profileCompleted || session.user.accountStatus === "PROFILE_INCOMPLETE") {
    redirect("/onboarding?returnTo=%2Ffunnel");
  }

  const userProfile: AuthenticatedProfilePrefill = {
    userId: session.user.id,
    email: session.user.email,
    fullName: session.profile?.fullName ?? "",
    companyName: session.profile?.companyName ?? "",
    designation: session.profile?.designation ?? "",
    phone: session.profile?.phone ?? null,
    country: session.profile?.country ?? null,
    industry: session.profile?.industry ?? null,
  };

  return <CalculatorWorkspace userProfile={userProfile} />;
}
