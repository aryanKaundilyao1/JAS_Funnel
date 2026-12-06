import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  Code2,
  Handshake,
  Lock,
  Megaphone,
  Package,
  UserPlus,
} from "lucide-react";
import { AccessRestrictedView } from "@/components/auth/AccessRestrictedView";
import type { AuthenticatedProfilePrefill } from "@/components/auth/types";
import { RequirementStepperForm } from "@/components/requirements";
import { getVerifiedSession } from "@/lib/auth/session";
import { buildPageMetadata, ROUTE_SEO_DEFAULTS } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/requirements"]);

export default async function RequirementsPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/auth/sign-in?returnTo=%2Frequirements");
  }

  if (
    session.user.accountStatus === "RESTRICTED" ||
    session.user.accountStatus === "DELETED" ||
    session.user.accountStatus === "DELETION_REQUESTED"
  ) {
    return <AccessRestrictedView status={session.user.accountStatus} />;
  }

  if (!session.user.profileCompleted || session.user.accountStatus === "PROFILE_INCOMPLETE") {
    redirect("/onboarding?returnTo=%2Frequirements");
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

  return (
    <div>
      {/* Concise Page Introduction */}
      <section className="bg-[#FFFFFF] border-b border-[#D5D6E0] py-8 sm:py-10">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[#6E707D] mb-2 font-sans text-[13px] leading-[18px]"
          >
            <Link href="/" className="hover:text-[#1F3B8F] transition-colors duration-150">
              JAS Tools
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-bold text-[#1A1B21]">Business Requirements</span>
          </nav>

          <span className="block font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#6E707D] mb-1">
            FROM INSIGHT TO ACTION
          </span>
          <h1 className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] tracking-[-0.75px] text-[#1F3B8F] mb-2">
            Tell us what your business needs.
          </h1>
          <p className="font-sans text-[18px] leading-[28px] text-[#444651] max-w-3xl mb-4 text-pretty">
            Looking for new customers, qualified meetings, suppliers, technology partners or
            business services? Tell JAS what your business needs so we can review your requirement
            and explore appropriate next steps.
          </p>

          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[#444651]">
            <li className="inline-flex items-center gap-1.5 font-sans text-[14px] leading-[20px]">
              <CheckCircle2
                className="w-[18px] h-[18px] text-[#1F3B8F] shrink-0"
                aria-hidden="true"
              />
              <span>Free JAS Tools account.</span>
            </li>
            <li className="inline-flex items-center gap-1.5 font-sans text-[14px] leading-[20px]">
              <CheckCircle2
                className="w-[18px] h-[18px] text-[#1F3B8F] shrink-0"
                aria-hidden="true"
              />
              <span>Voluntary submission.</span>
            </li>
            <li className="inline-flex items-center gap-1.5 font-sans text-[14px] leading-[20px]">
              <Lock className="w-[18px] h-[18px] text-[#1F3B8F] shrink-0" aria-hidden="true" />
              <span>Clear contact permissions.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Main Two-Column Form Workspace */}
      <section className="py-8 sm:py-10 border-b border-[#D5D6E0]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: 3-Step Requirement Form */}
            <div className="lg:col-span-8 max-w-[760px] w-full">
              <RequirementStepperForm userProfile={userProfile} />
            </div>

            {/* Right Column: Supporting Context */}
            <aside className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24">
              {/* Process Overview */}
              <div className="p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex flex-col gap-4">
                <h2 className="font-display text-[20px] font-semibold leading-[28px] tracking-[-0.1px] text-[#2C4A2B]">
                  From a requirement to a relevant next step.
                </h2>

                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-[14px] font-bold text-[#1F3B8F]">01</span>
                  <div>
                    <h3 className="font-sans text-[15px] font-bold leading-[20px] text-[#2C4A2B]">
                      Requirement review
                    </h3>
                    <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                      JAS reviews the business requirement you submit.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-[14px] font-bold text-[#1F3B8F]">02</span>
                  <div>
                    <h3 className="font-sans text-[15px] font-bold leading-[20px] text-[#2C4A2B]">
                      Business clarification
                    </h3>
                    <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                      Where appropriate, JAS may contact you to better understand your objectives
                      and purchasing requirements.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-[14px] font-bold text-[#1F3B8F]">03</span>
                  <div>
                    <h3 className="font-sans text-[15px] font-bold leading-[20px] text-[#2C4A2B]">
                      Relevant next steps
                    </h3>
                    <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                      Depending on your requirement, explore appropriate JAS services or potential
                      authorized business connections.
                    </p>
                  </div>
                </div>
              </div>

              {/* Supported Commercial Requirements */}
              <div className="p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col gap-3">
                <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                  Businesses can use this for
                </h3>
                <ul className="grid grid-cols-1 gap-2 font-sans text-[14px] leading-[20px] text-[#444651]">
                  <li className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-[#1F3B8F] shrink-0" aria-hidden="true" />
                    <span>Finding new customers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-[#1F3B8F] shrink-0" aria-hidden="true" />
                    <span>Generating qualified meetings</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#1F3B8F] shrink-0" aria-hidden="true" />
                    <span>Sourcing suppliers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-[#1F3B8F] shrink-0" aria-hidden="true" />
                    <span>Evaluating software services</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-[#1F3B8F] shrink-0" aria-hidden="true" />
                    <span>Finding marketing partners</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Handshake className="w-4 h-4 text-[#1F3B8F] shrink-0" aria-hidden="true" />
                    <span>Exploring strategic partnerships</span>
                  </li>
                </ul>
              </div>

              {/* Privacy and Trust Panel */}
              <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-2">
                <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                  You control what you share.
                </h3>
                <ul className="flex flex-col gap-1.5 font-sans text-[14px] leading-[20px] text-[#444651]">
                  <li>• Profile contact details prefilled from your account.</li>
                  <li>• Your calculator results are not attached automatically.</li>
                  <li>• Optional participation permissions remain separate.</li>
                  <li>
                    • Your requirement is reviewed before being treated as a verified opportunity.
                  </li>
                </ul>
                <Link
                  href="/privacy"
                  className="mt-1 font-sans text-[13px] font-bold text-[#1F3B8F] hover:underline"
                >
                  Read our privacy policy
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Before You Submit FAQs */}
      <section className="py-12 bg-[#FFFFFF]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] tracking-[-0.5px] text-[#1A1B21] mb-6">
            Before you submit
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <details className="p-4 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0]">
              <summary className="font-sans text-[15px] font-bold leading-[20px] text-[#1A1B21] cursor-pointer">
                Can I submit a requirement without using JAS Funnel?
              </summary>
              <p className="mt-2 font-sans text-[14px] leading-[20px] text-[#444651]">
                Yes. This page works independently for any commercial, procurement, technology, or
                partnership requirement.
              </p>
            </details>
            <details className="p-4 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0]">
              <summary className="font-sans text-[15px] font-bold leading-[20px] text-[#1A1B21] cursor-pointer">
                Are business introductions guaranteed?
              </summary>
              <p className="mt-2 font-sans text-[14px] leading-[20px] text-[#444651]">
                No. Submitting a requirement allows JAS Connect to review your needs and explore
                relevant next steps without guaranteed outcomes.
              </p>
            </details>
            <details className="p-4 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0]">
              <summary className="font-sans text-[15px] font-bold leading-[20px] text-[#1A1B21] cursor-pointer">
                Will my calculator inputs be shared automatically?
              </summary>
              <p className="mt-2 font-sans text-[14px] leading-[20px] text-[#444651]">
                No. Exact calculator inputs stay in your browser unless you explicitly opt in to
                attach a safe diagnostic summary.
              </p>
            </details>
            <details className="p-4 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0]">
              <summary className="font-sans text-[15px] font-bold leading-[20px] text-[#1A1B21] cursor-pointer">
                Do I need to provide a budget?
              </summary>
              <p className="mt-2 font-sans text-[14px] leading-[20px] text-[#444651]">
                No. Budget and timeline fields are optional and help provide context if you already
                have ranges in mind.
              </p>
            </details>
          </div>
        </div>
      </section>
    </div>
  );
}
