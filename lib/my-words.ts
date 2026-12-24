/**
 * "My words" (Kliemi): the dictionary words a reader has saved, kept on their device only (no accounts). A box of
 * words to come back to, not a lesson: no scores and no counts of what is left (the user, 2026-12-24).
 *
 * Stored newest first. A word is its spelling and its number among words spelt the same, plus its part of speech and
 * first meaning: when a spelling that stood alone gets a namesake (stampa "to print" became stampa² the day stampa¹
 * "picture" came in), they say which of the two the reader saved. What is shown comes from the dictionary, so a
 * correction there reaches saved words too. Nothing here rewrites the list except the reader's own saving and removing.
 */
import moved from "../data/source/moved-addresses.json";
import type { Entry } from "./dizzjunarju-book";
import { KEYS, readJSON, writeJSON } from "./storage";
import { parseWordSlug, wordSlug } from "./word-href";

export interface SavedWord {
  readonly w: string;
  /** as in the dictionary: 1, 2, 3 for words spelt the same; 0 for the only one */
  readonly hn: number;
  readonly pos: string;
  /** the first meaning */
  readonly gloss: string;
}

export const firstMeaning = (gloss: string) => gloss.split(";")[0].trim();
const id = (x: { w: string; hn: number }) => `${x.w}|${x.hn}`;

/** Where a saved word is now, if its page has moved: respelt, or no longer one of several. */
function follow<T extends SavedWord>(x: T, map: Record<string, string>): T {
  const to = parseWordSlug(map[wordSlug(x.w, x.hn)] ?? "");
  return to ? { ...x, w: to[0], hn: to[1] } : x;
}

/**
 * Saved data as a list of words, each once, at its present address; anything that isn't a word is left out. Fields
 * this version doesn't know stay on a word, so an older page still open doesn't strip what a newer one has saved.
 */
export function cleanMyWords(v: unknown, map: Record<string, string> = moved): SavedWord[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: SavedWord[] = [];
  for (const x of v as Partial<SavedWord>[]) {
    if (!x || typeof x.w !== "string" || !x.w || typeof x.hn !== "number" || !Number.isInteger(x.hn) || x.hn < 0) continue;
    const word = follow({ ...x, w: x.w, hn: x.hn, pos: typeof x.pos === "string" ? x.pos : "", gloss: typeof x.gloss === "string" ? x.gloss : "" }, map);
    if (seen.has(id(word))) continue;
    seen.add(id(word));
    out.push(word);
  }
  return out;
}

/* ---------- what is saved now, shared by every ribbon on the page ---------- */

const NONE: readonly SavedWord[] = [];
let words: readonly SavedWord[] | null = null;
let written = "";
let bySpelling = new Map<string, SavedWord[]>();
const listeners = new Set<() => void>();

/** Reads the list again. The same list keeps its identity, so nothing is drawn again for nothing. Says if it changed. */
function load(): boolean {
  const next = cleanMyWords(readJSON(KEYS.myWords));
  const text = JSON.stringify(next);
  if (words && text === written) return false;
  words = next;
  written = text;
  bySpelling = new Map();
  for (const x of next) bySpelling.set(x.w, [...(bySpelling.get(x.w) ?? []), x]);
  return true;
}
function reload() {
  if (load()) for (const f of listeners) f();
}
/** Written, then read back: if the browser can't save, the ribbon doesn't claim that it did. */
function save(next: readonly SavedWord[]) {
  writeJSON(KEYS.myWords, next);
  reload();
}

export function myWords(): readonly SavedWord[] {
  if (!words) load();
  return words!;
}
/** The list in the built page and until the browser's own is known: this very list, so it can be told from an empty one. */
export const noWords = () => NONE;

/** The saved word that this one is: the same number or, for one saved while it was the only one so spelt, the same meaning. */
export function keptAs({ w, hn, pos, gloss }: SavedWord): SavedWord | undefined {
  myWords();
  const all = bySpelling.get(w);
  return all?.find((x) => x.hn === hn) ?? all?.find((x) => x.hn === 0 && x.gloss !== "" && x.gloss === gloss && x.pos === pos);
}

/** Saves words, first in the list, or back at the place they were removed from. Read again first: another tab may have saved. */
export function keepWords(add: readonly SavedWord[], at = 0) {
  reload();
  const has = new Set(myWords().map(id));
  const fresh = add.filter((x) => !has.has(id(x)));
  if (fresh.length) save(myWords().toSpliced(at, 0, ...fresh));
}
export function dropWords(drop: readonly SavedWord[]) {
  reload();
  const out = new Set(drop.map(id));
  if (myWords().some((x) => out.has(id(x)))) save(myWords().filter((x) => !out.has(id(x))));
}

const onStorage = (e: StorageEvent) => {
  if (e.key === null || e.key === KEYS.myWords) reload();
};
/** Calls `f` when the list changes: here, in another tab, or while this page waited behind the back button. */
export function onMyWords(f: () => void): () => void {
  listeners.add(f);
  if (listeners.size === 1) {
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", reload);
    // nobody was listening while the reader was on a page without a ribbon (a game)
    reload();
  }
  return () => {
    listeners.delete(f);
    if (listeners.size) return;
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", reload);
  };
}

/* ---------- saved words in today's dictionary ---------- */

/** What a card shows of a word, and the saved ones that led to it (more than one if two have become the same). */
export type MyWord = Pick<Entry, "w" | "hn" | "pos" | "gloss" | "root" | "forms"> & { from: readonly SavedWord[]; gone?: boolean };

/** A saved word as it was when it was saved: shown until the dictionary has loaded, or when it can't. */
export const asSaved = (x: SavedWord): MyWord => ({ ...x, root: "", forms: [], from: [x] });

/**
 * Each saved word as the dictionary has it now: the one with its number or, if there is none, the one of that
 * spelling with its meaning, then with its part of speech, then the first. A word that has left the dictionary stays
 * in the list (`gone`), so nothing the reader saved disappears by itself.
 */
export function findWords(saved: readonly SavedWord[], entries: readonly Entry[]): MyWord[] {
  const wanted = new Map<string, Entry[]>(saved.map((x) => [x.w, []]));
  for (const e of entries) wanted.get(e.w)?.push(e);
  const out = new Map<string, MyWord>();
  for (const x of saved) {
    const all = wanted.get(x.w)!.toSorted((a, b) => a.hn - b.hn);
    const e = all.find((o) => o.hn === x.hn) ?? all.find((o) => x.gloss && firstMeaning(o.gloss) === x.gloss && o.pos === x.pos) ?? all.find((o) => x.gloss && firstMeaning(o.gloss) === x.gloss) ?? all.find((o) => o.pos === x.pos) ?? all[0];
    const found = e ? { w: e.w, hn: e.hn, pos: e.pos, gloss: e.gloss, root: e.root, forms: e.forms } : { ...asSaved(x), gloss: "", gone: true };
    const same = out.get(id(found));
    out.set(id(found), same ? { ...same, from: [...same.from, x] } : { ...found, from: [x] });
  }
  return [...out.values()];
}
