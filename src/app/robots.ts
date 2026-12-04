import type { MetadataRoute } from "next";
import { getAppBaseUrl, isIndexingEnabled } from "@/lib/seo/metadata";

/**
 * Generates `robots.txt`.
 * Disallows all indexing unless `NODE_ENV === "production"` AND
 * `NEXT_PUBLIC_ALLOW_INDEXING === "true"`.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isIndexingEnabled()) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/thank-you"],
      },
    ],
    sitemap: `${getAppBaseUrl()}/sitemap.xml`,
  };
}
