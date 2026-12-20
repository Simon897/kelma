/**
 * The days a dictionary word was in one of the games, for the "On Kelmtejn" part of its word page
 * (the user, 2026-12-19: all the games, past days only). Read at build time only.
 *
 * Each day is worked out with the games' own functions (the puzzle a player got that day, and its
 * number), from the first day the game was on the site. Which words count:
 * - Kelma: the answer. (Diffiċli merged into Kelma on 2026-12-08 and has no answers of its own: no key.)
 * - word of the day: the word, as the home page picks it (pickWordOfDay: it skips Kelma answers).
 * - Sellum: the start, the target and the day's ladder between them (the one shown to a player who
 *   loses, and in the history). A player's own steps differ, so they don't count.
 * - Għerq: every word of the root, bonus words too (the result lists them all once the day ends).
 * - Kobba: the theme's words (bonus words are the player's own finds).
 * A game word stands for the dictionary entry lib/game-links.ts gives it, as its link does: a collective
 * such as ĦUT counts for ħuta, and where the book numbers words spelt the same, the entry the meaning
 * shown picks (hn; 0 when it can't tell, see GameDay.hn).
 */
import wordOfDayList from "../data/kelma/word-of-day.json";
import sellumGlosses from "../data/sellum/glosses.json";
import fNumbers from "../data/game-links/fil.json";
import gNumbers from "../data/game-links/gherq.json";
import kNumbers from "../data/game-links/kelma.json";
import sNumbers from "../data/game-links/sellum.json";
import wNumbers from "../data/game-links/word-of-day.json";
import { allAnswerWords, getEntry } from "./answers";
import { dayIndex, filPuzzleIndex, gherqDayIndex, sellumDayIndex } from "./day-index";
import { puzzleFor } from "./fil/puzzles";
import { bookWord, sellumWord, type BookWord, type SellumGloss } from "./game-links";
import { getGherqPuzzle } from "./gherq/puzzles";
import { addDays, filDate } from "./history";
import { getSellumPuzzle } from "./sellum/puzzles";
import { pickWordOfDay, type WordOfDay } from "./word-of-day";

/** The games, as the word page names them. */
export type GameKey = "kelma" | "wordOfDay" | "sellum" | "gherq" | "fil";

export type GameDay = {
  game: GameKey;
  /** the puzzle's number as the game shows it (Kelma #12), or null for a game without numbers */
  number: number | null;
  /** its Malta date, YYYY-MM-DD */
  date: string;
  /**
   * The entry the game's word was, among the words spelt like `spelling` (words.json's number, as in
   * wordHref(spelling, hn)): the spelling's own number when the book has one entry spelt so (0, or 1 for
   * Nofsinhar, whose pair nofsinhar is 2); among several, the one the meaning the game showed picks; 0
   * when it fits more than one, so the day belongs on the spelling's page, which lists them all.
   */
  hn: number;
};

/**
 * The first day each game was on the site: the day it was first pushed (and so deployed), from git.
 * The epochs number some days before that (Sellum #1 is 30 September), but no player saw those.
 */
export const FIRST_DAY = {
  kelma: "2026-09-29",
  wordOfDay: "2026-09-29",
  sellum: "2026-10-03",
  gherq: "2026-10-04",
  fil: "2026-11-18",
} as const;

/** Midday in Malta on a date, so the games' day indexes land on that date whatever the clock change. */
const noon = (date: string) => new Date(`${date}T11:00:00Z`);

/**
 * The day a Kobba puzzle was first shown. Puzzles 1–4 were weekly, from Sunday (lib/history.ts's
 * filDate); puzzle 1's Sunday came before Kobba was on the site, so it counts from its first day.
 */
const filShown = (number: number) => {
  const d = filDate(number);
  return d < FIRST_DAY.fil ? FIRST_DAY.fil : d;
};

/** Every (book spelling, game day) from the first game's first day to the day before `today`. */
function buildIndex(today: string): Map<string, GameDay[]> {
  const index = new Map<string, GameDay[]>();
  const seen = new Set<string>();
  const add = (link: BookWord | null, game: GameKey, number: number | null, date: string) => {
    if (link === null) return;
    const [spelling, hn] = link;
    const day: GameDay = { game, number, date, hn };
    const key = `${spelling}\u0000${hn}\u0000${game}\u0000${date}`;
    if (seen.has(key)) return;
    seen.add(key);
    const list = index.get(spelling);
    if (list) list.push(day);
    else index.set(spelling, [day]);
  };
  const answers = allAnswerWords();
  const glosses = sellumGlosses as Record<string, SellumGloss>;
  const start: string = Object.values(FIRST_DAY).reduce((a, b) => (a < b ? a : b));
  // Days in order, and the games in GameKey's order within a day, so every list comes out oldest first.
  for (let date = start; date < today; date = addDays(date, 1)) {
    const at = noon(date);
    if (date >= FIRST_DAY.kelma) {
      const i = dayIndex(at);
      const e = getEntry(i);
      if (e) add(bookWord(e.word, e.gloss, kNumbers), "kelma", i + 1, date);
    }
    if (date >= FIRST_DAY.wordOfDay) {
      const w = pickWordOfDay(wordOfDayList as WordOfDay[], dayIndex(at), answers);
      if (w) add(bookWord(w.word, w.gloss, wNumbers), "wordOfDay", null, date);
    }
    if (date >= FIRST_DAY.sellum) {
      const i = sellumDayIndex(at);
      const p = getSellumPuzzle(i);
      if (p) for (const w of [p.start, ...p.example, p.target]) add(sellumWord(w, glosses[w], sNumbers), "sellum", i + 1, date);
    }
    if (date >= FIRST_DAY.gherq) {
      const i = gherqDayIndex(at);
      const p = getGherqPuzzle(i);
      if (p) for (const w of p.words) add(bookWord(w.word, w.gloss, gNumbers), "gherq", i + 1, date);
    }
    // Kobba shows no puzzle number (the user dropped "Ġimgħa N", 2026-12-10), so none here either.
    const f = puzzleFor(filPuzzleIndex(at));
    if (f && filShown(f.number) === date) for (const w of f.words) add(bookWord(w.word, w.gloss, fNumbers), "fil", null, date);
  }
  return index;
}

let cache: { today: string; index: Map<string, GameDay[]> } | null = null;

/**
 * The days `spelling` (a headword as the book spells it) was in a game, oldest first, before `today`
 * (a Malta date, YYYY-MM-DD, normally the build date), for every entry spelt so: each day's `hn` says
 * which entry's page it belongs on (0: the spelling's own page). Today's own puzzles are left out: they are
 * still being played, so a page built today would give them away. They show from tomorrow's build.
 * Built once per `today` for all words (a few hundred days of each game).
 */
export function gameDaysFor(spelling: string, today: string): GameDay[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error(`gameDaysFor: today must be YYYY-MM-DD, not ${today}`);
  if (cache?.today !== today) cache = { today, index: buildIndex(today) };
  return [...(cache.index.get(spelling) ?? [])];
}
