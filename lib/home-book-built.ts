/**
 * The word of the day for the home page's static HTML, as the pop-up book shows it (the site is rebuilt just
 * after midnight in Malta). Server only: it reads the whole dictionary.
 */
import related from "../data/dizzjunarju/related.json";
import words from "../data/dizzjunarju/words.json";
import sensitiveWords from "../data/source/sensitive-words.json";
import { buildEntries, type WordRow } from "./dizzjunarju-book";
import { dayEntry, homeBook, homeWord, wordsAfter, type HomeBook, type HomeWord } from "./home-book";
import type { Lang } from "./i18n";
import { sensitive } from "./sensitive-words";
import { builtWordOfDay } from "./word-of-day-built";

let book: HomeBook | null = null;
export const builtBook = () => (book ??= homeBook(buildEntries(words as WordRow[]), sensitive(sensitiveWords), related));

export interface BuiltDay {
  word: HomeWord;
  /** the words a tap brings, so that the first taps need no download */
  after: HomeWord[];
  /** the day index the word belongs to */
  day: number;
  date: string;
}

export function builtHomeDay(lang: Lang, instant: Date = new Date()): BuiltDay {
  const { word: shown, date } = builtWordOfDay(lang, instant);
  const e = shown && dayEntry(builtBook(), shown.link, shown.gloss);
  // tests/home-book.test.ts checks that every word of the day has an entry
  if (!shown || !e) throw new Error(`The word of the day has no dictionary entry: ${shown?.word}`);
  const word = homeWord(e, builtBook());
  return { word, after: wordsAfter(word, builtBook()), day: shown.day, date };
}
