import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Calculator,
  CheckSquare,
  ExternalLink,
  FileEdit,
  Handshake,
  Info,
  Shield,
} from "lucide-react";
import { LegalDocumentLayout, type LegalTocItem } from "@/components/layout/LegalDocumentLayout";
import { buildPageMetadata, ROUTE_SEO_DEFAULTS } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/terms"]);

const TERMS_TOC_ITEMS: readonly LegalTocItem[] = [
  { id: "section-01", label: "01. Introduction and scope" },
  { id: "section-02", label: "02. Access to JAS Tools" },
  { id: "section-03", label: "03. Calculator limitations" },
  { id: "section-04", label: "04. User responsibilities" },
  { id: "section-05", label: "05. Business requirements" },
  { id: "section-06", label: "06. Ecosystem interests" },
  { id: "section-07", label: "07. Research contributions" },
  { id: "section-08", label: "08. Commercial services" },
  { id: "section-09", label: "09. Acceptable use" },
  { id: "section-10", label: "10. Intellectual property" },
  { id: "section-11", label: "11. Privacy & data handling" },
  { id: "section-12", label: "12. External sites & community" },
  { id: "section-13", label: "13. Availability & changes" },
  { id: "section-14", label: "14. Disclaimers & liability" },
  { id: "section-15", label: "15. Governing law" },
  { id: "section-16", label: "16. Changes to these terms" },
  { id: "section-17", label: "17. Contact information" },
];

