/**
 * The data for /en/common-maltese-words: 100 everyday words in groups, each with one English word beside it. The words
 * and their English are chosen by hand (data/source/common-words.json, approved by the user, 2026-12-31), and the
 * English must be in the dictionary's own meaning (tests/common-words.test.ts). Read at build time only.
 */
import source from "../data/source/common-words.json";
import { wordPageData } from "./word-page";

/** `of`: the dictionary word whose page a form is on (skużani, "sorry", is on skuża's). */
export type CommonWord = { w: string; hn: number; en: string; of?: string };
export type CommonGroup = { id: string; name: string; words: CommonWord[] };

type Row = [w: string, hn: number, en: string, of?: string];

export function commonWords(): CommonGroup[] {
  return (source.groups as unknown as [string, Row[]][]).map(([name, rows]) => ({
    id: name.toLowerCase().replace(/ /g, "-"),
    name,
    words: rows.map(([w, hn, en, of]) => {
      if (!wordPageData(of ?? w, hn)) throw new Error(`common-words.json: ${of ?? w} (${hn}) has no page of its own`);
      return { w, hn, en, ...(of && { of }) };
    }),
  }));
}
