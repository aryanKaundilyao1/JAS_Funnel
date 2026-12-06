import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountSettingsClient } from "@/components/auth/AccountSettingsClient";
import { getVerifiedSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account Settings",
  description: "Manage your JAS Tools profile, data export, and account settings.",
};

export default async function AccountPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/auth/sign-in?returnTo=%2Faccount");
  }

  if (!session.user.profileCompleted || session.user.accountStatus === "PROFILE_INCOMPLETE") {
    redirect("/onboarding?returnTo=%2Faccount");
  }

  return (
    <section className="py-10 sm:py-14 bg-[#FAF9FC] min-h-[calc(100vh-160px)]">
      <div className="max-w-[960px] mx-auto px-5 sm:px-8">
        <div className="mb-6">
          <span className="block font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#6E707D] mb-1">
            JAS TOOLS ACCOUNT
          </span>
          <h1 className="font-display text-[32px] sm:text-[38px] font-bold leading-[38px] sm:leading-[44px] tracking-[-0.5px] text-[#1A1B21]">
            Account &amp; privacy settings
          </h1>
        </div>

        <AccountSettingsClient
          user={session.user}
          profile={session.profile}
          authMode={session.authMode}
        />
      </div>
    </section>
  );
}
