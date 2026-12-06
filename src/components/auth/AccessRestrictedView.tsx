import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export interface AccessRestrictedViewProps {
  status?: string;
}

export function AccessRestrictedView({ status }: AccessRestrictedViewProps) {
  const isDeletionRequested = status === "DELETION_REQUESTED";

  return (
    <section className="py-16 bg-[#FAF9FC] min-h-[calc(100vh-160px)]">
      <div className="max-w-[640px] mx-auto px-5 sm:px-8">
        <div className="p-8 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] shadow-[0_8px_24px_rgba(26,27,33,0.05)] flex flex-col gap-4">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-[8px] bg-[#FEF2F2] text-[#991B1B]">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-[28px] font-bold leading-[34px] text-[#1A1B21]">
            {isDeletionRequested ? "Account deletion pending" : "Account access restricted"}
          </h1>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
            {isDeletionRequested
              ? "Your account has a pending deletion request and cannot access JAS Tools workspaces. You can review your account status or sign out from Account Settings."
              : "Your JAS Tools account is currently restricted or inactive. Please contact JAS Connect if you believe this is an error."}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {isDeletionRequested ? (
              <Link
                href="/account"
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[14px] font-bold hover:bg-[#002374]"
              >
                Go to Account Settings
              </Link>
            ) : null}
            <Link
              href="/"
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#1F3B8F] font-sans text-[14px] font-bold hover:bg-[#F4F3F8]"
            >
              Return to JAS Tools
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
