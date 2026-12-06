import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { LocalAuthHarnessForm } from "@/components/auth/LocalAuthHarnessForm";

export interface AuthPageShellProps {
  mode: "sign-in" | "sign-up";
  returnTo: string;
  workOsConfigured: boolean;
  localHarnessEnabled: boolean;
}

export function AuthPageShell({
  mode,
  returnTo,
  workOsConfigured,
  localHarnessEnabled,
}: AuthPageShellProps) {
  const isSignUp = mode === "sign-up";
  const workOsHref = `${isSignUp ? "/api/auth/sign-up" : "/api/auth/sign-in"}?returnTo=${encodeURIComponent(
    returnTo
  )}`;
  const alternateHref = `${isSignUp ? "/auth/sign-in" : "/auth/sign-up"}?returnTo=${encodeURIComponent(
    returnTo
  )}`;

  return (
    <section className="py-12 sm:py-16 bg-[#FAF9FC] min-h-[calc(100vh-160px)]">
      <div className="max-w-[1080px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Value & privacy context */}
        <div className="lg:col-span-6 flex flex-col gap-5 pt-2">
          <span className="inline-flex w-fit items-center px-3 py-1 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[12px] font-bold uppercase tracking-[0.8px]">
            {isSignUp ? "FREE JAS TOOLS ACCOUNT" : "WELCOME BACK"}
          </span>

          <h1 className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] tracking-[-0.75px] text-[#1A1B21]">
            {isSignUp
              ? "Create your free JAS Tools account."
              : "Sign in to your JAS Tools account."}
          </h1>

          <p className="font-sans text-[17px] leading-[26px] text-[#444651] max-w-xl">
            {isSignUp
              ? "One free account unlocks the JAS Funnel calculator, local workspace saving, and streamlined business requirement submissions."
              : "Access your saved JAS Funnel workspace, prefilled business requirement intake, and account settings."}
          </p>

          <ul className="flex flex-col gap-3 pt-2 text-[#1A1B21]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#1F3B8F] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-sans text-[15px] leading-[22px] text-[#444651]">
                <strong className="text-[#1A1B21]">Free toolkit access:</strong> Model revenue
                targets, pipeline gaps, and funnel conversion scenarios.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Lock className="w-5 h-5 text-[#1F3B8F] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-sans text-[15px] leading-[22px] text-[#444651]">
                <strong className="text-[#1A1B21]">Browser-side privacy:</strong> Exact calculator
                financial inputs stay in your browser unless you opt in to attach a summary.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#2C4A2B] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-sans text-[15px] leading-[22px] text-[#444651]">
                <strong className="text-[#1A1B21]">Clear data control:</strong> Export or delete
                your account profile anytime from{" "}
                <span className="font-bold text-[#1A1B21]">Account Settings</span>.
              </span>
            </li>
          </ul>
        </div>

        {/* Right column: Auth card */}
        <div className="lg:col-span-6">
          <div className="p-6 sm:p-8 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] shadow-[0_8px_24px_rgba(26,27,33,0.05)]">
            {workOsConfigured ? (
              <div className="flex flex-col gap-5">
                <div>
                  <h2 className="font-display text-[22px] font-semibold leading-[28px] text-[#1A1B21]">
                    {isSignUp ? "Continue to WorkOS sign-up" : "Continue to WorkOS sign-in"}
                  </h2>
                  <p className="mt-1 font-sans text-[14px] leading-[20px] text-[#444651]">
                    You will be redirected to our secure WorkOS AuthKit authentication screen.
                  </p>
                </div>

                <a
                  href={workOsHref}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold leading-[20px] hover:bg-[#002374] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                >
                  <span>{isSignUp ? "Create Free Account" : "Sign in with WorkOS"}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <div className="pt-4 border-t border-[#D5D6E0] flex flex-wrap items-center justify-between gap-2 text-[14px] text-[#444651]">
                  <span>{isSignUp ? "Already have an account?" : "Need a free account?"}</span>
                  <Link href={alternateHref} className="font-bold text-[#1F3B8F] hover:underline">
                    {isSignUp ? "Sign in" : "Create Free Account"}
                  </Link>
                </div>
              </div>
            ) : localHarnessEnabled ? (
              <LocalAuthHarnessForm mode={mode} returnTo={returnTo} />
            ) : (
              <div className="flex flex-col gap-4">
                <div className="p-4 rounded-[8px] bg-[#FEF2F2] border border-[#FECACA]">
                  <h2 className="font-display text-[18px] font-bold text-[#991B1B]">
                    Authentication temporarily unavailable
                  </h2>
                  <p className="mt-1 font-sans text-[14px] leading-[20px] text-[#7F1D1D]">
                    Sign-in is currently unavailable because authentication is not configured in
                    this environment. Please try again later or contact JAS Connect support.
                  </p>
                </div>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] font-sans text-[14px] font-bold text-[#1F3B8F] hover:bg-[#F4F3F8]"
                >
                  Return to JAS Tools home
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
