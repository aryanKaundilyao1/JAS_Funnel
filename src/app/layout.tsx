import type { Metadata } from "next";
import { Archivo, Lato, Source_Code_Pro } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/layout/Footer";
import { Navbar, type NavbarSessionSummary } from "@/components/layout/Navbar";
import { getVerifiedSession } from "@/lib/auth/session";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-archivo",
  display: "swap",
});

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-source-code-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "JAS Funnel | JAS Tools",
    template: "%s | JAS Tools",
  },
  description:
    "JAS Funnel (JAS-TOOL-001) — B2B sales funnel diagnostic and revenue gap planner by JAS Connect.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const session = await getVerifiedSession();
  const sessionSummary: NavbarSessionSummary | null = session
    ? {
        userId: session.user.id,
        email: session.user.email,
        fullName: session.profile?.fullName ?? null,
        companyName: session.profile?.companyName ?? null,
        profileCompleted: session.user.profileCompleted,
        accountStatus: session.user.accountStatus,
      }
    : null;

  return (
    <html lang="en" className={`${archivo.variable} ${lato.variable} ${sourceCodePro.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#FAF9FC] text-[#1A1B21] font-sans antialiased selection:bg-[#D8ECD6] selection:text-[#2C4A2B]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[8px] focus:bg-[#1F3B8F] focus:text-white focus:font-sans focus:text-[14px] focus:font-bold"
        >
          Skip to main content
        </a>
        <Navbar session={sessionSummary} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
