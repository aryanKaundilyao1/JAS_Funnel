import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarCheck,
  Compass,
  ExternalLink,
  Handshake,
  Lightbulb,
  Package,
  Send,
  ShieldCheck,
  Terminal,
  UserPlus,
  Users,
} from "lucide-react";
import { RevealSection, SpotlightSurface } from "./MotionPrimitives";

const HOW_IT_WORKS_STEPS = [
  {
    number: "01",
    title: "Explore a tool.",
    description: "Choose a free utility that solves a relevant business problem.",
    icon: Compass,
  },
  {
    number: "02",
    title: "Get practical insights.",
    description:
      "Understand your requirements using transparent calculations and actionable information.",
    icon: Lightbulb,
  },
  {
    number: "03",
    title: "Take the next step.",
    description:
      "Submit a business requirement or explore relevant connections when you need additional support.",
    icon: ArrowRight,
  },
] as const;

const REQUIREMENT_CATEGORIES = [
  { label: "Customer acquisition", icon: UserPlus },
  { label: "Suppliers and procurement", icon: Package },
  { label: "Technology services", icon: Terminal },
  { label: "Qualified meetings", icon: CalendarCheck },
  { label: "Partnerships", icon: Handshake },
  { label: "Business consulting", icon: Briefcase },
] as const;

const TRUST_PRINCIPLES = [
  {
    title: "One free JAS Tools account",
    description:
      "Create a free JAS Tools account once to unlock the full toolkit, save your workspace in your browser, and prefill requirement submissions.",
  },
  {
    title: "Browser-side calculations",
    description: "Exact calculator inputs and funnel counts stay in your browser by default.",
  },
  {
    title: "Transparent data & JAS Connect",
    description:
      "Business requirements and optional research contributions are voluntary, purpose-specific, and handled by JAS Connect only when you choose to share.",
  },
] as const;

