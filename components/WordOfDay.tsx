"use client";

import { useEffect, useState } from "react";
import { dayIndex, formatMaltaDate } from "@/lib/day-index";
import { t, type Lang } from "@/lib/i18n";
import { allAnswerWords } from "@/lib/answers";
import type { LinkNumbers } from "@/lib/game-links";
import { wordHref } from "@/lib/word-href";
import { wordOfDayOn, type ShownWordOfDay, type WordOfDay as Entry } from "@/lib/word-of-day";

/**
 * Kelma ta' kuljum on the home page. The page is built with the word of its build date (`built`, from
 * HomePage), so the static HTML carries the word and a plain link to its page; the site rebuilds just
 * after midnight in Malta. After mount the reader's own date is read, like everywhere else: on another
 * day the list (~100 KB) is loaded as its own chunk and that day's word replaces the built one.
 */
export function WordOfDay({ lang, built }: { lang: Lang; built: { word: ShownWordOfDay | null; date: string } }) {
  const d = t(lang);
  const [entry, setEntry] = useState(built.word);
  const [date, setDate] = useState(built.date);

  useEffect(() => {
    setDate(formatMaltaDate(lang, new Date(), { year: false }));
    const day = dayIndex();
    if (built.word?.day === day) return;
    let live = true;
    Promise.all([import("@/data/kelma/word-of-day.json"), import("@/data/game-links/word-of-day.json")]).then(([list, numbers]) => {
      if (live) setEntry(wordOfDayOn((list.default ?? list) as Entry[], (numbers.default ?? numbers) as LinkNumbers, day, allAnswerWords()));
    });
    return () => {
      live = false;
    };
  }, [lang, built.word?.day]);

  return (
    <section aria-labelledby="wotd-title" className="mx-auto w-full max-w-[26rem] text-center">
      {/* Today's date heads today's word: one "today" unit instead of a floating date line. */}
      <div className="flex min-h-5 flex-wrap items-baseline justify-center gap-x-1.5 text-sm text-ink-soft">
        <h2 id="wotd-title" className="font-bold">
          {d.wordOfDayTitle}
        </h2>
        {date && (
          <>
            <span aria-hidden>·</span>
            <span suppressHydrationWarning className="font-medium">{date}</span>
          </>
        )}
      </div>
      {/* Space is reserved so nothing jumps if another day's word arrives. */}
      <div className="min-h-[4.5rem]" aria-live="polite">
        {entry && (
          <>
            <p lang="mt" className="mt-0.5 text-[1.75rem] font-bold leading-tight">
              {entry.link ? (
                // a plain link: word pages are built without Next's navigation files (lib/word-href.ts)
                <a
                  href={wordHref(...entry.link)}
                  className="inline-flex min-h-11 items-center underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink"
                >
                  {entry.word}
                </a>
              ) : (
                entry.word
              )}
            </p>
            <p className="mt-1 text-balance text-base leading-snug">{entry.gloss}</p>
          </>
        )}
      </div>
    </section>
  );
}
