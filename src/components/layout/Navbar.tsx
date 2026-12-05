"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Menu, X } from "lucide-react";
import { useEffect, useId, useState } from "react";

interface NavItem {
  label: string;
  href: string;
  external?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: "Tools", href: "/" },
  { label: "Sales Funnel Calculator", href: "/funnel" },
  { label: "Submit a Requirement", href: "/requirements" },
  {
    label: "Community",
    href: "https://www.jasconnect.co.in/community",
    external: true,
  },
  { label: "About", href: "/about" },
];

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname() ?? "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerId = useId();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  return (
    <header
      data-print-hidden="true"
      className="sticky top-0 z-40 w-full bg-[#FFFFFF] border-b border-[#D5D6E0]"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 min-h-[76px] flex items-center justify-between gap-6">
        {/* Temporary text-based wordmark pending official JAS Connect logo asset */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 min-h-[44px] rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
          aria-label="JAS Tools Home"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] bg-[#1F3B8F] text-white font-display text-[16px] font-bold tracking-tight">
            JAS
          </span>
          <span className="font-display text-[20px] font-semibold leading-[28px] tracking-[-0.1px] text-[#1A1B21]">
            JAS
          </span>
          <span className="inline-flex items-center px-2 py-1 rounded-[4px] bg-[#D8ECD6] text-[#2C4A2B] font-sans text-[12px] font-bold leading-[16px] tracking-[0.8px]">
            Tools
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-8"
        >
          {NAV_ITEMS.map((item) => {
            if (item.external) {
              return (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center min-h-[44px] font-sans text-[15px] font-bold leading-[20px] text-[#444651] hover:text-[#1F3B8F] transition-colors duration-150 ease-out rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                >
                  {item.label}
                </a>
              );
            }

            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex items-center min-h-[44px] font-sans text-[15px] font-bold leading-[20px] text-[#1F3B8F] border-b-2 border-[#1F3B8F] transition-colors duration-150 ease-out rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                    : "inline-flex items-center min-h-[44px] font-sans text-[15px] font-bold leading-[20px] text-[#444651] hover:text-[#1F3B8F] transition-colors duration-150 ease-out rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-4">
          <a
            href="https://www.jasconnect.co.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[8px] bg-[#FFFFFF] text-[#1F3B8F] border border-[#D5D6E0] font-sans text-[15px] font-bold leading-[20px] transition-colors duration-150 ease-out hover:bg-[#F4F3F8] hover:border-[#1F3B8F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
          >
            <span>Visit JAS Connect</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls={drawerId}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-[8px] bg-[#FFFFFF] border border-[#D5D6E0] text-[#1A1B21] hover:bg-[#F4F3F8] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id={drawerId}
          className="lg:hidden border-t border-[#D5D6E0] bg-[#FFFFFF] px-5 sm:px-8 py-6"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              if (item.external) {
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between min-h-[44px] px-3 rounded-[8px] font-sans text-[15px] font-bold text-[#444651] hover:bg-[#F4F3F8] hover:text-[#1F3B8F]"
                  >
                    <span>{item.label}</span>
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                );
              }

              const active = isActiveRoute(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={
                    active
                      ? "flex items-center min-h-[44px] px-3 rounded-[8px] bg-[#F4F3F8] font-sans text-[15px] font-bold text-[#1F3B8F]"
                      : "flex items-center min-h-[44px] px-3 rounded-[8px] font-sans text-[15px] font-bold text-[#444651] hover:bg-[#F4F3F8] hover:text-[#1F3B8F]"
                  }
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="pt-3 mt-2 border-t border-[#D5D6E0] sm:hidden">
              <a
                href="https://www.jasconnect.co.in"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[8px] bg-[#FFFFFF] text-[#1F3B8F] border border-[#D5D6E0] font-sans text-[15px] font-bold hover:bg-[#F4F3F8]"
              >
                <span>Visit JAS Connect</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
