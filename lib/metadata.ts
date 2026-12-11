import type { Metadata, Viewport } from "next";
import { t, type Lang } from "./i18n";
import { alternates, type PageKey } from "./routes";
import { SITE_NAME, SITE_URL, asset } from "./site";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#edd2a4",
};

/** The pages that have a search-result description of their own (every page in the sitemap). */
type Described = keyof ReturnType<typeof t>["seoDescriptions"];

/**
 * A page's metadata: its title, its own description, a self canonical with hreflang links to the
 * other language, and Open Graph. The home page gets a descriptive title; the rest are "Page · Kelmtejn"
 * (the Kelma game is "Kelma · Kelmtejn"). Pages that pass `noindex` (old addresses that forward, unlinked prototypes) stay out
 * of search and of the sitemap.
 */
export function pageMetadata(page: PageKey, lang: Lang, title?: string, opts: { noindex?: boolean } = {}): Metadata {
  const d = t(lang);
  const full = page === "home" ? d.homeTitle : `${title ?? "Kelma"} · ${SITE_NAME}`;
  const description = d.seoDescriptions[page as Described] ?? d.siteDescription;
  const links = alternates(page, lang);
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: full },
    description,
    alternates: links,
    robots: opts.noindex ? { index: false, follow: true } : { index: true, follow: true },
    icons: { icon: [{ url: asset("/icon.svg"), type: "image/svg+xml" }, { url: asset("/favicon-32.png"), sizes: "32x32", type: "image/png" }, { url: asset("/icon-192.png"), sizes: "192x192", type: "image/png" }], apple: asset("/apple-touch-icon.png") },
    other: { google: "notranslate" },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: full,
      description,
      url: links.canonical,
      locale: lang === "mt" ? "mt_MT" : "en_GB",
      alternateLocale: lang === "mt" ? "en_GB" : "mt_MT",
    },
  };
}
