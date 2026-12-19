import type { MetadataRoute } from "next";
import { INDEXED, href } from "../lib/routes";
import { LAUNCHED, SITE_URL } from "../lib/site";

export const dynamic = "force-static";

/** Every indexed page in both languages, each listing its other-language version (hreflang). Empty before launch. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!LAUNCHED) return [];
  const url = (path: string) => SITE_URL + (path === "/" ? "/" : path);
  return INDEXED.flatMap((page) =>
    (["mt", "en"] as const).map((lang) => ({
      url: url(href(page, lang)),
      changeFrequency: page === "home" || ["kelma", "sellum", "gherq", "fil"].includes(page) ? ("daily" as const) : ("monthly" as const),
      priority: page === "home" ? 1 : ["how", "sellumHow", "gherqHow", "about"].includes(page) ? 0.5 : 0.8,
      alternates: { languages: { mt: url(href(page, "mt")), en: url(href(page, "en")), "x-default": url(href(page, "mt")) } },
    })),
  );
}
