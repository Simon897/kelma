"use client";

import { memo, useSyncExternalStore } from "react";
import { t, type Dict, type Lang } from "@/lib/i18n";
import { dropWords, keepWords, keptAs, myWords, noWords, onMyWords, type SavedWord } from "@/lib/my-words";
import { href } from "@/lib/routes";
import { BASE_PATH } from "@/lib/site";
import s from "./ribbon.module.css";

/**
 * The bookmark (the user, 2026-12-24): the dictionary is a green cloth book, so saving a word lays a green ribbon
 * in it. One tap saves, another takes it out. No word beside it: its name is for screen readers and the tooltip.
 */

export const useMyWords = () => useSyncExternalStore(onMyWords, myWords, noWords);

/** An outline until the word is saved, then green cloth slides out of the book. */
export function Ribbon({ on, large }: { on: boolean; large?: boolean }) {
  return (
    <span aria-hidden className={large ? `${s.ribbon} ${s.large}` : s.ribbon} data-on={on || undefined}>
      <svg viewBox="0 0 24 40" preserveAspectRatio="none">
        <path d="M2 0V37L12 28L22 37V0" />
      </svg>
      <i />
    </span>
  );
}

/** Beside a word: saves it, or takes it out. Memoised, because the big book draws its rows again on every frame of a turning page. */
export const SaveRibbon = memo(function SaveRibbon({ w, hn, pos, gloss, d, large, className = "" }: SavedWord & { d: Dict; large?: boolean; className?: string }) {
  const word = { w, hn, pos, gloss };
  const kept = useSyncExternalStore(
    onMyWords,
    () => keptAs(word),
    () => undefined,
  );
  const label = kept ? d.myDrop(w) : d.myKeep(w);
  return (
    <button type="button" aria-label={label} title={label} onClick={() => (kept ? dropWords([kept]) : keepWords([word]))} className={`${s.save} ${className}`}>
      <Ribbon on={!!kept} large={large} />
    </button>
  );
});

/** The way to the saved words, in the header of the home page and the dictionary: the ribbon, and how many it holds. */
export function MyWordsMenu({ lang }: { lang: Lang }) {
  const d = t(lang);
  const n = useMyWords().length;
  return (
    <a href={BASE_PATH + href("myWords", lang)} aria-label={n ? `${d.myTitle}: ${n}` : d.myTitle} title={d.myTitle} className={s.menu}>
      <Ribbon on={n > 0} />
      {n > 0 && <b key={n}>{n}</b>}
    </a>
  );
}
