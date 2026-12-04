import type { Metadata } from "next";

export const DEFAULT_APP_URL = "https://tools.jasconnect.co.in";

export interface PageSeoParams {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}

export type AppSeoRoute =
  "/" | "/funnel" | "/requirements" | "/network" | "/about" | "/privacy" | "/terms" | "/thank-you";

/**
 * Resolves the canonical base URL from `NEXT_PUBLIC_APP_URL`,
 * defaulting to `https://tools.jasconnect.co.in`.
 */
export function getAppBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw) {
    return DEFAULT_APP_URL;
  }
  try {
    const parsed = new URL(raw);
    return parsed.origin;
  } catch {
    return DEFAULT_APP_URL;
  }
}

/**
 * Returns true only when running in production AND `NEXT_PUBLIC_ALLOW_INDEXING === "true"`.
 * Ensures dev, staging, preview, and pre-release environments are never indexed.
 */
export function isIndexingEnabled(): boolean {
  return process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
}

function normalizePath(path: string): string {
  if (!path || path === "/") {
    return "/";
  }
  return path.startsWith("/") ? path : `/${path}`;
}

/**
 * Builds Next.js `Metadata` with canonical URL, OpenGraph defaults,
 * and optional `noindex, nofollow` directive.
 */
export function buildPageMetadata(params: PageSeoParams): Metadata {
  const baseUrl = getAppBaseUrl();
  const normalizedPath = normalizePath(params.path);
  const canonicalUrl = normalizedPath === "/" ? `${baseUrl}/` : `${baseUrl}${normalizedPath}`;

  const metadata: Metadata = {
    title: params.title,
    description: params.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: params.title,
      description: params.description,
      url: canonicalUrl,
      siteName: "JAS Tools",
      type: "website",
      locale: "en_IN",
    },
  };

  if (params.noIndex) {
    metadata.robots = {
      index: false,
      follow: false,
    };
  }

  return metadata;
}

/**
 * Route-level SEO metadata defaults for all JAS Funnel public and transactional routes.
 */
export const ROUTE_SEO_DEFAULTS: Record<AppSeoRoute, PageSeoParams> = {
  "/": {
    title: "JAS Tools — Free B2B Growth & Funnel Diagnostics",
    description:
      "Practical B2B calculators and diagnostic tools by JAS Connect, starting with JAS Funnel for pipeline and revenue gap planning.",
    path: "/",
  },
  "/funnel": {
    title: "JAS Funnel — B2B Sales Funnel & Revenue Gap Calculator",
    description:
      "Model your B2B sales funnel, identify conversion bottlenecks, and calculate required leads and pipeline targets in the browser.",
    path: "/funnel",
  },
  "/requirements": {
    title: "Share Your Project Requirement | JAS Tools",
    description:
      "Submit a structured B2B project or growth requirement to connect with relevant service partners via JAS Connect.",
    path: "/requirements",
  },
  "/network": {
    title: "Join the JAS Connect Network | JAS Tools",
    description:
      "Express interest in joining the JAS Connect ecosystem of B2B specialists, agencies, and growth partners.",
    path: "/network",
  },
  "/about": {
    title: "About JAS Tools | JAS Connect",
    description:
      "Learn how JAS Tools and JAS Funnel help B2B teams diagnose pipeline gaps with privacy-first browser-side modeling.",
    path: "/about",
  },
  "/privacy": {
    title: "Privacy Notice | JAS Tools",
    description:
      "How JAS Funnel handles browser-side calculator inputs, optional research contributions, and requirement submissions.",
    path: "/privacy",
  },
  "/terms": {
    title: "Terms of Use | JAS Tools",
    description:
      "Terms governing the use of JAS Tools, browser-based diagnostic calculators, and requirement intake workflows.",
    path: "/terms",
  },
  "/thank-you": {
    title: "Submission Confirmed | JAS Tools",
    description: "Confirmation for your submitted requirement or network interest.",
    path: "/thank-you",
    noIndex: true,
  },
};

/**
 * Public routes eligible for inclusion in `sitemap.xml` when indexing is enabled.
 * Excludes `/thank-you` and `/api/*`.
 */
export const PUBLIC_INDEXABLE_ROUTES: readonly Exclude<AppSeoRoute, "/thank-you">[] = [
  "/",
  "/funnel",
  "/requirements",
  "/network",
  "/about",
  "/privacy",
  "/terms",
];
