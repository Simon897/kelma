import type { Metadata, Viewport } from "next";
import { t, type Lang } from "./i18n";
import { alternates, type PageKey } from "./routes";
import { SEO_TITLES } from "./seo-titles";
import { englishPath } from "./word-href";
import { DRAFTS, LAUNCHED, SITE_NAME, SITE_URL, asset } from "./site";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#edd2a4",
};

/** The pages that have a search-result description of their own (every page in the sitemap). */
type Described = keyof ReturnType<typeof t>["seoDescriptions"];

/**
 * A page's metadata: its title, its own description, a self canonical with hreflang links to the
 * other language, and Open Graph. The home page, the dictionary and the games get a descriptive title
 * (lib/seo-titles.ts); the rest are "Page · Kelmtejn". Pages that pass `noindex` (old addresses that forward, unlinked prototypes) stay out
 * of search and of the sitemap.
 */
export function pageMetadata(page: PageKey, lang: Lang, title?: string, opts: { noindex?: boolean } = {}): Metadata {
  const d = t(lang);
  const full = page === "home" ? d.homeTitle : `${(opts.noindex ? undefined : SEO_TITLES[lang][page]) ?? title ?? "Kelma"} · ${SITE_NAME}`;
  const description = d.seoDescriptions[page as Described] ?? d.siteDescription;
  const links = alternates(page, lang);
  return {
    ...shared(Boolean(opts.noindex)),
    title: { absolute: full },
    description,
    alternates: links,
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

/** What every page's metadata has: the robots rule, icons, the manifest. */
function shared(noindex: boolean): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    // before launch no page is indexed (lib/site.ts, LAUNCHED)
    robots: noindex || !LAUNCHED || DRAFTS ? { index: false, follow: true } : { index: true, follow: true },
    icons: { icon: [{ url: asset("/icon.svg"), type: "image/svg+xml" }, { url: asset("/favicon-32.png"), sizes: "32x32", type: "image/png" }, { url: asset("/icon-192.png"), sizes: "192x192", type: "image/png" }], apple: asset("/apple-touch-icon.png") },
    other: { google: "notranslate" },
    // "Add to home screen": the manifest's paths are relative to it, so it works under any base path.
    manifest: asset("/manifest.webmanifest"),
    appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  };
}

/** The page of one expression (/idjomi/<slug>, /en/idioms/<slug>): the same page in both languages, so each names the other. */
export function idiomMetadata(lang: Lang, slug: string, title: string, description: string): Metadata {
  const at = (l: Lang) => `${SITE_URL}${alternates("idioms", l).canonical}/${slug}`;
  return { ...outsideRoutes(at(lang), lang === "mt" ? "mt_MT" : "en_GB", title, description), alternates: { canonical: at(lang), languages: { mt: at("mt"), en: at("en"), "x-default": at("mt") } } };
}

/** A Dizzjunarju word page's address in full (link previews and canonicals need it absolute), percent-encoded. */
export function wordPageUrl(slug: string): string {
  // each part encoded: a word has no "/", the A–Z index has parts (a-z/t/2)
  return `${SITE_URL}/dizzjunarju/${slug.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * A Dizzjunarju word page's metadata (/dizzjunarju/<word>): like pageMetadata, but its address is outside
 * the routes table and one address serves both languages, so there are no hreflang links. `canonical` is
 * the page's own address part, or the one search engines should use instead (Ingliż -> ingliż). The share picture is
 * the Dizzjunarju's (the user, 2026-12-19: none per word).
 */
export function wordPageMetadata({ canonical, title, description }: { canonical: string; title: string; description: string }): Metadata {
  return outsideRoutes(wordPageUrl(canonical), "mt_MT", title, description);
}

/** The same for the page of an English word (/en/in-maltese/<word>), which has no Maltese version. */
export function englishPageMetadata({ word, title, description }: { word: string; title: string; description: string }): Metadata {
  return outsideRoutes(SITE_URL + englishPath(word), "en_GB", title, description);
}

/** The same for a page of its own in English only (/en/common-maltese-words). */
export function englishOnlyMetadata({ path, title, description }: { path: string; title: string; description: string }): Metadata {
  return outsideRoutes(SITE_URL + path, "en_GB", title, description);
}

function outsideRoutes(url: string, locale: string, title: string, description: string): Metadata {
  const image = shareImage("dizzjunarju");
  return {
    ...shared(false),
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url,
      locale,
      images: [{ url: image, width: 1200, height: 630, alt: `Dizzjunarju · ${SITE_NAME}` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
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
