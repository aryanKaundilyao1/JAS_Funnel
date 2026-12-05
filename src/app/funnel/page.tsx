import type { Metadata } from "next";
import { CalculatorWorkspace } from "@/components/calculator";
import { ROUTE_SEO_DEFAULTS, buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata(ROUTE_SEO_DEFAULTS["/funnel"]);

export default function FunnelCalculatorPage() {
  return <CalculatorWorkspace />;
}
