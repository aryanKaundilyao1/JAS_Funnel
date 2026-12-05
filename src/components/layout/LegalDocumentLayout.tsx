"use client";

import Link from "next/link";
import { ChevronDown, FileEdit, Printer } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

export interface LegalTocItem {
  id: string;
  label: string;
}

export interface LegalDocumentLayoutProps {
  title: string;
  subtitle: string;
  breadcrumbLabel: string;
  effectiveDate?: string;
  lastUpdated?: string;
  version?: string;
  printLabel?: string;
  alternateLink?: {
    label: string;
    href: string;
  };
  glanceSection?: ReactNode;
  tocItems: readonly LegalTocItem[];
  children: ReactNode;
}

export function LegalDocumentLayout({
  title,
  subtitle,
  breadcrumbLabel,
  effectiveDate = "Pending approval",
  lastUpdated = "Pending approval",
  version = "Pending approval",
  printLabel = "Print document",
  alternateLink,
  glanceSection,
  tocItems,
  children,
}: LegalDocumentLayoutProps) {
  const [activeId, setActiveId] = useState<string>(tocItems[0]?.id ?? "");
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  useEffect(() => {
    if (tocItems.length === 0) return;

    const elements = tocItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      {
        rootMargin: "-96px 0px -65% 0px",
        threshold: 0,
      },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [tocItems]);

  return (
    <div>
      {/* Compact Legal Page Header */}
      <section className="py-10 sm:py-12 bg-[#FFFFFF] border-b border-[#D5D6E0]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#444651]"
            >
              <Link
                href="/"
                className="hover:text-[#1F3B8F] focus-visible:outline-none focus-visible:underline"
              >
                JAS Tools
              </Link>
              <span aria-hidden="true">/</span>
              <span>Legal</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#1F3B8F]" aria-current="page">
                {breadcrumbLabel}
              </span>
            </nav>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#FEF3C7] text-[#9A5B00] border border-[#9A5B00]/20 font-sans text-[12px] font-bold leading-[16px] tracking-[0.4px]">
              <FileEdit className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pending Legal Review</span>
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-[760px]">
              <h1 className="font-display text-[32px] sm:text-[40px] font-bold leading-[38px] sm:leading-[46px] tracking-[-0.75px] text-[#1F3B8F] text-balance">
                {title}
              </h1>
              <p className="font-sans text-[18px] leading-[28px] text-[#444651] text-pretty">
                {subtitle}
              </p>
            </div>

            <div
              data-print-hidden="true"
              className="flex flex-wrap items-center gap-2.5"
            >
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] text-[#1A1B21] font-sans text-[14px] font-bold hover:border-[#1F3B8F] hover:text-[#1F3B8F] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F]"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{printLabel}</span>
              </button>
              {alternateLink && (
                <Link
                  href={alternateLink.href}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[8px] bg-[#F4F3F8] border border-[#D5D6E0] text-[#1A1B21] font-sans text-[14px] font-bold hover:border-[#1F3B8F] hover:text-[#1F3B8F] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F]"
                >
                  <span>{alternateLink.label}</span>
                </Link>
              )}
            </div>
          </div>

          <dl className="pt-3 border-t border-[#D5D6E0] flex flex-wrap items-center gap-x-8 gap-y-2 font-sans text-[14px] leading-[20px] text-[#444651]">
            <div className="flex items-center gap-1.5">
              <dt className="font-bold text-[#1A1B21]">Effective date:</dt>
              <dd className="font-mono text-[14px] font-medium">{effectiveDate}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="font-bold text-[#1A1B21]">Last updated:</dt>
              <dd className="font-mono text-[14px] font-medium">{lastUpdated}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="font-bold text-[#1A1B21]">Document version:</dt>
              <dd className="font-mono text-[14px] font-medium">{version}</dd>
            </div>
          </dl>
        </div>
      </section>

      {glanceSection}

      {/* Main Two-Column Legal Documentation Layout */}
      <section className="py-10 sm:py-12 bg-[#FFFFFF]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
          {/* Mobile Collapsible TOC */}
          <div
            data-print-hidden="true"
            className="lg:hidden rounded-[12px] border border-[#D5D6E0] bg-[#FAF9FC]"
          >
            <button
              type="button"
              aria-expanded={mobileTocOpen}
              onClick={() => setMobileTocOpen((prev) => !prev)}
              className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between font-sans text-[14px] font-bold text-[#1A1B21]"
            >
              <span>On this page ({tocItems.length} sections)</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${
                  mobileTocOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
            {mobileTocOpen && (
              <nav
                aria-label="Mobile table of contents"
                className="px-3 pb-3 pt-1 border-t border-[#D5D6E0] flex flex-col gap-1"
              >
                {tocItems.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={() => setMobileTocOpen(false)}
                    className={`px-2.5 py-2 rounded-[4px] font-sans text-[14px] leading-[20px] transition-colors duration-150 ${
                      activeId === item.id
                        ? "text-[#1F3B8F] bg-[#F4F3F8] font-bold"
                        : "text-[#444651] hover:text-[#1F3B8F] hover:bg-[#F4F3F8]"
                    }`}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            )}
          </div>

          {/* Sticky Desktop TOC */}
          <aside
            data-print-hidden="true"
            aria-label="Table of contents"
            className="hidden lg:block sticky top-24"
          >
            <p className="font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px] uppercase text-[#444651] mb-2 px-2">
              On this page
            </p>
            <nav className="flex flex-col gap-1">
              {tocItems.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={activeId === item.id ? "location" : undefined}
                  className={`px-2.5 py-1.5 rounded-[4px] font-sans text-[14px] leading-[20px] transition-colors duration-150 ${
                    activeId === item.id
                      ? "text-[#1F3B8F] bg-[#F4F3F8] font-bold"
                      : "text-[#444651] hover:text-[#1F3B8F] hover:bg-[#F4F3F8]"
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </aside>

          {/* Right Column: Full Document Content */}
          <article className="max-w-[780px] flex flex-col gap-8">
            {children}
          </article>
        </div>
      </section>
    </div>
  );
}
