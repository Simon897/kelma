/**
 * The game history: what this device played each day, kept in localStorage (no accounts). Only the
 * results are stored; the day's words come from the puzzle data by date (lib/history-days.ts).
 * The games call `recordResult` from their stores whenever they save. A backup file carries the
 * history to another device.
 *
 * Kept free of puzzle data on purpose: every game imports this, and must not load the others' data.
 */
import { EPOCH, FIL_DAILY_START, FIL_EPOCH, GHERQ_EPOCH, SELLUM_EPOCH, maltaDateParts } from "./day-index";
import { KEYS, readJSON, writeJSON } from "./storage";

export type HistoryGame = "kelma" | "sellum" | "gherq" | "fil";

export interface KelmaResult { won: boolean; tries: number }
export interface SellumResult { won: boolean; lives: number }
/** Għerq: every word found (so the page can tell the core words), the stars, and whether the answers were shown. */
export interface GherqResult { found: string[]; stars: number; revealed: boolean }
export interface FilResult { found: number; total: number; solved: boolean }

/** One day's results. A game left out wasn't played that day. */
export interface DayResults {
  kelma?: KelmaResult;
  sellum?: SellumResult;
  gherq?: GherqResult;
  fil?: FilResult;
}
export type ResultOf<G extends HistoryGame> = NonNullable<DayResults[G]>;

/** Malta date (YYYY-MM-DD) → that day's results. */
export type History = Record<string, DayResults>;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const isoDate = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function addDays(date: string, n: number): string {
  const t = new Date(`${date}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

export function todayDate(instant: Date = new Date()): string {
  const p = maltaDateParts(instant);
  return isoDate(p.year, p.month, p.day);
}

/** The date of a game's day index (Kelma, Sellum and Għerq count days from their own epochs). */
export const kelmaDate = (day: number) => addDays(EPOCH, day);
export const sellumDate = (day: number) => addDays(SELLUM_EPOCH, day);
export const gherqDate = (day: number) => addDays(GHERQ_EPOCH, day);
/** The day a Kobba puzzle came out: puzzles 1–4 weekly on Sundays, then one a day. */
export const filDate = (number: number) => (number <= 4 ? addDays(FIL_EPOCH, 7 * (number - 1)) : addDays(FIL_DAILY_START, number - 5));

/* ---------- checking what's read back (storage or a backup file can hold anything) ---------- */

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const num = (x: unknown, lo: number, hi: number) => typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi;

function cleanDay(raw: unknown): DayResults | null {
  if (!isObj(raw)) return null;
  const out: DayResults = {};
  const k = raw.kelma, s = raw.sellum, g = raw.gherq, f = raw.fil;
  if (isObj(k) && typeof k.won === "boolean" && num(k.tries, 1, 6)) out.kelma = { won: k.won, tries: k.tries as number };
  if (isObj(s) && typeof s.won === "boolean" && num(s.lives, 0, 9)) out.sellum = { won: s.won, lives: s.lives as number };
  if (isObj(g) && Array.isArray(g.found) && num(g.stars, 0, 5)) {
    out.gherq = { found: g.found.filter((w): w is string => typeof w === "string").slice(0, 200), stars: g.stars as number, revealed: g.revealed === true };
  }
  if (isObj(f) && num(f.found, 0, 99) && num(f.total, 1, 99) && typeof f.solved === "boolean") {
    out.fil = { found: f.found as number, total: f.total as number, solved: f.solved };
  }
  return Object.keys(out).length ? out : null;
}

export function cleanHistory(raw: unknown): History {
  const out: History = {};
  if (!isObj(raw)) return out;
  for (const [date, day] of Object.entries(raw)) {
    const clean = DATE.test(date) ? cleanDay(day) : null;
    if (clean) out[date] = clean;
  }
  return out;
}

export const loadHistory = (): History => cleanHistory(readJSON(KEYS.history));

/** Saves one game's result for a day, replacing that game's earlier result for the same day. */
export function recordResult<G extends HistoryGame>(date: string, game: G, result: ResultOf<G>): void {
  if (!DATE.test(date)) return;
  const h = loadHistory();
  h[date] = { ...h[date], [game]: result };
  writeJSON(KEYS.history, h);
}

/* ---------- backup ---------- */

export interface Backup {
  app: "kelmtejn";
  version: 1;
  saved: string;
  history: History;
}

export const makeBackup = (h: History, saved: Date = new Date()): Backup => ({ app: "kelmtejn", version: 1, saved: saved.toISOString(), history: h });

/** Reads a backup's text; null if it isn't one. */
export function parseBackup(text: string): History | null {
  try {
    const data = JSON.parse(text) as Partial<Backup>;
    if (data?.app !== "kelmtejn" || !isObj(data.history)) return null;
    return cleanHistory(data.history);
  } catch {
    return null;
  }
}

/**
 * Joins a backup into this device's history. Where both have a game on the same day, this device's
 * result stays. Returns the joined history and how many days were new.
 */
export function mergeHistory(mine: History, theirs: History): { history: History; added: number } {
  const out: History = { ...mine };
  let added = 0;
  for (const [date, day] of Object.entries(theirs)) {
    if (!out[date]) added++;
    out[date] = { ...day, ...out[date] };
  }
  return { history: out, added };
}

export const saveHistory = (h: History) => writeJSON(KEYS.history, h);
