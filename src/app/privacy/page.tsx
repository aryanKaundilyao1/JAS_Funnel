import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Calculator,
  ExternalLink,
  FileEdit,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { LegalDocumentLayout, type LegalTocItem } from "@/components/layout/LegalDocumentLayout";
import { buildPageMetadata, ROUTE_SEO_DEFAULTS } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/privacy"]);

const PRIVACY_TOC_ITEMS: readonly LegalTocItem[] = [
  { id: "section-01", label: "01. Introduction" },
  { id: "section-02", label: "02. Information we collect" },
  { id: "section-03", label: "03. Calculator inputs & storage" },
  { id: "section-04", label: "04. Business requirements" },
  { id: "section-05", label: "05. Diagnostic attachments" },
  { id: "section-06", label: "06. Research contributions" },
  { id: "section-07", label: "07. Analytics & technical info" },
  { id: "section-08", label: "08. How information is used" },
  { id: "section-09", label: "09. Permissions & choices" },
  { id: "section-10", label: "10. Sharing & providers" },
  { id: "section-11", label: "11. Data storage & security" },
  { id: "section-12", label: "12. Data retention" },
  { id: "section-13", label: "13. Access & withdrawal" },
  { id: "section-14", label: "14. International processing" },
  { id: "section-15", label: "15. External sites & community" },
  { id: "section-16", label: "16. Changes to this policy" },
  { id: "section-17", label: "17. Contact information" },
];

