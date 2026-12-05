"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, ExternalLink, Hourglass, Info } from "lucide-react";
import { readConfirmationContext, type ConfirmationContext } from "@/lib/client/a11y";

const SUBMISSION_TYPE_LABELS: Record<ConfirmationContext["submissionType"], string> = {
  REQUIREMENT: "Business requirement",
  NETWORK_COMMUNITY: "JAS Community interest",
  NETWORK_CONTRIBUTOR: "Contributor interest",
  NETWORK_SERVICE_PROVIDER: "Service-provider interest",
  RESEARCH: "Research contribution",
};

export function ConfirmationView() {
  const [resolved, setResolved] = useState(false);
  const [context, setContext] = useState<ConfirmationContext | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setContext(readConfirmationContext());
    setResolved(true);
  }, []);

  const handleCopyReference = async () => {
    if (!context?.referenceCode) return;
    try {
      await navigator.clipboard.writeText(context.referenceCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="py-12 px-5 sm:px-8">
      <div className="max-w-[700px] mx-auto flex flex-col gap-6">
        {!resolved && (
          <section
            id="state-loading"
            aria-label="Loading submission confirmation"
            className="p-8 rounded-[16px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col items-center text-center gap-4"
          >
            <div className="w-12 h-12 rounded-full bg-[#F4F3F8] flex items-center justify-center text-[#1F3B8F]">
              <Hourglass className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
              Resolving submission confirmation…
            </p>
            <div className="w-full max-w-md flex flex-col gap-2">
              <div className="h-10 rounded-[8px] bg-[#F4F3F8]" />
              <div className="h-6 rounded-[8px] bg-[#F4F3F8] w-3/4 mx-auto" />
            </div>
          </section>
        )}

        {resolved && context && (
          <section
            id="state-success"
            aria-labelledby="confirm-heading"
            className="flex flex-col gap-6"
          >
            {/* Main Confirmation Card */}
            <div className="p-6 sm:p-8 rounded-[16px] bg-[#FFFFFF] border border-[#D5D6E0] shadow-[0_12px_32px_rgba(26,27,33,0.06)] flex flex-col gap-6">
              <div className="flex flex-col items-center text-center gap-2">
                <div
                  className="w-12 h-12 rounded-full bg-[#D8ECD6] flex items-center justify-center text-[#1F3B8F]"
                  aria-hidden="true"
                >
                  <Check className="w-6 h-6" />
                </div>
                <span className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#444651]">
                  SUBMISSION RECEIVED
                </span>
                <h1
                  id="confirm-heading"
                  className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] tracking-[-0.75px] text-[#1F3B8F] text-balance"
                >
                  Your next move starts here.
                </h1>
                <p className="font-sans text-[16px] leading-[24px] text-[#444651] max-w-prose text-pretty">
                  Thank you for sharing your business requirement with JAS Connect. Your submission
                  has been received for review.
                </p>
              </div>

              {/* Submission Reference & Summary Panel */}
              <div className="p-5 sm:p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D5D6E0]">
                  <div className="flex flex-col gap-1">
                    <span className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#444651]">
                      Submission reference
                    </span>
                    <p
                      id="reference-code"
                      className="font-mono text-[24px] font-semibold leading-[30px] text-[#1F3B8F] tabular-nums"
                    >
                      {context.referenceCode}
                    </p>
                  </div>

                  <button
                    id="copy-ref-btn"
                    type="button"
                    onClick={handleCopyReference}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#1A1B21] font-sans text-[13px] font-bold hover:border-[#1F3B8F] hover:text-[#1F3B8F] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F]"
                  >
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>{copied ? "Copied" : "Copy reference"}</span>
                  </button>
                </div>

                <div
                  role="status"
                  aria-live="polite"
                  className={`font-sans text-[12px] font-bold text-[#2C4A2B] text-right ${
                    copied ? "block" : "sr-only"
                  }`}
                >
                  {copied ? "Reference copied." : ""}
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-[14px] leading-[20px]">
                  <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
                    <dt className="text-[#444651]">Submission type</dt>
                    <dd className="font-bold text-[#1A1B21]">
                      {SUBMISSION_TYPE_LABELS[context.submissionType] ?? context.submissionType}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
                    <dt className="text-[#444651]">Status</dt>
                    <dd>
                      <span className="inline-flex items-center px-2 py-1 rounded-[4px] bg-[#FEF3C7] text-[#9A5B00] font-mono text-[12px] font-bold">
                        {context.status || "PENDING_VERIFICATION"}
                      </span>
                    </dd>
                  </div>
                </dl>

                <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  Keep this reference number for future correspondence.
                </p>
              </div>

              {/* What Happens Next (3-Stage Sequence) */}
              <div className="flex flex-col gap-4">
                <h2 className="font-display text-[20px] font-semibold leading-[28px] tracking-[-0.1px] text-[#1F3B8F]">
                  What happens next?
                </h2>

                <ol className="flex flex-col gap-4">
                  <li className="flex items-start gap-4">
                    <span
                      className="w-8 h-8 shrink-0 rounded-full bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center font-mono text-[14px]"
                      aria-label="Completed stage 1"
                    >
                      <Check className="w-[18px] h-[18px]" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                          1. Requirement received
                        </h3>
                        <span className="font-sans text-[12px] font-bold text-[#2C4A2B]">
                          Recorded
                        </span>
                      </div>
                      <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                        Your submitted information has been recorded.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-4">
                    <span
                      className="w-8 h-8 shrink-0 rounded-full bg-[#F4F3F8] border border-[#1F3B8F] text-[#1F3B8F] flex items-center justify-center font-mono text-[14px] font-medium"
                      aria-label="Current stage 2"
                    >
                      2
                    </span>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                          2. Review and verification
                        </h3>
                        <span className="font-sans text-[12px] font-bold text-[#1F3B8F]">
                          Up next
                        </span>
                      </div>
                      <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                        JAS reviews your business requirement and may contact you to clarify
                        relevant details.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-4">
                    <span
                      className="w-8 h-8 shrink-0 rounded-full bg-[#F4F3F8] border border-[#D5D6E0] text-[#444651] flex items-center justify-center font-mono text-[14px] font-medium"
                      aria-label="Future stage 3"
                    >
                      3
                    </span>
                    <div className="flex flex-col gap-1">
                      <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                        3. Relevant next steps
                      </h3>
                      <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                        Depending on your requirement, JAS may explore suitable services or
                        potential authorized business connections.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              {/* Primary & Secondary Return Actions */}
              <div className="pt-4 border-t border-[#D5D6E0] flex flex-wrap items-center gap-4">
                <Link
                  href="/funnel"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold hover:bg-[#002374] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                >
                  <span>Return to JAS Funnel</span>
                  <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#1F3B8F] font-sans text-[15px] font-bold hover:bg-[#F4F3F8] hover:border-[#1F3B8F] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F]"
                >
                  Explore all free tools
                </Link>
              </div>
            </div>

            {/* Compact Community Invitation Panel */}
            <div className="p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1 max-w-md">
                <h2 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                  Stay connected.
                </h2>
                <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  Explore the existing JAS Community for founders, business owners, operators and
                  industry professionals.
                </p>
                <a
                  href="https://www.jasconnect.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-sans text-[12px] font-bold text-[#1F3B8F] underline self-start"
                >
                  Learn more about JAS Connect
                </a>
              </div>
              <a
                href="https://www.jasconnect.co.in/community"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-[8px] bg-[#FFFFFF] border border-[#D8ECD6] text-[#2C4A2B] font-sans text-[13px] font-bold hover:border-[#2C4A2B] transition-colors duration-150"
              >
                <span>Explore JAS Community</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </section>
        )}

        {resolved && !context && (
          <section
            id="state-missing"
            aria-labelledby="missing-heading"
            className="p-8 rounded-[16px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col items-center text-center gap-4"
          >
            <div
              className="w-12 h-12 rounded-full bg-[#F4F3F8] border border-[#D5D6E0] flex items-center justify-center text-[#444651]"
              aria-hidden="true"
            >
              <Info className="w-6 h-6" />
            </div>
            <h1
              id="missing-heading"
              className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] tracking-[-0.5px] text-[#1F3B8F]"
            >
              No confirmation available.
            </h1>
            <p className="font-sans text-[16px] leading-[24px] text-[#444651] max-w-prose">
              There is no submission confirmation available in this browser session. This does not
              necessarily mean a previous submission failed.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/"
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold hover:bg-[#002374] transition-colors duration-150"
              >
                Return to JAS Tools
              </Link>
              <Link
                href="/requirements"
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#1F3B8F] font-sans text-[15px] font-bold hover:bg-[#F4F3F8] transition-colors duration-150"
              >
                Submit a business requirement
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
