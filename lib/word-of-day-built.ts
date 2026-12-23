/**
 * The word of the day for the home page's static HTML: the word of the build date (in Malta), with its
 * date, so the built page carries the word and a plain link to its word page (the site rebuilds just
 * after midnight). Server only: it reads the whole list, which the browser loads only on another day
 * (components/popup/PopupDictionary.tsx).
 */
import list from "../data/kelma/word-of-day.json";
import numbers from "../data/game-links/word-of-day.json";
import { allAnswerWords } from "./answers";
import { dayIndex, formatMaltaDate } from "./day-index";
import type { Lang } from "./i18n";
import { wordOfDayOn, type WordOfDay } from "./word-of-day";

export function builtWordOfDay(lang: Lang, instant: Date = new Date()) {
  return {
    word: wordOfDayOn(list as WordOfDay[], numbers, dayIndex(instant), allAnswerWords()),
    date: formatMaltaDate(lang, instant, { year: false }),
  };
}
