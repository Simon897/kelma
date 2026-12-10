import { ALPHABET, letters, type Entry } from "./dizzjunarju-book";

/**
 * The bookshelf under the Dizzjunarju (prototype): special books made from the same entries, each with
 * its own cover and colours. The main book is the whole dictionary; these choose and order its words.
 */
export type SpecialBookId = "gheruq" | "antik";

const keyOf = (ls: string[]) => ls.map((x) => String.fromCharCode(65 + Math.max(0, ALPHABET.indexOf(x)))).join("");

/**
 * Il-Għeruq: every word with a root, one family per heading (k-t-b: kiteb, ktieb, kittieb…), the roots
 * in alphabetical order and the commonest words of a family first. Entries are copied with the root's
 * first letter as their section, so the letter tabs follow the roots; the copies still read their forms
 * from the originals, which get them once forms.json has loaded.
 */
export function rootsBook(all: Entry[]): Entry[] {
  const out: Entry[] = [];
  for (const e of all) {
    if (!e.root) continue;
    const rl = letters(e.root.replace(/-/g, ""));
    if (!rl.length) continue;
    const copy = Object.create(e) as Entry;
    copy.letter = rl[0];
    copy.group = e.root.toLocaleUpperCase("mt");
    copy.key = keyOf(rl);
    out.push(copy);
  }
  return out.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.group! < b.group! ? -1 : a.group! > b.group! ? 1 : a.tier - b.tier || (Object.getPrototypeOf(a).key < Object.getPrototypeOf(b).key ? -1 : 1)));
}

/** Kliem antik: the words labelled archaic, in alphabetical order. */
export function oldWordsBook(all: Entry[]): Entry[] {
  return all.filter((e) => e.archaic);
}

export const SPECIAL_BOOKS: Record<SpecialBookId, { select: (all: Entry[]) => Entry[]; book: string; board: string; emblem: string }> = {
  // the soil of Għerq's carob tree: roots
  gheruq: { select: rootsBook, book: "var(--color-soil)", board: "color-mix(in srgb, var(--color-soil) 72%, black)", emblem: "GĦ-R-Q" },
  // the festa gold of earned stars, gone dark: old gilt leather
  antik: { select: oldWordsBook, book: "var(--color-star)", board: "color-mix(in srgb, var(--color-star) 70%, black)", emblem: "ark." },
};
