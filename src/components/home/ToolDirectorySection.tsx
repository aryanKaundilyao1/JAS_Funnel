import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  FileSpreadsheet,
  FileText,
  Filter,
  LineChart,
  SlidersHorizontal,
} from "lucide-react";
import type { ToolDefinition } from "@/types/tools";
import { RevealSection } from "./MotionPrimitives";

export interface ToolDirectorySectionProps {
  tools: readonly ToolDefinition[];
}

const UPCOMING_TOOLS = [
  {
    id: "upcoming-lead-gen",
    name: "Lead Generation Cost Planner",
    description: "Understand and plan your customer acquisition costs.",
    icon: Calculator,
  },
  {
    id: "upcoming-rfq",
    name: "RFQ Generator",
    description: "Create structured purchasing requirements and supplier requests.",
    icon: FileSpreadsheet,
  },
  {
    id: "upcoming-rfp",
    name: "Software Development RFP Generator",
    description: "Define project requirements and prepare clear vendor briefs.",
    icon: FileText,
  },
] as const;

export function ToolDirectorySection({ tools }: ToolDirectorySectionProps) {
  const featuredTool = tools.find((tool) => tool.id === "JAS-TOOL-001") ?? tools[0];

  return (
    <section id="toolkit" className="py-12 lg:py-20 bg-[#FFFFFF] border-b border-[#D5D6E0]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <RevealSection>
          <div className="max-w-2xl mb-8 lg:mb-10">
            <span className="block font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#6E707D] mb-2">
              THE TOOLKIT
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-[28px] leading-[34px] lg:text-[40px] lg:leading-[46px] tracking-[-0.5px] lg:tracking-[-0.75px] font-bold text-[#1A1B21] mb-2">
              Built for your next move.
            </h2>
            <p className="font-sans text-[16px] leading-[24px] lg:text-[18px] lg:leading-[28px] text-[#444651] text-pretty">
              Practical, free-to-use utilities designed around real business challenges.
            </p>
          </div>
        </RevealSection>

        {/* Featured Tool Card: JAS Funnel */}
        {featuredTool ? (
          <RevealSection delayMs={60}>
            <article className="mb-8 p-6 lg:p-8 rounded-[12px] bg-[#F2F8F1] border border-[#D8ECD6] transition-all duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-0.5 hover:border-[#2C4A2B] hover:shadow-[0_14px_30px_rgba(44,74,43,0.08)]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 flex flex-col items-start gap-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-[8px] bg-[#D8ECD6] text-[#2C4A2B]">
                      <Filter className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="font-sans text-[13px] font-bold leading-[18px] tracking-[0.2px] text-[#2C4A2B]">
                      Sales &amp; Growth
                    </span>
                    <span
                      role="status"
                      className="inline-flex items-center px-2.5 py-1 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[12px] font-bold leading-[16px] tracking-[0.4px]"
                    >
                      Free to use
                    </span>
                  </div>

                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-[24px] leading-[30px] lg:text-[36px] lg:leading-[42px] tracking-[-0.25px] lg:tracking-[-0.5px] font-semibold text-[#1E3A1D] mb-1">
                      {featuredTool.name}
                    </h3>
                    <p className="font-[family-name:var(--font-display)] text-[17px] leading-[24px] font-bold text-[#444651] mb-1">
                      Sales Funnel &amp; Revenue Gap Calculator
                    </p>
                    <p className="font-sans text-[15px] font-bold leading-[20px] text-[#2C4A2B]">
                      {featuredTool.tagline}
                    </p>
                  </div>

                  <p className="font-sans text-[16px] leading-[24px] text-[#444651] max-w-prose text-pretty">
                    {featuredTool.description}
                  </p>

                  <ul className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[#1E3A1D]">
                    <li className="inline-flex items-center gap-1.5 font-sans text-[13px] font-bold leading-[18px]">
                      <LineChart className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Revenue gap analysis</span>
                    </li>
                    <li className="inline-flex items-center gap-1.5 font-sans text-[13px] font-bold leading-[18px]">
                      <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Interactive sales visualizations</span>
                    </li>
                    <li className="inline-flex items-center gap-1.5 font-sans text-[13px] font-bold leading-[18px]">
                      <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Scenario planning</span>
                    </li>
                  </ul>

                  <Link
                    href={featuredTool.canonicalRoute}
                    className="group mt-1 w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold leading-[20px] transition-all duration-150 ease-out hover:bg-[#002374] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                  >
                    <span>Launch calculator</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>

                {/* Miniature Product Visualization */}
                <div className="lg:col-span-5">
                  <div className="p-5 sm:p-6 rounded-[12px] bg-[#FFFFFF] border border-[#D8ECD6]">
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-sans text-[13px] font-bold leading-[18px] text-[#1A1B21]">
                        Pipeline breakdown
                      </span>
                      <span className="font-mono text-[13px] font-medium text-[#6E707D]">
                        Illustrative example
                      </span>
                    </div>
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-center justify-between p-2.5 rounded-[8px] bg-[#F4F3F8]">
                        <span className="font-sans text-[14px] leading-[20px] text-[#444651]">
                          Target attainment
                        </span>
                        <span className="font-mono text-[14px] font-medium text-[#1F3B8F] tabular-nums">
                          40% ($40k / $100k)
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-[8px] bg-[#F4F3F8]">
                        <span className="font-sans text-[14px] leading-[20px] text-[#444651]">
                          Required meetings
                        </span>
                        <span className="font-mono text-[14px] font-medium text-[#1F3B8F] tabular-nums">
                          150 booked
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-[8px] bg-[#F4F3F8]">
                        <span className="font-sans text-[14px] leading-[20px] text-[#444651]">
                          Required deals
                        </span>
                        <span className="font-mono text-[14px] font-medium text-[#1E3A1D] tabular-nums">
                          6 closed
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </RevealSection>
        ) : null}

        {/* Upcoming Tool Cards (non-clickable disabled state) */}
        <RevealSection delayMs={120}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {UPCOMING_TOOLS.map((upcoming) => {
              const Icon = upcoming.icon;
              return (
                <article
                  key={upcoming.id}
                  className="h-full flex flex-col justify-between p-6 rounded-[12px] bg-[#F4F3F8] border border-[#D5D6E0] opacity-85 select-none cursor-not-allowed"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-[#EEEDF4] text-[#444651]">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span
                        role="status"
                        className="inline-flex items-center px-2.5 py-1 rounded-[4px] bg-[#FFFFFF] text-[#444651] border border-[#D5D6E0] font-sans text-[12px] font-bold leading-[16px] tracking-[0.4px]"
                      >
                        Coming Soon
                      </span>
                    </div>
                    <h3 className="font-[family-name:var(--font-display)] text-[18px] leading-[24px] font-bold text-[#1A1B21] mb-1.5">
                      {upcoming.name}
                    </h3>
                    <p className="font-sans text-[15px] leading-[22px] text-[#444651] text-pretty">
                      {upcoming.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
