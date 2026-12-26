"use client";

import { AllWordsLink } from "@/components/AllWordsLink";
import Link from "next/link";
import { preload } from "react-dom";
import { plexSerif } from "@/lib/fonts-serif";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { GABRA_URL, SITE_NAME } from "@/lib/site";
import { Logo } from "../Logo";
import { ArrowIcon } from "../Icons";
import { LangToggle } from "../LangToggle";
import { MyWordsMenu } from "../mywords/Ribbon";
import { useEffect, useState } from "react";
import oldThemes from "@/data/dizzjunarju/themes.json";
import themes from "@/data/dizzjunarju/themes-wordnet.json";
import { SPECIAL_BOOKS, type SpecialBookId } from "@/lib/dizzjunarju-books";
import { COVER_ART, DictionaryBook, type Theme } from "./DictionaryBook";
import { SuggestBox } from "./SuggestBox";
import { RecentWords } from "../RecentWords";
import type { RecentWord } from "@/lib/recent-words";

/**
 * Dizzjunarju: the whole word list as a book you can leaf through and search.
 *
 * The page used to show Maltese words for everyday things, one carousel per category (herbs,
 * fruit, the house, animals, fish). That content is kept, just not shown: the lists are in
 * data/words/, the drawings in public/{hwawar,frott-u-haxix,id-dar,annimali,hut}/, the code in
 * lib/dizzjunarju.ts and ./WordCarousel.tsx, and the strings are dictIntro, dictCategory,
 * dictCarousel and dictSourceBody. To bring it back, render a <WordCarousel> per CATEGORY_KEYS
 * entry, as this file did before the book (see its git history).
 */
/** The filter row under the book (prototype): shelved by the user on 2026-12-05. */
const SHOW_FILTERS = false;

export function DizzjunarjuPage({ lang, book, recent }: { lang: Lang; book?: SpecialBookId; recent?: RecentWord[] }) {
  const d = t(lang);
  // A special book from the shelf (prototype): its own cover, colours and words; no theme row.
  const special = book ? SPECIAL_BOOKS[book] : null;
  const look = book && special ? { title: book === "gheruq" ? d.dictRootsTitle : d.dictOldTitle, blurb: book === "gheruq" ? d.dictRootsBlurb : d.dictOldBlurb, book: special.book, board: special.board, emblem: special.emblem } : undefined;
  // The closed cover is the first thing on the page: fetch its art straight away.
  preload(COVER_ART, { as: "image" });
  // Prototype: the themes come from WordNet (prototypes/dizzjunarju-filters/build-wordnet.mjs);
  // ?temi=qodma shows the earlier ones, worked out from the related-word vectors, to compare.
  const [old, setOld] = useState(false);
  useEffect(() => setOld(new URLSearchParams(window.location.search).get("temi") === "qodma"), []);

  return (
    <div className={`min-h-svh ${plexSerif.variable}`}>
      {/* Under 900px the book shows one page at a time (DictionaryBook's SINGLE_BELOW): the header is
          shorter and the title is for screen readers only, so the book fits the screen without scrolling. */}
      <header className="mx-auto flex h-14 max-w-[1240px] items-center justify-between px-4 min-[900px]:h-16">
        <Link href={href("home", lang)} aria-label={d.homeAria} className="inline-flex min-h-11 items-center gap-2">
          <Logo className="size-9" />
          <span className="display-caps logo-caps text-xl">{SITE_NAME}</span>
        </Link>
        <span className="flex items-center gap-1">
          <MyWordsMenu lang={lang} />
          <LangToggle lang={lang} page="dizzjunarju" />
        </span>
      </header>

      <main className="mx-auto max-w-[1320px] pb-10 pt-1 min-[900px]:pt-4">
        <div className="flex flex-col items-center px-4 text-center min-[900px]:pb-5">
          {look && (
            <Link href={href("dizzjunarju", lang)} className="mb-1 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-sea-deep underline underline-offset-2 min-[900px]:mb-3">
              <ArrowIcon className="size-4 rotate-180" />
              {d.dictBackToMain}
            </Link>
          )}
          <h1 lang="mt" className="display-caps text-4xl max-[899px]:sr-only">
            {look?.title ?? d.dictTitle}
          </h1>
          <p className="mt-2 font-medium text-ink-soft max-[899px]:hidden">{look?.blurb ?? d.dictSubtitle}</p>
        </div>

        {/* key: a different book is a new book, opened from its cover */}
        {/* The filters (themes, word class) are shelved for now (2026-12-05): set SHOW_FILTERS to bring them back. */}
        <DictionaryBook key={(book ?? "main") + (old ? "-old" : "")} d={d} lang={lang} look={look} select={special?.select} themes={look || !SHOW_FILTERS ? undefined : ((old ? oldThemes : themes) as Theme[])} />

        {/* The bookshelf (BookShelf, special books in lib/dizzjunarju-books.ts) is off for now (2026-12-05). */}

        {recent && (
          <div className="mt-6 flex justify-center px-4">
            <RecentWords lang={lang} words={recent} />
          </div>
        )}

        <SuggestBox d={d} lang={lang} />

        <footer className="mt-6 flex flex-col items-center px-4 text-center text-sm leading-relaxed text-ink-soft">
          <p className="max-w-[60ch]">{d.dictCredit}</p>
          <a href={GABRA_URL} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 font-bold text-sea-deep underline underline-offset-2">
            {d.howSourceLink}
            <ArrowIcon className="size-4" />
          </a>
          <AllWordsLink lang={lang} className="inline-flex min-h-11 items-center font-bold text-sea-deep underline underline-offset-2" />
        </footer>
      </main>
    </div>
  );
}
