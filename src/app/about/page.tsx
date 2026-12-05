import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Briefcase,
  ExternalLink,
  Eye,
  Lock,
  Package,
  Route,
  ScatterChart,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  User,
} from "lucide-react";
import { buildPageMetadata, ROUTE_SEO_DEFAULTS } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/about"]);

export default function AboutPage() {
  return (
    <div>
      {/* Hero — Our Mission */}
      <section className="py-16 sm:py-20 border-b border-[#D5D6E0] bg-[#FAF9FC]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col items-start gap-4">
              <span className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#6E707D]">
                ABOUT JAS TOOLS
              </span>
              <h1 className="font-display text-[36px] sm:text-[52px] lg:text-[64px] font-bold leading-[42px] sm:leading-[58px] lg:leading-[70px] tracking-[-1.25px] text-[#1F3B8F] text-balance">
                Better business decisions should be accessible to everyone.
              </h1>
              <p className="font-sans text-[18px] leading-[28px] text-[#444651] max-w-prose text-pretty">
                We&apos;re building practical, free business utilities that help companies
                understand their challenges, evaluate opportunities and turn complex commercial
                questions into clear next steps.
              </p>
              <p className="font-sans text-[16px] leading-[24px] text-[#444651] max-w-prose">
                Built by JAS Connect, JAS Tools brings transparent business intelligence into
                everyday decisions.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/funnel"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold hover:bg-[#002374] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                >
                  <span>Explore JAS Funnel</span>
                  <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
                </Link>
                <a
                  href="https://www.jasconnect.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-[8px] bg-[#FFFFFF] text-[#1F3B8F] border border-[#D5D6E0] font-sans text-[15px] font-bold hover:bg-[#F4F3F8] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                >
                  <span>Discover JAS Connect</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Geometric Representation of Connected Decision Pathways */}
            <div className="lg:col-span-5">
              <div className="p-8 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] flex items-center justify-center">
                <svg
                  viewBox="0 0 360 280"
                  className="w-full max-w-[340px]"
                  role="img"
                  aria-label="Geometric diagram of structured business intelligence pathways"
                >
                  <rect
                    x="24"
                    y="24"
                    width="120"
                    height="56"
                    rx="8"
                    fill="#F4F3F8"
                    stroke="#D5D6E0"
                  />
                  <rect x="38" y="40" width="56" height="8" rx="4" fill="#1F3B8F" />
                  <rect x="38" y="56" width="84" height="6" rx="3" fill="#6E707D" />

                  <rect
                    x="24"
                    y="112"
                    width="120"
                    height="56"
                    rx="8"
                    fill="#F4F3F8"
                    stroke="#D5D6E0"
                  />
                  <rect x="38" y="128" width="68" height="8" rx="4" fill="#1F3B8F" />
                  <rect x="38" y="144" width="76" height="6" rx="3" fill="#6E707D" />

                  <path
                    d="M 144 52 C 185 52, 185 140, 216 140"
                    fill="none"
                    stroke="#1F3B8F"
                    strokeWidth="2"
                  />
                  <path d="M 144 140 L 216 140" fill="none" stroke="#1F3B8F" strokeWidth="2" />
                  <circle cx="216" cy="140" r="6" fill="#1F3B8F" />

                  <rect
                    x="216"
                    y="76"
                    width="120"
                    height="128"
                    rx="10"
                    fill="#F2F8F1"
                    stroke="#2C4A2B"
                    strokeWidth="1.5"
                  />
                  <rect x="234" y="98" width="44" height="8" rx="4" fill="#2C4A2B" />
                  <rect x="234" y="120" width="84" height="24" rx="4" fill="#D8ECD6" />
                  <rect x="234" y="156" width="84" height="24" rx="4" fill="#1F3B8F" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why We Built JAS Tools */}
      <section className="py-16 sm:py-20 bg-[#FFFFFF] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-10">
            <div className="lg:col-span-7">
              <span className="block font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#6E707D] mb-2">
                THE PROBLEM
              </span>
              <h2 className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] tracking-[-0.75px] text-[#1F3B8F] text-balance">
                The challenge isn&apos;t always finding more opportunities. It&apos;s knowing where
                to focus.
              </h2>
            </div>
            <div className="lg:col-span-5 flex flex-col gap-4">
              <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
                Businesses make important decisions about customer acquisition, sales, technology,
                procurement and growth every day. Yet turning available information into a clear
                plan of action can be difficult.
              </p>
              <p className="font-sans text-[16px] leading-[24px] text-[#444651] text-pretty">
                JAS Tools exists to make these decisions easier to understand through practical
                utilities, transparent calculations and relevant commercial insights.
              </p>
            </div>
          </div>

          <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#444651] shrink-0">
                <ScatterChart className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                  Scattered information
                </p>
                <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  Disconnected metrics &amp; targets
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[#1F3B8F] text-white shrink-0">
                <BarChart3 className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-[18px] font-bold leading-[24px] text-[#1F3B8F]">
                  Structured understanding
                </p>
                <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  Transparent calculations &amp; gaps
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] shrink-0">
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-[18px] font-bold leading-[24px] text-[#2C4A2B]">
                  Clear next action
                </p>
                <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  Informed execution or requirement
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Approach */}
      <section className="py-16 sm:py-20 bg-[#1F3B8F] text-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="mb-10">
            <span className="block font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#D8ECD6] mb-1">
              OUR APPROACH
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] tracking-[-0.75px] text-white">
              Understand. Plan. Act.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <div className="p-6 rounded-[12px] bg-[#002374] border border-[#D8ECD6]/30 flex flex-col justify-between gap-4">
              <div>
                <span className="font-mono text-[14px] font-medium text-[#D8ECD6]">Stage 01</span>
                <h3 className="font-display text-[24px] font-semibold leading-[30px] text-white mt-1 mb-2">
                  Understand
                </h3>
                <p className="font-sans text-[16px] leading-[24px] text-[#D8ECD6]">
                  Use free business utilities to understand your current performance, challenges and
                  requirements.
                </p>
              </div>
              <div className="p-2.5 rounded-[8px] bg-[#1F3B8F] border border-[#D8ECD6]/20 flex items-center gap-2">
                <SlidersHorizontal
                  className="w-[18px] h-[18px] text-[#D8ECD6]"
                  aria-hidden="true"
                />
                <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-white">
                  Structured business inputs
                </span>
              </div>
            </div>

            <div className="p-6 rounded-[12px] bg-[#D8ECD6] text-[#2C4A2B] flex flex-col justify-between gap-4">
              <div>
                <span className="font-mono text-[14px] font-medium text-[#2C4A2B]">Stage 02</span>
                <h3 className="font-display text-[24px] font-semibold leading-[30px] text-[#2C4A2B] mt-1 mb-2">
                  Plan
                </h3>
                <p className="font-sans text-[16px] leading-[24px] text-[#1A1B21]">
                  Explore transparent calculations, compare scenarios and understand the
                  implications of different decisions.
                </p>
              </div>
              <div className="p-2.5 rounded-[8px] bg-[#FFFFFF] border border-[#D8ECD6] flex items-center gap-2">
                <BarChart3 className="w-[18px] h-[18px] text-[#1F3B8F]" aria-hidden="true" />
                <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#1F3B8F]">
                  Interactive scenario modeling
                </span>
              </div>
            </div>

            <div className="p-6 rounded-[12px] bg-[#002374] border border-[#D8ECD6]/30 flex flex-col justify-between gap-4">
              <div>
                <span className="font-mono text-[14px] font-medium text-[#D8ECD6]">Stage 03</span>
                <h3 className="font-display text-[24px] font-semibold leading-[30px] text-white mt-1 mb-2">
                  Act
                </h3>
                <p className="font-sans text-[16px] leading-[24px] text-[#D8ECD6]">
                  Take the next step independently or voluntarily share a business requirement with
                  JAS for review.
                </p>
              </div>
              <div className="p-2.5 rounded-[8px] bg-[#1F3B8F] border border-[#D8ECD6]/20 flex items-center gap-2">
                <Route className="w-[18px] h-[18px] text-[#D8ECD6]" aria-hidden="true" />
                <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-white">
                  Clear decision pathway
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Are Building */}
      <section className="py-16 sm:py-20 bg-[#FFFFFF] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] tracking-[-0.75px] text-[#1A1B21] mb-2">
              Practical tools for real business challenges.
            </h2>
            <p className="font-sans text-[18px] leading-[28px] text-[#444651]">
              JAS Tools is designed as a growing collection of utilities that help businesses answer
              important commercial and operational questions.
            </p>
          </div>

          {/* Featured JAS Funnel Card */}
          <div className="p-6 sm:p-8 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] mb-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 flex flex-col items-start gap-4">
              <div>
                <h3 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] text-[#2C4A2B]">
                  JAS Funnel
                </h3>
                <p className="font-display text-[18px] font-bold leading-[24px] text-[#444651]">
                  Sales Funnel &amp; Revenue Gap Calculator
                </p>
                <p className="font-sans text-[15px] font-bold text-[#2C4A2B]">
                  Know your gap. Plan your growth.
                </p>
              </div>
              <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
                Calculate the prospects, meetings, opportunities and deals required to achieve your
                revenue goals. Compare scenarios and understand the sales activities behind your
                targets.
              </p>
              <Link
                href="/funnel"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold hover:bg-[#002374] transition-colors duration-150"
              >
                <span>Open JAS Funnel</span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-5 p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D8ECD6]">
              <div className="flex items-center justify-between mb-4">
                <span className="font-sans text-[13px] font-bold text-[#1A1B21]">
                  Illustrative preview
                </span>
                <span className="font-mono text-[13px] font-medium text-[#6E707D]">
                  Example data
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-[8px] bg-[#F4F3F8]">
                  <p className="font-sans text-[13px] text-[#444651]">Revenue target</p>
                  <p className="font-display text-[18px] font-bold text-[#1F3B8F] tabular-nums">
                    $100,000
                  </p>
                </div>
                <div className="p-2.5 rounded-[8px] bg-[#F4F3F8]">
                  <p className="font-sans text-[13px] text-[#444651]">Expected revenue</p>
                  <p className="font-display text-[18px] font-bold text-[#1A1B21] tabular-nums">
                    $40,000
                  </p>
                </div>
                <div className="p-2.5 rounded-[8px] bg-[#F4F3F8]">
                  <p className="font-sans text-[13px] text-[#444651]">Remaining gap</p>
                  <p className="font-display text-[18px] font-bold text-[#2C4A2B] tabular-nums">
                    $60,000
                  </p>
                </div>
                <div className="p-2.5 rounded-[8px] bg-[#F4F3F8]">
                  <p className="font-sans text-[13px] text-[#444651]">Required meetings</p>
                  <p className="font-display text-[18px] font-bold text-[#1F3B8F] tabular-nums">
                    150
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Future Areas of Exploration */}
          <div>
            <p className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#6E707D] mb-4">
              Future areas of exploration
            </p>
            <div className="flex flex-wrap gap-2.5">
              {[
                "Customer acquisition planning",
                "Procurement and RFQs",
                "Software development requirements",
                "Business cost planning",
                "Outsourcing decisions",
              ].map((topic) => (
                <span
                  key={topic}
                  className="px-4 py-2 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] font-sans text-[13px] font-bold text-[#444651]"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Who JAS Tools Is For */}
      <section className="py-16 sm:py-20 bg-[#FAF9FC] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] tracking-[-0.5px] text-[#1A1B21] mb-10">
            Built for people making business decisions.
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex flex-col gap-1.5 pt-4 border-t border-[#D5D6E0]">
              <User className="w-[22px] h-[22px] text-[#1F3B8F]" aria-hidden="true" />
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Founders and business owners
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                Understand growth requirements and evaluate commercial decisions.
              </p>
            </div>
            <div className="flex flex-col gap-1.5 pt-4 border-t border-[#D5D6E0]">
              <TrendingUp className="w-[22px] h-[22px] text-[#1F3B8F]" aria-hidden="true" />
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Sales and growth teams
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                Plan sales activity, pipeline requirements and acquisition strategies.
              </p>
            </div>
            <div className="flex flex-col gap-1.5 pt-4 border-t border-[#D5D6E0]">
              <Package className="w-[22px] h-[22px] text-[#1F3B8F]" aria-hidden="true" />
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Operators and procurement
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                Explore structured approaches to business requirements as the toolkit expands.
              </p>
            </div>
            <div className="flex flex-col gap-1.5 pt-4 border-t border-[#D5D6E0]">
              <Briefcase className="w-[22px] h-[22px] text-[#1F3B8F]" aria-hidden="true" />
              <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21]">
                Consultants and providers
              </h3>
              <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                Use practical tools to understand commercial objectives and support client
                discussions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* The JAS Ecosystem */}
      <section className="py-16 sm:py-20 bg-[#F2F8F1] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="mb-10">
            <span className="block font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#2C4A2B] mb-1">
              ONE CONNECTED ECOSYSTEM
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] tracking-[-0.75px] text-[#1F3B8F]">
              Built to work together.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <article className="p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display text-[20px] font-semibold leading-[28px] text-[#1A1B21]">
                  JAS Connect
                </h3>
                <p className="font-sans text-[13px] font-bold text-[#6E707D] mb-2">
                  Prioritize and pursue.
                </p>
                <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
                  B2B opportunity intelligence, commercial prioritization and managed go-to-market
                  support.
                </p>
              </div>
              <a
                href="https://www.jasconnect.co.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold text-[#1F3B8F] hover:underline"
              >
                <span>Explore JAS Connect</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </article>

            <article className="p-6 rounded-[12px] bg-[#FFFFFF] border-2 border-[#1F3B8F] flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display text-[20px] font-semibold leading-[28px] text-[#1F3B8F]">
                  JAS Tools
                </h3>
                <p className="font-sans text-[13px] font-bold text-[#2C4A2B] mb-2">
                  Understand and plan.
                </p>
                <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
                  Free business utilities that help companies make informed commercial and
                  operational decisions.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold hover:bg-[#002374] transition-colors duration-150"
              >
                <span>Explore free tools</span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </Link>
            </article>

            <article className="p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col justify-between gap-4">
              <div>
                <h3 className="font-display text-[20px] font-semibold leading-[28px] text-[#1A1B21]">
                  JAS Community
                </h3>
                <p className="font-sans text-[13px] font-bold text-[#6E707D] mb-2">
                  Connect and collaborate.
                </p>
                <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
                  An existing community for founders, builders, business owners and industry
                  professionals hosted on the main JAS Connect website.
                </p>
              </div>
              <a
                href="https://www.jasconnect.co.in/community"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold text-[#1F3B8F] hover:underline"
              >
                <span>Join JAS Community</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </article>
          </div>
        </div>
      </section>

      {/* Why Free + Privacy & Transparency */}
      <section className="py-16 sm:py-20 bg-[#FFFFFF] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col gap-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-12 border-b border-[#D5D6E0]">
            <div className="lg:col-span-5">
              <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] text-[#1A1B21]">
                Useful first. Everything else follows.
              </h2>
            </div>
            <div className="lg:col-span-7 flex flex-col gap-4">
              <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
                We want businesses to get genuine value from our tools before deciding whether they
                need additional support. You can use JAS Funnel, explore your results and export
                your analysis without creating an account. If you choose to share a business
                requirement, JAS can review it and explore relevant next steps with you.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-sans text-[14px] leading-[20px] text-[#1A1B21]">
                <li>• Businesses receive access to practical tools.</li>
                <li>• Requirements are submitted voluntarily.</li>
                <li>• Optional research uses broad metric ranges.</li>
                <li>• Relevant requirements may lead to commercial conversations.</li>
              </ul>
            </div>
          </div>

          <div>
            <span className="block font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#6E707D] mb-1">
              OUR COMMITMENT
            </span>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] text-[#1A1B21]">
                  Your data. Your decision.
                </h2>
                <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
                  Using a business tool should not mean automatically sharing confidential business
                  information.
                </p>
              </div>
              <Link
                href="/privacy"
                className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold text-[#1F3B8F] hover:underline shrink-0"
              >
                <span>Read our privacy policy</span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0]">
                <Lock className="w-[22px] h-[22px] text-[#1F3B8F] mb-2" aria-hidden="true" />
                <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21] mb-1">
                  Browser-side calculations
                </h3>
                <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  Exact calculator inputs are processed locally in your browser by default.
                </p>
              </div>
              <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0]">
                <Eye className="w-[22px] h-[22px] text-[#1F3B8F] mb-2" aria-hidden="true" />
                <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21] mb-1">
                  Transparent data collection
                </h3>
                <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  When you choose to submit a requirement or contribute research, you can see the
                  information being shared.
                </p>
              </div>
              <div className="p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0]">
                <ShieldCheck className="w-[22px] h-[22px] text-[#1F3B8F] mb-2" aria-hidden="true" />
                <h3 className="font-display text-[18px] font-bold leading-[24px] text-[#1A1B21] mb-1">
                  Purpose-specific permission
                </h3>
                <p className="font-sans text-[14px] leading-[20px] text-[#444651]">
                  Requirement follow-up, optional diagnostic attachments and other permissions are
                  handled as separate choices.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Methodology */}
      <section className="py-12 bg-[#FAF9FC] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] text-[#1A1B21]">
              Intelligence you can understand.
            </h2>
            <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
              JAS Funnel uses deterministic calculations based on the information and conversion
              assumptions supplied by the user — pairing transparent assumptions with explainable
              calculations and actionable planning estimates.
            </p>
            <p className="font-sans text-[14px] leading-[20px] text-[#6E707D]">
              Actual business outcomes depend on execution, sales-cycle timing, market conditions
              and the accuracy of the assumptions supplied.
            </p>
            <div>
              <Link
                href="/funnel"
                className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold text-[#1F3B8F] hover:underline"
              >
                <span>Explore JAS Funnel</span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D5D6E0] flex flex-col items-center gap-1.5 font-sans text-[13px] font-bold text-[#1A1B21]">
            <span className="px-4 py-1.5 rounded-[8px] bg-[#F4F3F8] w-full text-center">
              Revenue target
            </span>
            <ArrowDown className="w-4 h-4 text-[#6E707D]" aria-hidden="true" />
            <span className="px-4 py-1.5 rounded-[8px] bg-[#F4F3F8] w-full text-center">
              Required deals
            </span>
            <ArrowDown className="w-4 h-4 text-[#6E707D]" aria-hidden="true" />
            <span className="px-4 py-1.5 rounded-[8px] bg-[#F4F3F8] w-full text-center">
              Qualified opportunities
            </span>
            <ArrowDown className="w-4 h-4 text-[#6E707D]" aria-hidden="true" />
            <span className="px-4 py-1.5 rounded-[8px] bg-[#F4F3F8] w-full text-center">
              Required meetings
            </span>
            <ArrowDown className="w-4 h-4 text-[#6E707D]" aria-hidden="true" />
            <span className="px-4 py-1.5 rounded-[8px] bg-[#F2F8F1] text-[#2C4A2B] w-full text-center">
              Required prospects
            </span>
          </div>
        </div>
      </section>

      {/* Commercial Requirement Generation */}
      <section className="py-16 sm:py-20 bg-[#1F3B8F] text-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col items-start gap-4">
            <span className="font-sans text-[12px] font-bold uppercase tracking-[0.8px] text-[#D8ECD6]">
              FROM INSIGHT TO ACTION
            </span>
            <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] text-white">
              Have a business requirement? Tell us about it.
            </h2>
            <p className="font-sans text-[18px] leading-[28px] text-[#D8ECD6] max-w-prose">
              Whether you&apos;re looking for new customers, qualified sales meetings, suppliers,
              technology partners or professional services, share what your business needs. JAS can
              review your submitted requirement and explore appropriate next steps.
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <Link
                href="/requirements"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[15px] font-bold hover:bg-[#FFFFFF] transition-colors duration-150"
              >
                <span>Submit a business requirement</span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </Link>
              <a
                href="https://www.jasconnect.co.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] font-sans text-[15px] font-bold text-white underline underline-offset-4"
              >
                <span>Learn about JAS Connect</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-2.5">
            {[
              "Customer acquisition",
              "Qualified meetings",
              "Procurement",
              "Technology services",
              "Partnerships",
              "Business consulting",
            ].map((item) => (
              <div
                key={item}
                className="p-4 rounded-[8px] bg-[#002374] border border-[#D8ECD6]/30 font-sans text-[13px] font-bold text-white"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* JAS Community Strip */}
      <section className="py-12 bg-[#F2F8F1] border-b border-[#D5D6E0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-[28px] sm:text-[36px] font-semibold leading-[34px] sm:leading-[42px] text-[#2C4A2B] mb-1">
              Better business starts with better connections.
            </h2>
            <p className="font-sans text-[16px] leading-[24px] text-[#444651]">
              Explore the existing JAS Community and connect with founders, builders, business
              owners and industry professionals.
            </p>
          </div>
          <a
            href="https://www.jasconnect.co.in/community"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-6 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] font-sans text-[15px] font-bold text-[#1F3B8F] hover:border-[#1F3B8F] shrink-0 transition-colors duration-150"
          >
            <span>Explore JAS Community</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 sm:py-20 bg-[#FAF9FC] text-center">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col items-center gap-4">
          <h2 className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] text-[#1A1B21]">
            Make your next move count.
          </h2>
          <p className="font-sans text-[18px] leading-[28px] text-[#444651]">
            Start with a free tool. Understand your business. Take action when you&apos;re ready.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/funnel"
              className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold hover:bg-[#002374] transition-colors duration-150"
            >
              Try JAS Funnel
            </Link>
            <Link
              href="/requirements"
              className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#1F3B8F] font-sans text-[15px] font-bold hover:bg-[#F4F3F8] transition-colors duration-150"
            >
              Submit a requirement
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
