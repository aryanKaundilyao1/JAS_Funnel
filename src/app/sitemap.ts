import type { MetadataRoute } from "next";
import { PUBLIC_INDEXABLE_ROUTES, getAppBaseUrl, isIndexingEnabled } from "@/lib/seo/metadata";

/**
 * Generates `sitemap.xml` when indexing is enabled.
 * Excludes `/thank-you` and `/api/*`.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!isIndexingEnabled()) {
    return [];
  }

  const baseUrl = getAppBaseUrl();
  const lastModified = new Date();

  return PUBLIC_INDEXABLE_ROUTES.map((route) => ({
    url: route === "/" ? `${baseUrl}/` : `${baseUrl}${route}`,
    lastModified,
    changeFrequency: route === "/" || route === "/funnel" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : route === "/funnel" ? 0.9 : 0.7,
  }));
}
