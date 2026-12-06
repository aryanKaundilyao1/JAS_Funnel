import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccessRestrictedView } from "@/components/auth/AccessRestrictedView";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { getVerifiedSession, sanitizeReturnTo } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Complete Your Profile",
  description: "Complete your JAS Tools profile to unlock the calculator and requirement intake.",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawReturnTo = typeof params.returnTo === "string" ? params.returnTo : undefined;
  const safeReturnTo = sanitizeReturnTo(rawReturnTo);

  const session = await getVerifiedSession();
  if (!session) {
    redirect(`/auth/sign-in?returnTo=${encodeURIComponent(safeReturnTo)}`);
  }

  if (
    session.user.accountStatus === "RESTRICTED" ||
    session.user.accountStatus === "DELETED" ||
    session.user.accountStatus === "DELETION_REQUESTED"
  ) {
    return <AccessRestrictedView status={session.user.accountStatus} />;
  }

  if (session.user.profileCompleted && session.user.accountStatus === "ACTIVE") {
    redirect(safeReturnTo);
  }

  return (
    <section className="py-12 sm:py-16 bg-[#FAF9FC] min-h-[calc(100vh-160px)]">
      <div className="max-w-[760px] mx-auto px-5 sm:px-8">
        <div className="mb-6">
          <span className="inline-flex items-center px-3 py-1 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[12px] font-bold uppercase tracking-[0.8px] mb-3">
            STEP 2 OF 2 — PROFILE SETUP
          </span>
          <h1 className="font-display text-[32px] sm:text-[38px] font-bold leading-[38px] sm:leading-[44px] tracking-[-0.5px] text-[#1A1B21]">
            Tell us a bit about your business.
          </h1>
          <p className="mt-2 font-sans text-[16px] leading-[24px] text-[#444651]">
            Complete your free JAS Tools profile once. Your contact details will prefill across
            requirement forms while your calculator numbers stay private in your browser.
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] shadow-[0_8px_24px_rgba(26,27,33,0.05)]">
          <OnboardingForm email={session.user.email} returnTo={safeReturnTo} />
        </div>
      </div>
    </section>
  );
}
