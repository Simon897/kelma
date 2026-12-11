import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/**
 * Everything may be crawled; the sitemap lists what should be indexed. Note: on simon897.github.io/kelma
 * this file is served at /kelma/robots.txt, where crawlers don't look (they read the domain's root), so
 * there the sitemap has to be submitted in Google Search Console. On a custom domain it works as is.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
