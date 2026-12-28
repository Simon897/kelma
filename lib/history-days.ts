/**
 * The history page's view of each day: that day's puzzles (looked up by date, so the history stores
 * results only), what counts as finished, streaks, and filling in games played before the history
 * existed. Browser only where it reads localStorage.
 */
import { getEntry } from "./answers";
import { isOffered } from "./carousel";
import { FIL_EPOCH, dayIndex, filPuzzleIndex, gherqDayIndex, sellumDayIndex } from "./day-index";
import { isSolved, sanitise } from "./fil/game";
import { puzzleFor } from "./fil/puzzles";
import { coreWords, normaliseGherqState, rootLabel, type GherqState } from "./gherq/game";
import { getGherqPuzzle } from "./gherq/puzzles";
import { normaliseState, type SellumState } from "./sellum/game";
import { getSellumPuzzle } from "./sellum/puzzles";
import type { SavedState } from "./game-store";
import { type DayResults, type History, type HistoryGame, addDays, filDate, gherqDate, kelmaDate, sellumDate, todayDate } from "./history";
import { KEYS, readJSON } from "./storage";

/** The home page's order. */
export const HISTORY_GAMES: HistoryGame[] = ["gherq", "kelma", "sellum", "fil"];

/** Kobba, while the site doesn't offer it, shows only on days this device played it. */
export const shows = (g: HistoryGame, h: History, date: string) => isOffered(g) || Boolean(h[date]?.[g]);

export interface DayPuzzles {
  kelma: { word: string; gloss: string } | null;
  /** The ladder from start to target, both included. */
  sellum: { start: string; target: string; route: string[] } | null;
  /** The core words (the ones the stars count), easiest first as in the puzzle. */
  gherq: { root: string; tiles: string[]; words: { word: string; gloss: string }[] } | null;
  fil: { number: number; theme: { mt: string; en: string }; words: { word: string; gloss: string }[] } | null;
}

/** Midday in Malta on a date, so the day indexes land on that date whatever the clock change. */
const noon = (date: string) => new Date(`${date}T11:00:00Z`);
const lower = (w: string) => w.toLocaleLowerCase("mt");

export function puzzlesOn(date: string): DayPuzzles {
  const at = noon(date);
  const k = getEntry(dayIndex(at));
  const s = getSellumPuzzle(sellumDayIndex(at));
  const g = getGherqPuzzle(gherqDayIndex(at));
  // a weekly Kobba belongs to the Sunday it came out, not to the whole week
  const f = date >= FIL_EPOCH ? puzzleFor(filPuzzleIndex(at)) : null;
  return {
    kelma: k ? { word: lower(k.word), gloss: k.gloss } : null,
    sellum: s ? { start: lower(s.start), target: lower(s.target), route: s.example.map(lower) } : null,
    gherq: g ? { root: rootLabel(g.root), tiles: g.root, words: coreWords(g).map((w) => ({ word: lower(w.word), gloss: w.gloss })) } : null,
    fil: f && filDate(f.number) === date ? { number: f.number, theme: f.theme, words: f.words.map((w) => ({ word: lower(w.word), gloss: w.gloss })) } : null,
  };
}

/** Finished (filled in), tried (half), or not played. */
export type Outcome = "won" | "tried" | "none";

export function outcome(day: DayResults | undefined, game: HistoryGame, p?: DayPuzzles): Outcome {
  if (!day?.[game]) return "none";
  switch (game) {
    case "kelma":
      return day.kelma!.won ? "won" : "tried";
    case "sellum":
      return day.sellum!.won ? "won" : "tried";
    case "fil":
      return day.fil!.solved ? "won" : "tried";
    case "gherq": {
      const core = p?.gherq?.words.map((w) => w.word) ?? [];
      const found = new Set(day.gherq!.found.map(lower));
      return core.length > 0 && core.every((w) => found.has(w)) ? "won" : "tried";
    }
  }
}

/** Core Għerq words found that day. */
export function gherqFound(day: DayResults | undefined, p: DayPuzzles): number {
  if (!day?.gherq || !p.gherq) return 0;
  const found = new Set(day.gherq.found.map(lower));
  return p.gherq.words.filter((w) => found.has(w.word)).length;
}

/** Days in a row with the game played, up to today (or yesterday, while today isn't played yet). */
export function streak(h: History, game: HistoryGame, today: string = todayDate()): number {
  let d = h[today]?.[game] ? today : addDays(today, -1);
  let n = 0;
  while (h[d]?.[game]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Distinct words met in games played: the day's word, the ladder, Għerq words found, a solved Kobba. */
export function wordsMet(h: History): number {
  const seen = new Set<string>();
  for (const [date, day] of Object.entries(h)) {
    const p = puzzlesOn(date);
    if (day.kelma && p.kelma) seen.add(p.kelma.word);
    if (day.sellum && p.sellum) [p.sellum.start, ...p.sellum.route, p.sellum.target].forEach((w) => seen.add(w));
    if (day.gherq) day.gherq.found.forEach((w) => seen.add(lower(w)));
    if (day.fil?.solved && p.fil) p.fil.words.forEach((w) => seen.add(w.word));
  }
  return seen.size;
}

/**
 * Adds games this device finished before the history existed: the last saved Kelma, Sellum and Għerq
 * games, and every Kobba puzzle (each has its own save). Never replaces a result already recorded.
 */
export function withSavedGames(h: History, instant: Date = new Date()): History {
  const out: History = { ...h };
  const add = <G extends HistoryGame>(date: string, game: G, result: NonNullable<DayResults[G]>) => {
    if (out[date]?.[game]) return;
    out[date] = { ...out[date], [game]: result };
  };
  const k = readJSON<SavedState>(KEYS.state);
  if (k && Number.isInteger(k.day) && Array.isArray(k.guesses) && (k.status === "won" || k.status === "lost")) {
    add(kelmaDate(k.day), "kelma", { won: k.status === "won", tries: k.guesses.length });
  }
  const sRaw = readJSON<Partial<SellumState>>(KEYS.sellumState);
  if (sRaw && Number.isInteger(sRaw.day)) {
    const s = normaliseState(sRaw, sRaw.day!);
    if (s.status === "won" || s.status === "lost") add(sellumDate(s.day), "sellum", { won: s.status === "won", lives: s.lives });
  }
  const gRaw = readJSON<Partial<GherqState>>(KEYS.gherqState);
  if (gRaw && Number.isInteger(gRaw.day)) {
    const g = normaliseGherqState(gRaw, gRaw.day!);
    if (g.found.length || g.revealed) add(gherqDate(g.day), "gherq", { found: g.found, stars: 0, revealed: g.revealed });
  }
  const last = filPuzzleIndex(instant) + 1;
  for (let n = 1; n <= last; n++) {
    const p = puzzleFor(n - 1);
    const raw = p && readJSON(KEYS.filState(n));
    if (!p || !raw) continue;
    const s = sanitise(p, raw);
    if (s.found.length) add(filDate(n), "fil", { found: s.found.length, total: p.words.length, solved: isSolved(p, s) });
  }
  return out;
}
