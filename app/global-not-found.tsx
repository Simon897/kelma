import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { VisitorCount } from "@/components/VisitorCount";
import { bricolage } from "@/lib/fonts";
import { t } from "@/lib/i18n";
import { asset } from "@/lib/site";

export const metadata: Metadata = {
  title: "404 · Kelmtejn",
  icons: { icon: [{ url: asset("/icon.svg"), type: "image/svg+xml" }, { url: asset("/favicon-32.png"), sizes: "32x32", type: "image/png" }, { url: asset("/icon-192.png"), sizes: "192x192", type: "image/png" }], apple: asset("/apple-touch-icon.png") },
  other: { google: "notranslate" },
};

/**
 * GitHub Pages answers /dizzjunarju/ with this page, because the file is dizzjunarju.html: go to the address
 * without its final slash, if a page is there. It is asked first, because GitHub adds the slash back to a
 * folder without a page of its own (/og), and going there blindly would never end. The origin is written out,
 * so that "//example.com/" can't lead to another site.
 */
const SLASH_SCRIPT = `var p=location.pathname;if(p.length>1&&p.slice(-1)==="/"){var u=location.origin+"/"+p.replace(/^\\/+|\\/+$/g,"");fetch(u,{method:"HEAD"}).then(function(r){if(r.ok&&r.url.slice(-1)!=="/")location.replace(u+location.search+location.hash)}).catch(function(){})}`;

// One 404 for both languages (there is no single root layout), so it speaks both.
export default function GlobalNotFound() {
  const mt = t("mt");
  const en = t("en");
  return (
    <html lang="mt" translate="no" className={`notranslate ${bricolage.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SLASH_SCRIPT }} />
      </head>
      <body className="antialiased">
        <main className="flex min-h-svh flex-col items-center justify-center px-4 text-center">
          <Logo className="size-24" />
          <p className="display-caps mt-2 text-6xl leading-none">404</p>
          <h1 className="mt-4 text-xl font-bold">{mt.notFoundTitle}</h1>
          <p lang="en" className="mt-1 text-ink-soft">
            {en.notFoundTitle}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="btn-block inline-flex min-h-12 items-center rounded-tile border-2 border-ink bg-sea px-5 font-bold text-limestone-50 hover:bg-sea-deep"
            >
              {mt.notFoundHome}
            </Link>
            <Link
              href="/en"
              hrefLang="en"
              lang="en"
              className="btn-block inline-flex min-h-12 items-center rounded-tile border-2 border-ink bg-limestone-50 px-5 font-bold text-ink hover:bg-limestone-200"
            >
              {en.notFoundHome}
            </Link>
          </div>
        </main>
        <VisitorCount />
      </body>
    </html>
  );
}