export default function TermsPage() {
  const glanceSection = (
    <section
      aria-labelledby="glance-heading"
      className="py-10 sm:py-12 bg-[#FAF9FC] border-b border-[#D5D6E0]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-[#FEF3C7] text-[#9A5B00] border border-[#9A5B00]/20 font-sans text-[12px] font-bold leading-[16px] tracking-[0.4px]">
            <FileEdit className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Draft — Pending Legal &amp; Owner Review</span>
          </div>
          <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
            Plain-language overview — does not replace the detailed terms below.
          </p>
        </div>

        <h2
          id="glance-heading"
          className="font-display text-[24px] font-semibold leading-[30px] tracking-[-0.25px] text-[#1F3B8F]"
        >
          Terms at a glance
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          <div className="h-full p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-4">
            <div className="w-10 h-10 shrink-0 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center">
              <Calculator className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Free verified account
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651] text-pretty">
                Public pages are open to guests; using JAS Funnel and requirement intake requires a
                free verified JAS Tools account.
              </p>
            </div>
          </div>

          <div className="h-full p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-4">
            <div className="w-10 h-10 shrink-0 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Planning estimates
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651] text-pretty">
                Calculator results depend on the accuracy of your inputs and assumptions.
              </p>
            </div>
          </div>

          <div className="h-full p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-4">
            <div className="w-10 h-10 shrink-0 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center">
              <CheckSquare className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Genuine business requirements
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651] text-pretty">
                Submit accurate commercial information that you are authorized to share.
              </p>
            </div>
          </div>

          <div className="h-full p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-4">
            <div className="w-10 h-10 shrink-0 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center">
              <Handshake className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                No guaranteed outcomes
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651] text-pretty">
                Requirement submissions are reviewed and do not guarantee customers, suppliers,
                meetings or introductions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <div id="top">
      <LegalDocumentLayout
        title="Terms of Use"
        subtitle="Understand the conditions of using JAS Tools and the limitations of its business planning utilities."
        breadcrumbLabel="Terms of Use"
        effectiveDate="Pending approval"
        lastUpdated="Pending approval"
        version="Pending approval"
        printLabel="Print terms"
        alternateLink={{ label: "View Privacy Policy", href: "/privacy" }}
        glanceSection={glanceSection}
        tocItems={TERMS_TOC_ITEMS}
      >
        {/* Section 01 */}
        <section
          id="section-01"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            01. Introduction and scope
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            These Terms of Use govern your access to and use of{" "}
            <strong className="text-[#1A1B21]">JAS Tools</strong> (
            <span className="font-mono text-[14px]">tools.jasconnect.co.in</span>), including the
            JAS Funnel calculator, future utilities as they become available, voluntary business
            requirement submissions, optional research contributions and optional business
            participation interests.
          </p>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            JAS Tools is provided by{" "}
            <span className="px-1.5 py-0.5 rounded-[4px] bg-[#F4F3F8] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21]">
              [Legal entity name pending legal review]
            </span>
            ,{" "}
            <span className="px-1.5 py-0.5 rounded-[4px] bg-[#F4F3F8] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21]">
              [Registered business address pending legal review]
            </span>
            . Separate commercial engagements with JAS Connect may be governed by their own written
            agreements.
          </p>
        </section>

        {/* Section 02 */}
        <section
          id="section-02"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            02. Access to JAS Tools
          </h2>
          <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[16px] leading-[24px] text-[#444651]">
            <li>
              Public informational pages (<span className="font-mono text-[14px]">/</span>,{" "}
              <span className="font-mono text-[14px]">/about</span>,{" "}
              <span className="font-mono text-[14px]">/privacy</span> and{" "}
              <span className="font-mono text-[14px]">/terms</span>) are accessible without an
              account.
            </li>
            <li>
              Accessing interactive utilities (
              <span className="font-mono text-[14px]">/funnel</span>,{" "}
              <span className="font-mono text-[14px]">/requirements</span> and{" "}
              <span className="font-mono text-[14px]">/account</span>) requires a free JAS Tools
              account with verified email authentication (via WorkOS AuthKit / verification code)
              and one-time professional profile onboarding (
              <span className="font-mono text-[14px]">/onboarding</span>: full name, company name,
              role/designation, and optional unverified phone, country and industry).
            </li>
            <li>
              Once signed in, calculator results and supported report-export functions remain free
              to use and are not gated behind a commercial purchase or lead-submission obligation.
            </li>
            <li>
              You may manage your profile, export your account data (
              <span className="font-mono text-[13px]">GET /api/auth/me?export=true</span>), or
              request account deletion (
              <span className="font-mono text-[13px]">DELETE /api/auth/me</span>) from{" "}
              <span className="font-mono text-[14px]">/account</span>. Logging out clears
              user-namespaced local calculator storage from your browser.
            </li>
            <li>
              Commercial services offered separately by JAS Connect may be subject to separate
              agreements and commercial terms.
            </li>
          </ul>
          <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
            Availability of current free utilities does not imply that all future JAS products or
            commercial services will remain free of charge.
          </p>
        </section>

        {/* Section 03 */}
        <section
          id="section-03"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            03. Calculator methodology and limitations
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            JAS Funnel uses deterministic calculations based on the revenue targets, average deal
            values, conversion assumptions and other figures you provide. Outputs may include
            required prospects, required meetings, qualified opportunities, deals, nominal pipeline
            value, sales economics, scenario comparisons and action plans.
          </p>
          <div className="p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Info className="w-5 h-5 text-[#2C4A2B] shrink-0" aria-hidden="true" />
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Planning estimates, not guaranteed outcomes
              </h3>
            </div>
            <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[14px] leading-[20px] text-[#444651]">
              <li>Outputs depend directly on the accuracy and realism of your inputs.</li>
              <li>Scenarios are hypothetical modeling exercises, not predictions.</li>
              <li>
                Example assumptions shown in the interface are illustrative and not verified
                industry benchmarks.
              </li>
              <li>
                Actual commercial results depend on execution, market conditions and sales-cycle
                timing.
              </li>
              <li>
                JAS Funnel is a business planning utility, not a guarantee of revenue or commercial
                success.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 04 */}
        <section
          id="section-04"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            04. User responsibilities
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            When using JAS Tools, you are responsible for:
          </p>
          <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[16px] leading-[24px] text-[#444651]">
            <li>
              Providing accurate registration, onboarding and commercial information and using
              commercially reasonable assumptions.
            </li>
            <li>
              Maintaining the security of your verified email session and logging out on shared
              devices.
            </li>
            <li>
              Independently evaluating calculator outputs before making business or financial
              decisions.
            </li>
            <li>Submitting only information that you are authorized to share.</li>
            <li>
              Avoiding submission of confidential third-party information without proper
              authorization.
            </li>
            <li>Avoiding misleading, inaccurate or fraudulent commercial requirements.</li>
          </ul>
        </section>

        {/* Section 05 */}
        <section
          id="section-05"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            05. Business requirement submissions
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Visitors may voluntarily submit commercial requirements through either the detailed{" "}
            <span className="font-mono text-[14px]">/requirements</span> form or the{" "}
            <strong className="text-[#1A1B21]">Quick Business Enquiry</strong> on{" "}
            <span className="font-mono text-[14px]">/funnel</span>—including requirement categories,
            descriptions or short notes, contact and company information (with an optional phone
            number), optional budgets, target markets, purchasing timelines and an optional
            authorized diagnostic summary (&ldquo;Include a limited summary of my calculator
            results.&rdquo;, unchecked by default). If you hand off from Quick Business Enquiry to{" "}
            <span className="font-mono text-[14px]">/requirements</span>, your partial inputs are
            carried over locally via browser{" "}
            <span className="font-mono text-[13px]">sessionStorage</span> until you choose to
            submit.
          </p>
          <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-4">
            <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#444651]">
              Requirement Review Sequence
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2">
              <div className="p-4 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-center">
                <p className="font-sans text-[13px] font-bold text-[#1A1B21]">
                  Submission received
                </p>
                <p className="font-sans text-[13px] text-[#444651]">Voluntary intake logged</p>
              </div>
              <ArrowRight
                className="w-5 h-5 text-[#1F3B8F] justify-self-center rotate-90 sm:rotate-0"
                aria-hidden="true"
              />
              <div className="p-4 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-center">
                <p className="font-sans text-[13px] font-bold text-[#1A1B21]">
                  Review &amp; verification
                </p>
                <p className="font-sans text-[13px] text-[#444651]">
                  Relevance &amp; clarity check
                </p>
              </div>
              <ArrowRight
                className="w-5 h-5 text-[#1F3B8F] justify-self-center rotate-90 sm:rotate-0"
                aria-hidden="true"
              />
              <div className="p-4 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-center">
                <p className="font-sans text-[13px] font-bold text-[#1A1B21]">
                  Appropriate next steps
                </p>
                <p className="font-sans text-[13px] text-[#444651]">Authorized follow-up only</p>
              </div>
            </div>
          </div>
          <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[16px] leading-[24px] text-[#444651]">
            <li>
              Submitting a requirement does not create a service contract or a verified commercial
              opportunity.
            </li>
            <li>
              Requirements may be reviewed, clarified or declined if unsuitable or incomplete.
            </li>
            <li>
              JAS may contact you strictly within the scope of your authorization, without
              guaranteed response times or outcomes.
            </li>
          </ul>
        </section>

        {/* Section 06 */}
        <section
          id="section-06"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            06. Contributor and service-provider interests
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Visitors may optionally indicate interest in participating in the broader JAS business
            ecosystem. An expression of interest is distinct from formal onboarding or a commercial
            arrangement.
          </p>
          <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
            Indicating interest does not promise contributor rewards, guaranteed leads, client
            access, exclusive partnerships or automatic service-provider approval.
          </p>
        </section>

        {/* Section 07 */}
        <section
          id="section-07"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            07. Research contributions
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Optional research participation is separate from ordinary calculator usage.
            Contributions use broad metric ranges under separate authorization for limited,
            safeguarded research purposes with data minimization.
          </p>
          <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
            See the{" "}
            <Link href="/privacy" className="text-[#1F3B8F] underline font-bold">
              Privacy Policy
            </Link>{" "}
            for details on how research contributions are handled.
          </p>
        </section>

        {/* Section 08 */}
        <section
          id="section-08"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            08. Commercial services and introductions
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            JAS Tools provides free utilities, whereas JAS Connect offers separate commercial
            services—such as opportunity intelligence, managed GTM, relevant sales support,
            commercial requirement review and authorized business introductions.
          </p>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Any commercial engagement requires separate approval, defined scope and contractual
            terms. Submitting a requirement creates no obligation to purchase JAS services and no
            guarantee of meetings, clients, funding, supplier relationships or revenue.
          </p>
        </section>

        {/* Section 09 */}
        <section
          id="section-09"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            09. Acceptable use
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            You agree not to misuse JAS Tools. Prohibited conduct includes:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-1.5">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Submission integrity
              </h3>
              <ul className="list-disc pl-5 flex flex-col gap-1 font-sans text-[14px] leading-[20px] text-[#444651]">
                <li>Fraudulent or misleading submissions</li>
                <li>Spam or automated submission abuse</li>
                <li>Impersonation of another person or business</li>
                <li>Unauthorized disclosure of third-party info</li>
              </ul>
            </div>
            <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-1.5">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Platform security
              </h3>
              <ul className="list-disc pl-5 flex flex-col gap-1 font-sans text-[14px] leading-[20px] text-[#444651]">
                <li>Unauthorized access attempts</li>
                <li>Disrupting application operations</li>
                <li>Submitting malicious code or content</li>
                <li>Attempting to bypass security protections</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 10 */}
        <section
          id="section-10"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            10. Intellectual property
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Provisions governing JAS branding, website content, software and calculation tools,
            user-submitted information, generated reports and permitted use of calculator outputs
            are <span className="font-mono text-[14px] text-[#1A1B21]">[Pending legal review]</span>
            .
          </p>
        </section>

        {/* Section 11 */}
        <section
          id="section-11"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            11. Privacy and data handling
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            How JAS Tools collects and handles information is explained in the separate Privacy
            Policy. Accepting these Terms and acknowledging the Privacy Policy for account operation
            and onboarding does not grant blanket authorization for optional commercial contact,
            diagnostic attachment, research contribution, marketing or community/ecosystem
            participation; purpose-specific permissions remain separate. Exact calculator inputs
            remain browser-side by default, while limited server-confirmed authenticated activity
            events (<span className="font-mono text-[13px]">TOOL_ACCESSED</span>,{" "}
            <span className="font-mono text-[13px]">CALCULATOR_COMPLETED</span>,{" "}
            <span className="font-mono text-[13px]">REPORT_EXPORTED</span>, etc.) are recorded for
            reliability and product improvement.
          </p>
          <div>
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] text-[#2C4A2B] font-sans text-[14px] font-bold hover:border-[#2C4A2B] transition-colors duration-150"
            >
              <Shield className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Read the Privacy Policy</span>
              <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Section 12 */}
        <section
          id="section-12"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            12. External websites and community
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            JAS Tools links to the main{" "}
            <a
              href="https://www.jasconnect.co.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#1F3B8F] underline"
            >
              <span>JAS Connect</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>{" "}
            website and the existing{" "}
            <a
              href="https://www.jasconnect.co.in/community"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#1F3B8F] underline"
            >
              <span>JAS Community</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>{" "}
            website. External websites and the existing community may operate under their own
            applicable terms and privacy policies.
          </p>
        </section>

        {/* Section 13 */}
        <section
          id="section-13"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            13. Service availability and changes
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            JAS Tools may undergo maintenance, updates to calculators, changes to supported
            functionality or temporary service interruptions. Continuous uptime or uninterrupted
            availability is not guaranteed.
          </p>
        </section>

        {/* Section 14 */}
        <section
          id="section-14"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            14. Disclaimers and liability
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Substantive legal clauses covering calculator limitations, service availability,
            reliance on outputs, warranties and applicable liability limitations are{" "}
            <span className="font-mono text-[14px] text-[#1A1B21]">[Pending legal review]</span>.
          </p>
        </section>

        {/* Section 15 */}
        <section
          id="section-15"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            15. Governing law and dispute resolution
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Governing law, applicable jurisdiction, dispute resolution procedures and related legal
            provisions are{" "}
            <span className="font-mono text-[14px] text-[#1A1B21]">
              [Pending legal entity confirmation and legal review]
            </span>
            .
          </p>
        </section>

        {/* Section 16 */}
        <section
          id="section-16"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            16. Changes to these terms
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Revisions to these Terms will be indicated by updating the terms version, effective date
            and last updated date at the top of this page, along with approved notification
            practices where required.
          </p>
        </section>

        {/* Section 17 */}
        <section id="section-17" className="scroll-mt-24 flex flex-col gap-4">
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            17. Questions about these terms?
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Contact JAS through its approved legal contact channel for questions regarding these
            Terms of Use.
          </p>

          <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-[14px] leading-[20px]">
              <div>
                <dt className="font-bold text-[#1A1B21]">Responsible legal entity</dt>
                <dd className="font-mono text-[13px] text-[#444651]">[Pending legal review]</dd>
              </div>
              <div>
                <dt className="font-bold text-[#1A1B21]">Approved legal contact email</dt>
                <dd className="font-mono text-[13px] text-[#444651]">[Pending approval]</dd>
              </div>
              <div>
                <dt className="font-bold text-[#1A1B21]">Relevant business address</dt>
                <dd className="font-mono text-[13px] text-[#444651]">[Pending legal review]</dd>
              </div>
              <div>
                <dt className="font-bold text-[#1A1B21]">Other approved contact details</dt>
                <dd className="font-mono text-[13px] text-[#444651]">[Pending approval]</dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#D5D6E0] flex flex-wrap items-center justify-between gap-4">
              <a
                href="https://www.jasconnect.co.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#1F3B8F] font-sans text-[14px] font-bold hover:border-[#1F3B8F] transition-colors duration-150"
              >
                <span>Visit JAS Connect</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                General company website link — not a verified dedicated legal contact mechanism
                until approved.
              </p>
            </div>
          </div>

          <div
            data-print-hidden="true"
            className="pt-4 border-t border-[#D5D6E0] flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/privacy"
                className="inline-flex items-center min-h-[44px] font-sans text-[14px] font-bold text-[#1F3B8F] hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center min-h-[44px] font-sans text-[14px] font-bold text-[#1F3B8F] hover:underline"
              >
                About JAS Tools
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[14px] font-bold text-[#1F3B8F] hover:underline"
              >
                <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Return to JAS Tools</span>
              </Link>
            </div>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[14px] font-bold text-[#444651] hover:text-[#1F3B8F]"
            >
              <span>Back to top</span>
              <ArrowUp className="w-[18px] h-[18px]" aria-hidden="true" />
            </a>
          </div>
        </section>
      </LegalDocumentLayout>
    </div>
  );
}
