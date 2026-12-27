/**
 * The words added to the Dizzjunarju most recently, for the home page's carousel. Server only: it reads
 * the whole word list at build time, so the page carries just the five words.
 *
 * data/source/dizzjunarju-added.json lists the words added by hand (from Ġabra or found elsewhere), in the
 * order they were added: the weekly word discovery appends to it. Respellings of a word already in the
 * dictionary are not new words, so they are skipped, and so are sensitive words (lib/sensitive-words.ts) and
 * anything the build left out.
 */
import added from "../data/source/dizzjunarju-added.json";
import words from "../data/dizzjunarju/words.json";
import sensitiveWords from "../data/source/sensitive-words.json";
import type { WordRow } from "./dizzjunarju-book";
import { sensitive } from "./sensitive-words";

export type RecentWord = { word: string; hn: number; pos: string; meaning: string };

const rule = sensitive(sensitiveWords);

export function recentWords(count = 5): RecentWord[] {
  const rows = new Map<string, WordRow[]>();
  for (const row of words as WordRow[]) rows.set(row[0], [...(rows.get(row[0]) ?? []), row]);
  const out: RecentWord[] = [];
  const list = added as { word: string; meaning?: string; note?: string }[];
  for (let i = list.length - 1; i >= 0 && out.length < count; i--) {
    const { word, meaning, note = "" } = list[i];
    // spelt like an older word (mela "so", mela "to fill"): the new one is the one with the added meaning
    const same = rows.get(word) ?? [];
    const row = same.find((r) => r[2] === meaning) ?? same[0];
    if (!row || rule.never(word) || /^Respelt/.test(note) || out.some((w) => w.word === word)) continue;
    out.push({ word, hn: row[5], pos: row[1], meaning: rule.clean(word, row[2]).split(";")[0].trim() });
  }
  return out;
}

/**
 * Rarer words shown in place of the newest five, once (the user, 2026-12-27: the newest were miegħek,
 * tiegħi and the like). They come from the large batch of 2026-12-26. `until` is the newest word they stand
 * in for: once a later word is added, the home page goes back to the newest five by itself.
 */
export const SHOWCASE = { until: "miegħek", words: ["bumerin", "ċfolloq", "tpetpit", "mislut", "kaċċamendula"] };

/** The home page's five words: the showcase while it lasts, otherwise the newest. */
export function homeWords(newest = recentWords()): RecentWord[] {
  if (newest[0]?.word !== SHOWCASE.until) return newest;
  const all = recentWords(added.length);
  return SHOWCASE.words.flatMap((word) => all.find((w) => w.word === word) ?? []);
}
