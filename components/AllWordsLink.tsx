import Link from "next/link";
import { azHref } from "../lib/az-href";
import { t, type Lang } from "../lib/i18n";
import { href } from "../lib/routes";

/**
 * "Il-kliem kollu" / "All words": the link to the Dizzjunarju's A–Z index (/dizzjunarju/a-z), in the
 * footer of every page that has one (the user's decision, 2026-12-20, like an "All categories" page). A
 * plain <a>, written into the built HTML, so search engines reach every word page by plain links.
 */
export function AllWordsLink({ lang, className }: { lang: Lang; className?: string }) {
  return (
    <a href={azHref()} className={className}>
      {t(lang).allWords}
    </a>
  );
}

/** A page's footer that has nothing else: this link and the privacy page's, quiet, at the end of the page. */
export function AllWordsFooter({ lang }: { lang: Lang }) {
  return (
    <footer className="flex flex-wrap justify-center gap-x-5 px-4 pb-8 text-sm">
      <AllWordsLink lang={lang} className="inline-flex min-h-11 items-center font-bold text-sea-deep underline underline-offset-2" />
      <Link href={href("privacy", lang)} className="inline-flex min-h-11 items-center font-bold text-sea-deep underline underline-offset-2">
        {t(lang).privacyLink}
      </Link>
    </footer>
  );
}
