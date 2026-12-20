import type { MetadataRoute } from "next";
import { sitemapEntries } from "../lib/sitemap";
import { LAUNCHED } from "../lib/site";

export const dynamic = "force-static";

/** Every indexed page, and every word page, after launch (lib/sitemap.ts). Empty before launch. */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(LAUNCHED);
}
