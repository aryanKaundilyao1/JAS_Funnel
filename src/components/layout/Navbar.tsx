"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ExternalLink, LogOut, Menu, Settings, User, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { clearUserCalculatorStorage } from "@/hooks/use-calculator";

export interface NavbarSessionSummary {
  userId: string;
  email: string;
  fullName: string | null;
  companyName: string | null;
  profileCompleted: boolean;
  accountStatus: string;
}

export interface NavbarProps {
  session?: NavbarSessionSummary | null;
}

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

export function Navbar({ session = null }: NavbarProps) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const drawerId = useId();
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMobileOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen && !accountMenuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setAccountMenuOpen(false);
      }
    }
    function handleClickOutside(event: MouseEvent) {
      if (
        accountMenuOpen &&
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, [accountMenuOpen, mobileOpen]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      if (session?.userId) {
        clearUserCalculatorStorage(session.userId);
      } else {
        clearUserCalculatorStorage();
      }
      setAccountMenuOpen(false);
      setMobileOpen(false);
      setIsLoggingOut(false);
      router.push("/");
      router.refresh();
    }
  }

  const displayName = session?.fullName?.trim() || session?.email || "Account";
  const accountHref = session?.profileCompleted ? "/account" : "/onboarding";
  const accountLinkLabel = session?.profileCompleted ? "Profile settings" : "Complete profile";

  return (
    <header
      data-print-hidden="true"
      className="sticky top-0 z-40 w-full bg-[#FFFFFF] border-b border-[#D5D6E0]"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 min-h-[76px] flex items-center justify-between gap-4">
        {/* Temporary text-based wordmark pending official JAS Connect logo asset */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 min-h-[44px] shrink-0 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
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

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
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

        <div className="flex items-center gap-2.5 shrink-0">
          {session ? (
            <div ref={accountMenuRef} className="relative hidden sm:block">
              <button
                type="button"
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-[8px] bg-[#F2F8F1] border border-[#D8ECD6] text-[#2C4A2B] hover:bg-[#D8ECD6] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
              >
                <User className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="flex flex-col items-start text-left leading-tight max-w-[160px]">
                  <span className="font-sans text-[13px] font-bold truncate w-full">
                    {displayName}
                  </span>
                  {session.companyName ? (
                    <span className="font-sans text-[11px] text-[#444651] truncate w-full">
                      {session.companyName}
                    </span>
                  ) : null}
                </span>
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              {accountMenuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-[10px] bg-[#FFFFFF] border border-[#D5D6E0] shadow-[0_12px_28px_rgba(26,27,33,0.12)] py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-[#D5D6E0]">
                    <p className="font-sans text-[13px] font-bold text-[#1A1B21] truncate">
                      {displayName}
                    </p>
                    <p className="font-sans text-[12px] text-[#6E707D] truncate">{session.email}</p>
                  </div>

                  <Link
                    role="menuitem"
                    href={accountHref}
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2.5 font-sans text-[14px] font-bold text-[#1A1B21] hover:bg-[#F4F3F8] hover:text-[#1F3B8F]"
                  >
                    <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{accountLinkLabel}</span>
                  </Link>

                  <button
                    role="menuitem"
                    type="button"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2.5 font-sans text-[14px] font-bold text-[#991B1B] hover:bg-[#FEF2F2] text-left disabled:opacity-60"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded-[8px] bg-[#FFFFFF] text-[#1F3B8F] border border-[#D5D6E0] font-sans text-[14px] font-bold leading-[20px] transition-colors duration-150 ease-out hover:bg-[#F4F3F8] hover:border-[#1F3B8F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
              >
                Sign in
              </Link>
              <Link
                href="/auth/sign-up"
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[14px] font-bold leading-[20px] transition-colors duration-150 ease-out hover:bg-[#002374] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
              >
                Create Free Account
              </Link>
            </div>
          )}

          <a
            href="https://www.jasconnect.co.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-[8px] bg-[#FFFFFF] text-[#444651] border border-[#D5D6E0] font-sans text-[14px] font-bold leading-[20px] transition-colors duration-150 ease-out hover:bg-[#F4F3F8] hover:text-[#1F3B8F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2"
          >
            <span>JAS Connect</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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

            <div className="pt-3 mt-2 border-t border-[#D5D6E0] flex flex-col gap-2">
              {session ? (
                <>
                  <div className="px-3 py-1">
                    <p className="font-sans text-[14px] font-bold text-[#1A1B21]">{displayName}</p>
                    {session.companyName ? (
                      <p className="font-sans text-[12px] text-[#6E707D]">{session.companyName}</p>
                    ) : null}
                  </div>
                  <Link
                    href={accountHref}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex w-full items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[8px] bg-[#F2F8F1] text-[#2C4A2B] border border-[#D8ECD6] font-sans text-[15px] font-bold"
                  >
                    <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{accountLinkLabel}</span>
                  </Link>
                  <button
                    type="button"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                    className="inline-flex w-full items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[8px] bg-[#FFFFFF] text-[#991B1B] border border-[#FECACA] font-sans text-[15px] font-bold hover:bg-[#FEF2F2]"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth/sign-up"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex w-full items-center justify-center min-h-[44px] px-4 py-2 rounded-[8px] bg-[#1F3B8F] text-white font-sans text-[15px] font-bold hover:bg-[#002374]"
                  >
                    Create Free Account
                  </Link>
                  <Link
                    href="/auth/sign-in"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex w-full items-center justify-center min-h-[44px] px-4 py-2 rounded-[8px] bg-[#FFFFFF] text-[#1F3B8F] border border-[#D5D6E0] font-sans text-[15px] font-bold hover:bg-[#F4F3F8]"
                  >
                    Sign in
                  </Link>
                </>
              )}

              <a
                href="https://www.jasconnect.co.in"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[8px] bg-[#FFFFFF] text-[#444651] border border-[#D5D6E0] font-sans text-[15px] font-bold hover:bg-[#F4F3F8]"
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
