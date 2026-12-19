import type { MetadataRoute } from "next";
import { LAUNCHED, SITE_URL } from "../lib/site";

export const dynamic = "force-static";

/**
 * Everything may be crawled; the sitemap lists what should be indexed. Before launch (lib/site.ts,
 * LAUNCHED) no sitemap is named: every page says noindex, which crawlers only see if they may crawl.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(LAUNCHED ? { sitemap: `${SITE_URL}/sitemap.xml` } : {}),
  };
}
