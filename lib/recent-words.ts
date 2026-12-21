/**
 * The words added to the Dizzjunarju most recently, for the home page's carousel. Server only: it reads
 * the whole word list at build time, so the page carries just the five words.
 *
 * data/source/dizzjunarju-added.json lists the words added by hand (from Ġabra or found elsewhere), in the
 * order they were added: the weekly word discovery appends to it. Respellings of a word already in the
 * dictionary are not new words, so they are skipped, and so is anything the build left out.
 */
import added from "../data/source/dizzjunarju-added.json";
import words from "../data/dizzjunarju/words.json";
import type { WordRow } from "./dizzjunarju-book";

export type RecentWord = { word: string; hn: number; pos: string; meaning: string };

export function recentWords(count = 5): RecentWord[] {
  const rows = new Map<string, WordRow>();
  for (const row of words as WordRow[]) if (!rows.has(row[0])) rows.set(row[0], row);
  const out: RecentWord[] = [];
  const list = added as { word: string; note?: string }[];
  for (let i = list.length - 1; i >= 0 && out.length < count; i--) {
    const { word, note = "" } = list[i];
    const row = rows.get(word);
    if (!row || /^Respelt/.test(note) || out.some((w) => w.word === word)) continue;
    out.push({ word, hn: row[5], pos: row[1], meaning: row[2].split(";")[0].trim() });
  }
  return out;
}
