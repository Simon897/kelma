import type { MetadataRoute } from "next";
import { INDEXED, href } from "./routes";
import { SITE_URL } from "./site";
import { wordPageUrl } from "./metadata";
import { isCanonical, pageSlugs } from "./word-page";
import { azPages, azUrl } from "./word-index";

/** A sitemap may list at most 50,000 addresses (sitemaps.org); past that it must be split. */
export const SITEMAP_MAX = 50_000;

/** Next writes the address as given, so the XML's special characters are escaped here (ta' -> ta&apos;). */
const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/'/g, "&apos;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * The sitemap: empty before launch; after it, every indexed page in both languages (each listing its
 * other-language version, hreflang), then every word and spelling page this build makes (one address
 * serves both languages, so no alternates; a spelling page that points elsewhere is left out), and the
 * A–Z index's pages (all of them, whatever the build).
 */
export function sitemapEntries(launched: boolean, slugs: string[] = pageSlugs()): MetadataRoute.Sitemap {
  if (!launched) return [];
  const url = (path: string) => SITE_URL + (path === "/" ? "/" : path);
  const pages = INDEXED.flatMap((page) =>
    (["mt", "en"] as const).map((lang) => ({
      url: url(href(page, lang)),
      changeFrequency: page === "home" || ["kelma", "sellum", "gherq", "fil"].includes(page) ? ("daily" as const) : ("monthly" as const),
      priority: page === "home" ? 1 : ["how", "sellumHow", "gherqHow", "about"].includes(page) ? 0.5 : 0.8,
      alternates: { languages: { mt: url(href(page, "mt")), en: url(href(page, "en")), "x-default": url(href(page, "mt")) } },
    })),
  );
  const words = slugs.filter(isCanonical).map((slug) => ({ url: xml(wordPageUrl(slug)) }));
  const index = [azUrl(), ...azPages().map(([letter, page]) => azUrl(letter, page))].map((u) => ({ url: xml(u) }));
  const all = [...pages, ...index, ...words];
  if (all.length > SITEMAP_MAX) throw new Error(`The sitemap has ${all.length} addresses, over the ${SITEMAP_MAX} a sitemap may hold: split it (generateSitemaps).`);
  return all;
}
