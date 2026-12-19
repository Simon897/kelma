import type { Metadata, Viewport } from "next";
import { t, type Lang } from "./i18n";
import { alternates, type PageKey } from "./routes";
import { LAUNCHED, SITE_NAME, SITE_URL, asset } from "./site";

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
    // before launch no page is indexed (lib/site.ts, LAUNCHED)
    robots: opts.noindex || !LAUNCHED ? { index: false, follow: true } : { index: true, follow: true },
    icons: { icon: [{ url: asset("/icon.svg"), type: "image/svg+xml" }, { url: asset("/favicon-32.png"), sizes: "32x32", type: "image/png" }, { url: asset("/icon-192.png"), sizes: "192x192", type: "image/png" }], apple: asset("/apple-touch-icon.png") },
    other: { google: "notranslate" },
    // "Add to home screen": the manifest's paths are relative to it, so it works under any base path.
    manifest: asset("/manifest.webmanifest"),
    appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: full,
      description,
      url: links.canonical,
      locale: lang === "mt" ? "mt_MT" : "en_GB",
      alternateLocale: lang === "mt" ? "en_GB" : "mt_MT",
      images: [{ url: shareImage(page), width: 1200, height: 630, alt: full }],
    },
    twitter: { card: "summary_large_image", title: full, description, images: [shareImage(page)] },
  };
}

/** Each page's picture for shared links (public/og/, made by scripts/share-images/render.mjs). */
const SHARE_IMAGE: Partial<Record<PageKey, string>> = {
  kelma: "kelma",
  how: "kelma",
  sellum: "sellum",
  sellumHow: "sellum",
  gherq: "gherq",
  gherqHow: "gherq",
  fil: "kobba",
  dizzjunarju: "dizzjunarju",
};

/**
 * In full, because link previews need an absolute address. Not resolved against metadataBase:
 * that would drop the "/kelma" of SITE_URL on simon897.github.io/kelma.
 */
export function shareImage(page: PageKey): string {
  return `${SITE_URL}/og/${SHARE_IMAGE[page] ?? "site"}.png`;
}
