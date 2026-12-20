/**
 * Kelma ta' kuljum: one rare word a day (Ġabra tier 5, no flags, with a meaning), any length.
 * The list in data/kelma/word-of-day.json is already shuffled; day N shows entry N mod length.
 * Unlike the puzzles it wraps around, and it runs before the epoch too.
 */
import { bookWord, type BookWord, type LinkNumbers } from "./game-links";

export interface WordOfDay {
  word: string;
  gloss: string;
}

/** Game words are stored uppercase; word-of-day words keep Ġabra's lowercase. */
export const toAnswerForm = (word: string) => word.toLocaleUpperCase("mt");

/**
 * Today's word. Skips any word that is (or will be) a Kelma answer in either mode,
 * so the word of the day can never give away a puzzle.
 */
export function pickWordOfDay(list: WordOfDay[], day: number, answers: ReadonlySet<string>): WordOfDay | null {
  const n = list.length;
  if (n === 0) return null;
  const start = ((day % n) + n) % n;
  for (let i = 0; i < n; i++) {
    const entry = list[(start + i) % n];
    if (!answers.has(toAnswerForm(entry.word))) return entry;
  }
  return null;
}

/** The word of the day as the home page shows it: its day index, and the dictionary entry its word links to. */
export interface ShownWordOfDay extends WordOfDay {
  day: number;
  link: BookWord | null;
}

/** Day `day`'s word with its link; `numbers` is data/game-links/word-of-day.json. */
export function wordOfDayOn(list: WordOfDay[], numbers: LinkNumbers, day: number, answers: ReadonlySet<string>): ShownWordOfDay | null {
  const entry = pickWordOfDay(list, day, answers);
  return entry && { ...entry, day, link: bookWord(entry.word, entry.gloss, numbers) };
}
