import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessRestrictedView } from "@/components/auth/AccessRestrictedView";
import { ConfirmationView } from "@/components/confirmation/ConfirmationView";
import { getVerifiedSession } from "@/lib/auth/session";
import { buildPageMetadata, ROUTE_SEO_DEFAULTS } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/thank-you"]);

export default async function ThankYouPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/auth/sign-in?returnTo=%2Fthank-you");
  }

  if (
    session.user.accountStatus === "RESTRICTED" ||
    session.user.accountStatus === "DELETED" ||
    session.user.accountStatus === "DELETION_REQUESTED"
  ) {
    return <AccessRestrictedView status={session.user.accountStatus} />;
  }

  if (!session.user.profileCompleted || session.user.accountStatus === "PROFILE_INCOMPLETE") {
    redirect("/onboarding?returnTo=%2Fthank-you");
  }

  return <ConfirmationView />;
}