export default function PrivacyPage() {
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
            Plain-language overview — read the full sections below for complete details.
          </p>
        </div>

        <h2
          id="glance-heading"
          className="font-display text-[24px] font-semibold leading-[30px] tracking-[-0.25px] text-[#1F3B8F]"
        >
          Privacy at a glance
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          <div className="h-full p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-4">
            <div className="w-10 h-10 shrink-0 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center">
              <Calculator className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Browser-side calculations
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651] text-pretty">
                Exact calculator inputs are processed locally in your browser by default.
              </p>
            </div>
          </div>

          <div className="h-full p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-4">
            <div className="w-10 h-10 shrink-0 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Free verified account
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651] text-pretty">
                Public pages are open to guests; interactive tools require a free verified JAS Tools
                account and one-time profile setup.
              </p>
            </div>
          </div>

          <div className="h-full p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-4">
            <div className="w-10 h-10 shrink-0 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Separate permissions
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651] text-pretty">
                Requirement follow-up, optional diagnostic sharing and other participation choices
                serve separate purposes.
              </p>
            </div>
          </div>

          <div className="h-full p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex items-start gap-4">
            <div className="w-10 h-10 shrink-0 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] flex items-center justify-center">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Limited research and analytics
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651] text-pretty">
                Optional research uses broad metric ranges, while usage analytics are limited to
                approved application events.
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
        title="Privacy Policy"
        subtitle="Understand what information JAS Tools collects, how it is used and the choices available to you."
        breadcrumbLabel="Privacy Policy"
        effectiveDate="Pending approval"
        lastUpdated="Pending approval"
        version="Pending approval"
        printLabel="Print policy"
        alternateLink={{ label: "View Terms of Use", href: "/terms" }}
        glanceSection={glanceSection}
        tocItems={PRIVACY_TOC_ITEMS}
      >
        {/* Section 01 */}
        <section
          id="section-01"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            01. Introduction
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            This Privacy Policy describes how information is handled when you visit or use{" "}
            <strong className="text-[#1A1B21]">JAS Tools</strong> (
            <span className="font-mono text-[14px]">tools.jasconnect.co.in</span>), including the
            JAS Funnel calculator, voluntary business requirement submissions, optional research
            contributions, optional business-network interest selections and limited application
            usage analytics.
          </p>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            JAS Tools is operated by{" "}
            <span className="px-1.5 py-0.5 rounded-[4px] bg-[#F4F3F8] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21]">
              [Legal entity name pending legal review]
            </span>
            , located at{" "}
            <span className="px-1.5 py-0.5 rounded-[4px] bg-[#F4F3F8] border border-[#D5D6E0] font-mono text-[14px] text-[#1A1B21]">
              [Registered business address pending legal review]
            </span>
            .
          </p>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            The existing JAS Community website (
            <a
              href="https://www.jasconnect.co.in/community"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1F3B8F] underline"
            >
              jasconnect.co.in/community
            </a>
            ) and main JAS Connect website (
            <a
              href="https://www.jasconnect.co.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1F3B8F] underline"
            >
              jasconnect.co.in
            </a>
            ) may operate under their own applicable privacy notices.
          </p>
        </section>

        {/* Section 02 */}
        <section
          id="section-02"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            02. Information we collect
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Different information is processed depending on which parts of JAS Tools you use. Public
            informational pages (<span className="font-mono text-[14px]">/</span>,{" "}
            <span className="font-mono text-[14px]">/about</span>,{" "}
            <span className="font-mono text-[14px]">/privacy</span> and{" "}
            <span className="font-mono text-[14px]">/terms</span>) are accessible without an
            account. Accessing interactive utilities (
            <span className="font-mono text-[14px]">/funnel</span>,{" "}
            <span className="font-mono text-[14px]">/requirements</span> and{" "}
            <span className="font-mono text-[14px]">/account</span>) requires a free JAS Tools
            account with verified email authentication and one-time professional profile onboarding.
          </p>
          <div className="overflow-x-auto rounded-[12px] border border-[#D5D6E0]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F3F8] border-b border-[#D5D6E0]">
                <tr>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Information category
                  </th>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Examples
                  </th>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Collection method
                  </th>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Purpose
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5D6E0] font-sans text-[14px] leading-[20px] text-[#444651]">
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">
                    Account &amp; professional profile
                  </td>
                  <td className="p-4">
                    Verified email address (via WorkOS AuthKit / verification code), full name,
                    company name, role/designation, and optional unverified phone number, country
                    and industry.
                  </td>
                  <td className="p-4">
                    Mandatory free account sign-up (
                    <span className="font-mono text-[13px]">/auth/sign-up</span>) and one-time
                    onboarding (<span className="font-mono text-[13px]">/onboarding</span>);
                    editable in <span className="font-mono text-[13px]">/account</span>.
                  </td>
                  <td className="p-4">
                    Authenticating toolkit access, prefilling contact details on requirement forms
                    and supporting account management.
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">Calculator inputs</td>
                  <td className="p-4">
                    Revenue target, expected revenue, average deal value, conversion assumptions,
                    historical sales activity, optional acquisition economics.
                  </td>
                  <td className="p-4">Browser-side by default.</td>
                  <td className="p-4">
                    Running local pipeline calculations and scenario comparisons.
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">
                    Business &amp; contact information
                  </td>
                  <td className="p-4">
                    Name, email, company name, role, optional phone, company website, industry,
                    country, company size.
                  </td>
                  <td className="p-4">
                    Voluntary detailed requirement form (`/requirements`) or Quick Business Enquiry
                    on `/funnel` (including optional international phone number).
                  </td>
                  <td className="p-4">
                    Identifying the submitter and responding to authorized enquiries.
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">Commercial requirements</td>
                  <td className="p-4">
                    Requirement category, requirement description, target customers, target markets,
                    budget, currency, purchasing timeline, desired outcome.
                  </td>
                  <td className="p-4">
                    Voluntary detailed business requirement form or Quick Business Enquiry on
                    `/funnel`.
                  </td>
                  <td className="p-4">
                    Reviewing, clarifying and evaluating submitted commercial needs.
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">Research contributions</td>
                  <td className="p-4">
                    Approved broad metric ranges and business categories (no names, emails or raw
                    financial values).
                  </td>
                  <td className="p-4">Separate voluntary research contribution.</td>
                  <td className="p-4">Producing aggregated, safeguarded industry insights.</td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">Usage &amp; activity information</td>
                  <td className="p-4">
                    Limited server-confirmed authenticated activity events (such as{" "}
                    <span className="font-mono text-[13px]">TOOL_ACCESSED</span>,{" "}
                    <span className="font-mono text-[13px]">CALCULATOR_COMPLETED</span>,{" "}
                    <span className="font-mono text-[13px]">REPORT_EXPORTED</span>,{" "}
                    <span className="font-mono text-[13px]">ENQUIRY_SUBMITTED</span> and{" "}
                    <span className="font-mono text-[13px]">PROFILE_UPDATED</span>) plus allowlisted
                    application events—never raw calculator financials.
                  </td>
                  <td className="p-4">
                    Authenticated session activity and application analytics, subject to approved
                    processing rules.
                  </td>
                  <td className="p-4">
                    Understanding feature usage, reliability and product improvements.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 03 */}
        <section
          id="section-03"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            03. Calculator inputs and local storage
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Ordinary JAS Funnel calculations are performed locally inside your web browser. Even
            when signed in to your JAS Tools account, exact calculator financial inputs and funnel
            counts are not transmitted to JAS servers for calculation.
          </p>
          <div className="p-6 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex flex-col gap-4">
            <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#2C4A2B]">
              Default Browser-Side Flow
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2">
              <div className="p-4 rounded-[8px] bg-[#FFFFFF] border border-[#D8ECD6] text-center">
                <p className="font-sans text-[13px] font-bold text-[#1A1B21]">Calculator inputs</p>
                <p className="font-sans text-[13px] text-[#444651]">Entered in browser</p>
              </div>
              <ArrowRight
                className="w-5 h-5 text-[#2C4A2B] justify-self-center rotate-90 sm:rotate-0"
                aria-hidden="true"
              />
              <div className="p-4 rounded-[8px] bg-[#FFFFFF] border border-[#D8ECD6] text-center">
                <p className="font-sans text-[13px] font-bold text-[#1A1B21]">
                  Local calculation engine
                </p>
                <p className="font-sans text-[13px] text-[#444651]">Runs on your device</p>
              </div>
              <ArrowRight
                className="w-5 h-5 text-[#2C4A2B] justify-self-center rotate-90 sm:rotate-0"
                aria-hidden="true"
              />
              <div className="p-4 rounded-[8px] bg-[#FFFFFF] border border-[#D8ECD6] text-center">
                <p className="font-sans text-[13px] font-bold text-[#1A1B21]">Results</p>
                <p className="font-sans text-[13px] text-[#444651]">Displayed immediately</p>
              </div>
            </div>
            <p className="font-sans text-[14px] leading-[20px] text-[#2C4A2B]">
              Submitting a business requirement or contributing research is a separate, voluntary
              action. Loading the website still generates standard server requests and technical
              logs.
            </p>
          </div>
          <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-1.5">
            <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
              Optional &ldquo;Remember Inputs on This Device&rdquo; setting
            </h3>
            <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[14px] leading-[20px] text-[#444651]">
              <li>
                <strong className="text-[#1A1B21]">Disabled by default:</strong> Device-local
                storage for calculator inputs is off unless you turn it on.
              </li>
              <li>
                <strong className="text-[#1A1B21]">User-namespaced &amp; cleared on logout:</strong>{" "}
                When enabled, saved calculator state is stored under a user-namespaced browser key
                and is automatically cleared when you log out or request account deletion. You can
                also clear saved calculator information at any time from the calculator settings or
                your browser storage controls.
              </li>
              <li>
                <strong className="text-[#1A1B21]">Visualization preferences:</strong> Display
                preferences (such as selected chart views) may be stored separately in browser
                storage.
              </li>
              <li>
                <strong className="text-[#1A1B21]">
                  Quick-to-detailed handoff (`sessionStorage`):
                </strong>{" "}
                If you choose &ldquo;Have a detailed requirement? Submit here.&rdquo; from the Quick
                Business Enquiry on <span className="font-mono text-[13px]">/funnel</span>, any
                partially entered details (including optional phone number) and a limited diagnostic
                summary are temporarily stored in browser{" "}
                <span className="font-mono text-[13px]">sessionStorage</span> solely to prefill{" "}
                <span className="font-mono text-[13px]">/requirements</span> and are not transmitted
                to JAS servers until you submit a form.
              </li>
              <li>
                <strong className="text-[#1A1B21]">Shared devices:</strong> Anyone with access to a
                shared or public device may be able to view locally saved inputs if the setting is
                left enabled.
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
            04. Business requirement submissions
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Visitors may voluntarily submit a commercial requirement through either the detailed{" "}
            <span className="font-mono text-[14px]">/requirements</span> intake form or the{" "}
            <strong className="text-[#1A1B21]">Quick Business Enquiry</strong> on{" "}
            <span className="font-mono text-[14px]">/funnel</span>. Submitted information may
            include contact details (including an optional phone number), company details,
            requirement category, business requirement description or short note, optional
            commercial context (such as budget and timeline), the submission entry point (
            <span className="font-mono text-[13px]">quick_enquiry</span> or{" "}
            <span className="font-mono text-[13px]">detailed_form</span>) and relevant permission
            choices.
          </p>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Where authorized, this information is used to receive the submission, review its
            commercial relevance, verify and clarify the requirement, contact the submitter and
            evaluate appropriate commercial next steps.
          </p>
          <div className="p-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0]">
            <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
              <strong className="text-[#1A1B21]">Important notice:</strong> Requirement submissions
              are not automatically verified commercial opportunities. Submitting a requirement does
              not guarantee introductions, service delivery, funding or successful business
              outcomes. Final wording in this section is subject to legal review against the
              operational workflow.
            </p>
          </div>
        </section>

        {/* Section 05 */}
        <section
          id="section-05"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            05. Optional diagnostic attachments
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Visitors using the Quick Business Enquiry on{" "}
            <span className="font-mono text-[14px]">/funnel</span> or arriving at{" "}
            <span className="font-mono text-[14px]">/requirements</span> from JAS Funnel may
            optionally select{" "}
            <strong className="text-[#1A1B21]">
              &ldquo;Include a limited summary of my calculator results.&rdquo;
            </strong>{" "}
            (unchecked by default). Raw calculator inputs are never attached automatically;
            attachment requires a separate authorization and lets you inspect the exact broad metric
            ranges and diagnostic categories via{" "}
            <strong className="text-[#1A1B21]">&ldquo;Preview included summary&rdquo;</strong>{" "}
            before submitting.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div className="h-full p-4 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-1.5">
              <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#444651]">
                Without attachment
              </span>
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Requirement details only
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                Only your ordinary business requirement information and contact details are
                submitted. You can decline the attachment at any time.
              </p>
            </div>
            <div className="h-full p-4 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] flex flex-col gap-1.5">
              <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#2C4A2B]">
                With authorized attachment
              </span>
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                Requirement + limited summary
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                Includes your business requirement information plus the approved, previewed
                diagnostic summary (broad metric ranges and bottleneck categories).
              </p>
            </div>
          </div>
        </section>

        {/* Section 06 */}
        <section
          id="section-06"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            06. Research contributions
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Visitors may voluntarily contribute broad business and sales metric ranges—such as
            industry, company size band, revenue gap band, deal value band, conversion ranges and
            supported business bottleneck categories.
          </p>
          <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[16px] leading-[24px] text-[#444651]">
            <li>Research participation is optional and requires a separate authorization.</li>
            <li>
              The research contribution form does not request names, email addresses or company
              identifiers.
            </li>
            <li>
              Raw financial values are excluded from the approved research contribution payload.
            </li>
            <li>Research records are kept logically separate from identifiable contact records.</li>
            <li>
              Any published statistics are intended to be aggregated and subject to approved
              small-sample safeguards.
            </li>
          </ul>
        </section>

        {/* Section 07 */}
        <section
          id="section-07"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            07. Usage analytics and technical information
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Subject to applicable privacy settings and approved processing rules, JAS Tools records
            limited, server-confirmed authenticated activity events (including{" "}
            <span className="font-mono text-[13px]">TOOL_ACCESSED</span>,{" "}
            <span className="font-mono text-[13px]">CALCULATOR_COMPLETED</span>,{" "}
            <span className="font-mono text-[13px]">REPORT_EXPORTED</span>,{" "}
            <span className="font-mono text-[13px]">ENQUIRY_SUBMITTED</span>,{" "}
            <span className="font-mono text-[13px]">DETAILED_REQUIREMENT_SUBMITTED</span>,{" "}
            <span className="font-mono text-[13px]">PROFILE_COMPLETED</span> and{" "}
            <span className="font-mono text-[13px]">PROFILE_UPDATED</span>) alongside allowlisted
            interaction events:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[
              "Tool viewed",
              "Calculator started",
              "Calculator completed",
              "Scenario changed",
              "Chart type changed",
              "Report exported",
              "Requirement form started",
              "Successful submission",
              "Community link clicked",
            ].map((eventLabel) => (
              <span
                key={eventLabel}
                className="px-2.5 py-1 rounded-[4px] bg-[#F4F3F8] border border-[#D5D6E0] font-mono text-[13px] font-medium text-[#1A1B21]"
              >
                {eventLabel}
              </span>
            ))}
          </div>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Approved analytics events do not intentionally contain raw calculator inputs,
            confidential requirement descriptions or contact details.
          </p>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Separately, operating the web application may involve technical processing such as
            request timestamps, request identifiers, error categories, security and abuse-prevention
            signals, IP address processing where used, browser storage and operational logs. Details
            of any external analytics, abuse-prevention or infrastructure processors remain{" "}
            <span className="font-mono text-[14px] text-[#1A1B21]">
              [Pending infrastructure and legal review]
            </span>
            .
          </p>
        </section>

        {/* Section 08 */}
        <section
          id="section-08"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            08. How information is used
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Depending on the features you use and the permissions you grant, information may be used
            to:
          </p>
          <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[16px] leading-[24px] text-[#444651]">
            <li>Operate the JAS Tools website and provide calculator functionality.</li>
            <li>
              Process voluntarily submitted business requirements, review and verify commercial
              needs and respond to authorized enquiries.
            </li>
            <li>
              Manage optional participation interests (such as contributor or service-provider
              interest) where selected.
            </li>
            <li>
              Improve JAS Tools and understand aggregate business challenges through optional,
              safeguarded research.
            </li>
            <li>Prevent abuse, diagnose errors and maintain application reliability.</li>
          </ul>
          <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
            Information required for requested functionality is distinct from optional research
            participation or optional network participation. Applicable legal bases for each
            processing activity are{" "}
            <span className="font-mono text-[14px] text-[#1A1B21]">[Pending legal review]</span>.
          </p>
        </section>

        {/* Section 09 */}
        <section
          id="section-09"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            09. Permissions and user choices
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Account operation, Terms of Use acceptance and Privacy Policy acknowledgment are kept
            distinct from optional permissions. Optional permissions (such as commercial follow-up
            beyond your submitted requirement, diagnostic attachment, research contribution,
            marketing or community/ecosystem participation) are unchecked by default. Declining
            optional participation does not prevent access to your account or calculator usage, does
            not enroll you into JAS Community and does not permit unrelated marketing or
            unrestricted third-party sharing.
          </p>
          <div className="overflow-x-auto rounded-[12px] border border-[#D5D6E0]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F3F8] border-b border-[#D5D6E0]">
                <tr>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Permission type
                  </th>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Purpose
                  </th>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Optional?
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5D6E0] font-sans text-[14px] leading-[20px] text-[#444651]">
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">
                    Account operation, Terms &amp; Privacy acknowledgment
                  </td>
                  <td className="p-4">
                    Enables verified email sign-in, profile onboarding and core toolkit operation.
                  </td>
                  <td className="p-4">Required for account registration and onboarding.</td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">
                    Requirement-specific contact authorization
                  </td>
                  <td className="p-4">
                    Allows JAS to review and follow up on your submitted business requirement.
                  </td>
                  <td className="p-4">Required for submitting a requirement.</td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">Diagnostic attachment</td>
                  <td className="p-4">
                    Attaches a limited JAS Funnel diagnostic summary to your requirement submission.
                  </td>
                  <td className="p-4">Optional (unchecked by default).</td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">Research contribution</td>
                  <td className="p-4">
                    Contributes broad, non-identifying metric ranges to aggregated industry
                    research.
                  </td>
                  <td className="p-4">Optional and separate.</td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">Contributor interest</td>
                  <td className="p-4">
                    Indicates interest in contributing insights or feedback to the JAS ecosystem.
                  </td>
                  <td className="p-4">Optional (unchecked by default).</td>
                </tr>
                <tr className="align-top">
                  <td className="p-4 font-bold text-[#1A1B21]">Service-provider interest</td>
                  <td className="p-4">
                    Indicates interest in being considered within the JAS service-provider
                    ecosystem.
                  </td>
                  <td className="p-4">Optional (unchecked by default).</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 10 */}
        <section
          id="section-10"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            10. Information sharing and service providers
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Submitted business requirement information is handled according to its authorized
            purposes and applicable policy. Depending on the deployed environment and your
            authorizations, information may be accessed by:
          </p>
          <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[16px] leading-[24px] text-[#444651]">
            <li>
              Authorized internal JAS personnel reviewing requirements or maintaining the platform.
            </li>
            <li>
              <strong>Render</strong> (application hosting and managed HTTPS delivery for the web
              application and server routes).
            </li>
            <li>
              <strong>Neon</strong> (encrypted managed PostgreSQL storage for account profiles,
              business requirements, consent records, and limited toolkit activity).
            </li>
            <li>
              <strong>WorkOS (AuthKit)</strong> (passwordless email verification and authenticated
              session management).
            </li>
            <li>
              Potential commercial introductions, solely where consistent with the approved
              authorization process.
            </li>
            <li>Legal or regulatory authorities where disclosure is required by applicable law.</li>
          </ul>
          <p className="font-mono text-[14px] text-[#1A1B21] bg-[#F4F3F8] p-3 rounded-[8px] border border-[#D5D6E0]">
            [Standalone beta infrastructure providers: Render, Neon, WorkOS AuthKit — final legal
            processor disclosures pending owner and legal review]
          </p>
        </section>

        {/* Section 11 */}
        <section
          id="section-11"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            11. Data storage and security
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            JAS Tools is designed with technical and organizational safeguards—some implemented at
            the application layer and others dependent on final production deployment verification:
          </p>
          <ul className="list-disc pl-6 flex flex-col gap-1.5 font-sans text-[16px] leading-[24px] text-[#444651]">
            <li>
              Server-side validation, permission records, request limits and redacted application
              logs.
            </li>
            <li>
              Restricted database access, authorized internal review and secure infrastructure
              configuration (subject to production deployment verification).
            </li>
          </ul>
          <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
            No information system can guarantee absolute security. Final security and storage
            disclosures remain subject to infrastructure verification and legal review.
          </p>
        </section>

        {/* Section 12 */}
        <section
          id="section-12"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            12. Data retention
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Specific retention durations are currently pending legal approval. You can clear
            device-local calculator data at any time using the calculator setting or your browser
            controls.
          </p>
          <div className="overflow-x-auto rounded-[12px] border border-[#D5D6E0]">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F4F3F8] border-b border-[#D5D6E0]">
                <tr>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Information type
                  </th>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Retention criteria
                  </th>
                  <th scope="col" className="p-4 font-sans text-[13px] font-bold text-[#1A1B21]">
                    Relevant user choices
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5D6E0] font-sans text-[14px] leading-[20px] text-[#444651]">
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">JAS Tools account &amp; profile</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">
                    Update profile, download JSON export or request deletion in{" "}
                    <span className="font-mono text-[13px]">/account</span>.
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Authenticated toolkit activity</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">
                    Included in JSON export; automated purging disabled under{" "}
                    <span className="font-mono text-[13px]">PENDING_LEGAL_POLICY</span>.
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Business requirements</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">
                    Request withdrawal or deletion via approved contact channel.
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Contact records</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">Request access, correction or deletion where applicable.</td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Permission records</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">Withdraw optional permissions at any time.</td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Optional participation interests</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">
                    Optional at submission; withdrawable via approved contact channel.
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Research contributions</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">
                    Separate, optional contribution without contact identifiers.
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Usage analytics</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">
                    Subject to applicable privacy settings and approved rules.
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Technical logs</td>
                  <td className="p-4 font-mono text-[13px]">[Pending approval]</td>
                  <td className="p-4">
                    Retained for security and reliability under approved rules.
                  </td>
                </tr>
                <tr>
                  <td className="p-4 font-bold text-[#1A1B21]">Device-local calculator data</td>
                  <td className="p-4">Stored locally only when enabled.</td>
                  <td className="p-4">
                    Clearable anytime in calculator settings or browser storage.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 13 */}
        <section
          id="section-13"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            13. Access, correction and withdrawal
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Depending on applicable law and the circumstances of processing, you may access, export,
            correct or request deletion of your account information directly from{" "}
            <Link href="/account" className="text-[#1F3B8F] underline font-bold">
              /account
            </Link>{" "}
            (using <span className="font-mono text-[13px]">GET /api/auth/me?export=true</span> for a
            JSON data export or <span className="font-mono text-[13px]">DELETE /api/auth/me</span>{" "}
            to record an account deletion request), withdraw optional permissions, or request
            withdrawal of a submitted requirement.
          </p>
          <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
            Note that logging out or clearing browser storage removes locally saved calculator data
            from your device, but does not delete account or requirement records already stored on
            JAS servers. Additional requests can be submitted through the approved privacy contact
            channel once published in Section 17.
          </p>
        </section>

        {/* Section 14 */}
        <section
          id="section-14"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            14. International data processing
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Disclosures regarding hosting locations, international business operations, potential
            cross-border processing and applicable safeguards are{" "}
            <span className="font-mono text-[14px] text-[#1A1B21]">
              [Pending infrastructure and legal review]
            </span>
            .
          </p>
        </section>

        {/* Section 15 */}
        <section
          id="section-15"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            15. External websites and community
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            JAS Tools links to the main{" "}
            <a
              href="https://www.jasconnect.co.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1F3B8F] underline"
            >
              JAS Connect
            </a>{" "}
            website and the existing{" "}
            <a
              href="https://www.jasconnect.co.in/community"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1F3B8F] underline"
            >
              JAS Community
            </a>{" "}
            website.
          </p>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Community onboarding takes place on the existing JAS Community website rather than
            inside JAS Tools. Clicking a community link does not complete a membership registration.
            Applicable external privacy notices will be linked here once their URLs are confirmed.
          </p>
        </section>

        {/* Section 16 */}
        <section
          id="section-16"
          className="scroll-mt-24 pb-8 border-b border-[#D5D6E0] flex flex-col gap-4"
        >
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            16. Changes to this policy
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Updates to this Privacy Policy will be reflected by an updated policy version, effective
            date and last updated date at the top of this page, along with appropriate notification
            practices for material changes subject to legal approval.
          </p>
        </section>

        {/* Section 17 */}
        <section id="section-17" className="scroll-mt-24 flex flex-col gap-4">
          <h2 className="font-display text-[24px] font-semibold leading-[30px] text-[#1F3B8F]">
            17. Questions about your information?
          </h2>
          <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
            Contact JAS through its approved privacy contact channel for questions about this notice
            or requests concerning your information.
          </p>

          <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] flex flex-col gap-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-[14px] leading-[20px]">
              <div>
                <dt className="font-bold text-[#1A1B21]">Responsible legal entity</dt>
                <dd className="font-mono text-[13px] text-[#444651]">[Pending legal review]</dd>
              </div>
              <div>
                <dt className="font-bold text-[#1A1B21]">Approved privacy email</dt>
                <dd className="font-mono text-[13px] text-[#444651]">[Pending approval]</dd>
              </div>
              <div>
                <dt className="font-bold text-[#1A1B21]">Approved contact address</dt>
                <dd className="font-mono text-[13px] text-[#444651]">[Pending legal review]</dd>
              </div>
              <div>
                <dt className="font-bold text-[#1A1B21]">Privacy / grievance contact</dt>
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
                General company website link — not a dedicated privacy-request channel until
                approved.
              </p>
            </div>
          </div>

          <div
            data-print-hidden="true"
            className="pt-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[14px] font-bold text-[#1F3B8F] hover:underline"
              >
                <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Return to JAS Tools</span>
              </Link>
              <Link
                href="/terms"
                className="inline-flex items-center min-h-[44px] font-sans text-[14px] font-bold text-[#1F3B8F] hover:underline"
              >
                View Terms of Use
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