export function EcosystemSections() {
  return (
    <>
      {/* How JAS Tools Works */}
      <section className="py-12 lg:py-20 bg-[#FAF9FC] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <RevealSection>
            <div className="max-w-2xl mb-8 lg:mb-10">
              <h2 className="font-[family-name:var(--font-display)] text-[28px] leading-[34px] lg:text-[40px] lg:leading-[46px] tracking-[-0.5px] lg:tracking-[-0.75px] font-bold text-[#1A1B21]">
                From a question to a clear next step.
              </h2>
            </div>
          </RevealSection>

          <RevealSection delayMs={60}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {HOW_IT_WORKS_STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.number}
                    className="flex flex-col gap-2.5 pt-4 border-t border-[#D5D6E0]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-[family-name:var(--font-display)] text-[24px] leading-[30px] lg:text-[36px] lg:leading-[42px] font-semibold text-[#1F3B8F] tabular-nums">
                        {step.number}
                      </span>
                      <Icon className="w-5 h-5 text-[#6E707D]" aria-hidden="true" />
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] text-[20px] leading-[28px] font-semibold text-[#1A1B21]">
                      {step.title}
                    </h3>
                    <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* Business Requirement Generation Banner */}
      <section className="bg-[#1F3B8F] text-white">
        <SpotlightSurface tone="green" className="py-12 lg:py-20">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <RevealSection>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                <div className="lg:col-span-7 flex flex-col items-start gap-4">
                  <span className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#D8ECD6]">
                    FROM PLANNING TO ACTION
                  </span>
                  <h2 className="font-[family-name:var(--font-display)] text-[28px] leading-[34px] lg:text-[36px] lg:leading-[42px] tracking-[-0.5px] font-semibold text-white">
                    Your next opportunity starts here.
                  </h2>
                  <p className="font-sans text-[16px] leading-[24px] lg:text-[18px] lg:leading-[28px] text-[#D8ECD6] text-pretty max-w-prose">
                    Looking for new customers, qualified sales meetings, suppliers, technology
                    partners or professional services? Tell JAS what your business needs.
                  </p>

                  <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-2 w-full sm:w-auto">
                    <Link
                      href="/requirements"
                      className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-[8px] bg-[#D8ECD6] text-[#1E3A1D] font-sans text-[15px] font-bold leading-[20px] transition-all duration-150 ease-out hover:bg-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1F3B8F]"
                    >
                      <span>Submit a business requirement</span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>

                    <a
                      href="https://www.jasconnect.co.in"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold leading-[20px] text-white underline underline-offset-4 hover:text-[#D8ECD6] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8ECD6] rounded-[4px]"
                    >
                      <span>How JAS Connect works</span>
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>

                  <p className="font-sans text-[14px] leading-[20px] text-[#D8ECD6] pt-1">
                    Your information is shared with JAS only when you choose to submit a
                    requirement.
                  </p>
                </div>

                {/* Right Editorial Visualization: Commercial Requirement Categories */}
                <div className="lg:col-span-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {REQUIREMENT_CATEGORIES.map((category) => {
                      const Icon = category.icon;
                      return (
                        <div
                          key={category.label}
                          className="p-4 rounded-[8px] bg-[#002374] border border-[#D8ECD6]/30 flex items-center gap-3 transition-colors duration-200 hover:border-[#D8ECD6]/70"
                        >
                          <Icon className="w-5 h-5 text-[#D8ECD6] shrink-0" aria-hidden="true" />
                          <span className="font-sans text-[13px] font-bold leading-[18px] tracking-[0.2px] text-white">
                            {category.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </RevealSection>
          </div>
        </SpotlightSurface>
      </section>

      {/* Ecosystem & Community Section (links to jasconnect.co.in/community and /about, zero /network links) */}
      <section className="py-12 lg:py-20 bg-[#F2F8F1] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <RevealSection>
            <div className="max-w-2xl mb-8 lg:mb-10">
              <h2 className="font-[family-name:var(--font-display)] text-[28px] leading-[34px] lg:text-[40px] lg:leading-[46px] tracking-[-0.5px] lg:tracking-[-0.75px] font-bold text-[#1A1B21] mb-2">
                Business is better, connected.
              </h2>
              <p className="font-sans text-[16px] leading-[24px] lg:text-[18px] lg:leading-[28px] text-[#444651] text-pretty">
                Become part of a growing ecosystem of businesses, founders, professionals and
                industry contributors.
              </p>
            </div>
          </RevealSection>

          <RevealSection delayMs={60}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {/* Card 1: JAS Community */}
              <article className="h-full flex flex-col justify-between p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-[#1F3B8F] hover:shadow-[0_12px_28px_rgba(31,59,143,0.08)]">
                <div>
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] mb-4">
                    <Users className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-[family-name:var(--font-display)] text-[20px] leading-[28px] font-semibold text-[#1A1B21] mb-1.5">
                    JAS Community
                  </h3>
                  <p className="font-sans text-[16px] leading-[24px] text-[#444651] mb-2">
                    Connect with founders, businesses and industry professionals. Explore
                    conversations, collaborations, events and resources.
                  </p>
                  <p className="font-sans text-[14px] leading-[20px] text-[#6E707D] mb-5">
                    Onboarding happens through the existing JAS Community.
                  </p>
                </div>
                <footer className="pt-4 border-t border-[#E5E4EC]">
                  <a
                    href="https://www.jasconnect.co.in/community"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold leading-[20px] text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px]"
                  >
                    <span>Explore JAS Community</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </footer>
              </article>

              {/* Card 2: About JAS Tools & JAS Connect */}
              <article className="h-full flex flex-col justify-between p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-[#1F3B8F] hover:shadow-[0_12px_28px_rgba(31,59,143,0.08)]">
                <div>
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] mb-4">
                    <Building2 className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-[family-name:var(--font-display)] text-[20px] leading-[28px] font-semibold text-[#1A1B21] mb-1.5">
                    About JAS Tools
                  </h3>
                  <p className="font-sans text-[16px] leading-[24px] text-[#444651] mb-5">
                    Understand how JAS Tools relates to JAS Connect, why these utilities are free to
                    use, and how they support practical B2B decisions.
                  </p>
                </div>
                <footer className="pt-4 border-t border-[#E5E4EC]">
                  <Link
                    href="/about"
                    className="group inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold leading-[20px] text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px]"
                  >
                    <span>Learn about JAS Tools</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </footer>
              </article>

              {/* Card 3: Direct Requirement Intake */}
              <article className="h-full flex flex-col justify-between p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-[#1F3B8F] hover:shadow-[0_12px_28px_rgba(31,59,143,0.08)]">
                <div>
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] mb-4">
                    <Send className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-[family-name:var(--font-display)] text-[20px] leading-[28px] font-semibold text-[#1A1B21] mb-1.5">
                    Share a Business Requirement
                  </h3>
                  <p className="font-sans text-[16px] leading-[24px] text-[#444651] mb-5">
                    Ready to act on your pipeline or growth targets? Share your structured
                    requirement with JAS Connect when you want follow-up.
                  </p>
                </div>
                <footer className="pt-4 border-t border-[#E5E4EC]">
                  <Link
                    href="/requirements"
                    className="group inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold leading-[20px] text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px]"
                  >
                    <span>Submit a requirement</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </footer>
              </article>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* Trust & Privacy Section */}
      <section className="py-12 lg:py-20 bg-[#FFFFFF] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <RevealSection>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 lg:mb-10">
              <div className="flex items-start gap-3">
                <span className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[#F4F3F8] text-[#1F3B8F] shrink-0 mt-1">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 className="font-[family-name:var(--font-display)] text-[24px] leading-[30px] lg:text-[36px] lg:leading-[42px] tracking-[-0.25px] lg:tracking-[-0.5px] font-semibold text-[#1A1B21]">
                  Built to be useful. Designed to respect your data.
                </h2>
              </div>
              <Link
                href="/privacy"
                className="group inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold leading-[20px] text-[#1F3B8F] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] rounded-[4px] shrink-0"
              >
                <span>Learn how we handle information</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </RevealSection>

          <RevealSection delayMs={60}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 pt-6 border-t border-[#D5D6E0]">
              {TRUST_PRINCIPLES.map((principle) => (
                <div key={principle.title}>
                  <h3 className="font-[family-name:var(--font-display)] text-[18px] leading-[24px] font-bold text-[#1A1B21] mb-1.5">
                    {principle.title}
                  </h3>
                  <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
                    {principle.description}
                  </p>
                </div>
              ))}
            </div>
          </RevealSection>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-12 lg:py-20 bg-[#FAF9FC]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 text-center flex flex-col items-center gap-4">
          <RevealSection>
            <div className="flex flex-col items-center gap-4">
              <h2 className="font-[family-name:var(--font-display)] text-[28px] leading-[34px] lg:text-[40px] lg:leading-[46px] tracking-[-0.5px] lg:tracking-[-0.75px] font-bold text-[#1A1B21]">
                Make your next move count.
              </h2>
              <p className="font-sans text-[16px] leading-[24px] lg:text-[18px] lg:leading-[28px] text-[#444651] max-w-prose">
                Start with a free tool. Understand your business. Take action when you are ready.
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 pt-2 w-full sm:w-auto">
                <Link
                  href="/funnel"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold leading-[20px] transition-all duration-150 ease-out hover:bg-[#002374] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                >
                  <span>Try JAS Funnel</span>
                </Link>
                <a
                  href="https://www.jasconnect.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-[8px] bg-[#FFFFFF] text-[#1F3B8F] border border-[#D5D6E0] font-sans text-[15px] font-bold leading-[20px] transition-all duration-150 ease-out hover:bg-[#F4F3F8] hover:border-[#1F3B8F] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                >
                  <span>Explore JAS Connect</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>
    </>
  );
}
