import numbers from "@/data/game-links/kelma.json";
import { bookWord } from "@/lib/game-links";
import type { Dict } from "@/lib/i18n";
import type { AnswerEntry } from "@/lib/validate-data";
import { wordHref } from "@/lib/word-href";
import { ArrowIcon } from "./Icons";
import { plainMeaning } from "@/lib/plain-meaning";

/** Today's word as a small dictionary entry: the one moment the game teaches something. */
export function WordEntry({
  entry,
  won,
  d,
  showLabel = true,
}: {
  entry: AnswerEntry;
  won: boolean;
  d: Dict;
  /** Off when the panel title already says "The word was". */
  showLabel?: boolean;
}) {
  const link = bookWord(entry.word, entry.gloss, numbers);
  return (
    <section className="stone rounded-tile border-2 border-ink bg-limestone-100 px-4 pb-3 pt-3 shadow-block-sm">
      {showLabel && <p className="mb-1 text-sm font-bold text-ink-soft">{won ? d.todaysWord : d.wordWas}</p>}
      <p className="display-caps text-4xl leading-none" lang="mt">
        {entry.word}
      </p>
      <p className="mt-2 text-base leading-snug">{plainMeaning(entry.gloss)}</p>
      {entry.root && (
        <p className="mt-1 text-sm font-medium text-ink-soft">
          {`${d.rootLabel}: `}
          <span lang="mt" className="font-bold tracking-wide text-ink">
            {entry.root}
          </span>
        </p>
      )}
      {entry.note && (
        <p className="mt-3 text-sm leading-snug">
          <span className="mr-1.5 inline-block rounded-tile bg-ochre px-1.5 py-px text-xs font-bold uppercase tracking-wide text-ink">
            {d.didYouKnow}
          </span>
          {entry.note}
        </p>
      )}
      {/* a plain link: word pages are built without Next's navigation files (lib/word-href.ts) */}
      {link && (
        <a href={wordHref(...link)} className="mt-1 inline-flex min-h-11 items-center gap-2 font-bold text-sea-deep underline underline-offset-2">
          {d.seeInDizzjunarju}
          <ArrowIcon className="size-4" />
        </a>
      )}
    </section>
  );
}
