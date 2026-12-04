import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "JAS Funnel | JAS Tools",
    template: "%s | JAS Tools",
  },
  description:
    "JAS Funnel (JAS-TOOL-001) — B2B sales funnel diagnostic and revenue gap planner by JAS Connect.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
