import Link from "next/link";
import { ArrowDown, CheckCircle2, Lock } from "lucide-react";
import { buildPageMetadata, ROUTE_SEO_DEFAULTS } from "@/lib/seo/metadata";
import { getAllTools } from "@/lib/tools/registry";
import {
  HeroStagger,
  SpotlightSurface,
  TechnicalBackdrop,
} from "@/components/home/MotionPrimitives";
import { HeroProductPreview } from "@/components/home/HeroProductPreview";
import { ToolDirectorySection } from "@/components/home/ToolDirectorySection";
import { EcosystemSections } from "@/components/home/EcosystemSections";

export const metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/"]);

export default function HomePage() {
  const tools = getAllTools();

  return (
    <>
      {/* Hero Section */}
      <section className="relative bg-[#FAF9FC] border-b border-[#D5D6E0]">
        <SpotlightSurface tone="blue" className="py-12 lg:py-20">
          <TechnicalBackdrop />
          <div className="relative z-10 max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Column (~48% / 6 cols) */}
              <div className="lg:col-span-6 flex flex-col items-start gap-5 lg:gap-6">
                <HeroStagger delayMs={0}>
                  <span className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#6E707D]">
                    FREE BUSINESS UTILITIES BY JAS CONNECT
                  </span>
                </HeroStagger>

                <HeroStagger delayMs={70}>
                  <h1 className="font-[family-name:var(--font-display)] text-[36px] leading-[42px] sm:text-[52px] sm:leading-[58px] lg:text-[68px] lg:leading-[74px] tracking-[-0.75px] lg:tracking-[-1.5px] font-bold text-[#1F3B8F]">
                    <span className="block">Better decisions.</span>
                    <span className="block">Better business.</span>
                  </h1>
                </HeroStagger>

                <HeroStagger delayMs={140}>
                  <p className="font-sans text-[16px] leading-[24px] lg:text-[18px] lg:leading-[28px] text-[#444651] max-w-prose text-pretty">
                    Free, practical business tools to understand your performance, plan your growth
                    and discover your next opportunity.
                  </p>
                </HeroStagger>

                <HeroStagger delayMs={210} className="w-full sm:w-auto">
                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
                    <a
                      href="#toolkit"
                      className="group inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold leading-[20px] transition-all duration-150 ease-out hover:bg-[#002374] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                    >
                      <span>Explore tools</span>
                      <ArrowDown
                        className="w-4 h-4 transition-transform duration-150 group-hover:translate-y-0.5"
                        aria-hidden="true"
                      />
                    </a>

                    <Link
                      href="/requirements"
                      className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-[8px] bg-[#FFFFFF] text-[#1F3B8F] border border-[#D5D6E0] font-sans text-[15px] font-bold leading-[20px] transition-all duration-150 ease-out hover:bg-[#F4F3F8] hover:border-[#1F3B8F] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                    >
                      <span>Submit a requirement</span>
                    </Link>
                  </div>
                </HeroStagger>

                <HeroStagger delayMs={280}>
                  <ul className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-x-6 gap-y-2 pt-1 text-[#444651]">
                    <li className="inline-flex items-center gap-1.5">
                      <CheckCircle2
                        className="w-4 h-4 text-[#1F3B8F] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-sans text-[14px] leading-[20px]">Free to use.</span>
                    </li>
                    <li className="inline-flex items-center gap-1.5">
                      <CheckCircle2
                        className="w-4 h-4 text-[#1F3B8F] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-sans text-[14px] leading-[20px]">
                        Create a free JAS Tools account.
                      </span>
                    </li>
                    <li className="inline-flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-[#1F3B8F] shrink-0" aria-hidden="true" />
                      <span className="font-sans text-[14px] leading-[20px]">
                        Private calculations by default.
                      </span>
                    </li>
                  </ul>
                </HeroStagger>
              </div>

              {/* Right Column (~52% / 6 cols): Hero Product Preview */}
              <div className="lg:col-span-6">
                <HeroStagger delayMs={160}>
                  <HeroProductPreview />
                </HeroStagger>
              </div>
            </div>
          </div>
        </SpotlightSurface>
      </section>

      {/* Tool Directory Section */}
      <ToolDirectorySection tools={tools} />

      {/* How It Works, Requirement Intake Banner, Ecosystem, Trust & Privacy, Final CTA */}
      <EcosystemSections />
    </>
  );
}
