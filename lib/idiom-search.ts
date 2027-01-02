import type { IdiomRow } from "./idioms";

/** As people type it: without the Maltese letters, and with a straight apostrophe. */
export const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFC")
    .replace(/[ċġħżàèìòù]/g, (c) => ({ ċ: "c", ġ: "g", ħ: "h", ż: "z", à: "a", è: "e", ì: "i", ò: "o", ù: "u" })[c]!)
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Small English words that would match everything. */
const SMALL = new Set(["a", "an", "the", "to", "of", "is", "it", "in", "on", "and", "i", "you", "he", "she", "for", "be"]);

/**
 * The expressions that fit what was typed, best first: the wording itself, then an English expression used in the same way, then the
 * meaning and the words that find it. Every word typed has to fit, at the start of a word.
 */
export function findIdioms<T extends IdiomRow>(rows: T[], typed: string): T[] {
  const q = plain(typed);
  if (!q) return rows;
  const all = q.split(" ");
  const big = all.filter((w) => !SMALL.has(w));
  const ask = big.length ? big : all;
  const has = (text: string) => ask.every((w) => ` ${text}`.includes(` ${w}`));
  const score = (r: T) => {
    const mt = plain(`${r.mt} ${r.also ?? ""}`).replace(/-/g, " ");
    if (mt.includes(q)) return 4;
    if (has(mt)) return 3;
    const en = plain(r.english ?? "");
    if (en && (en.includes(q) || has(en))) return 2;
    return has(plain(`${mt} ${en} ${r.meaning.join(" ")} ${r.literal} ${r.find}`)) ? 1 : 0;
  };
  return rows
    .map((r) => ({ r, n: score(r) }))
    .filter((x) => x.n)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.r);
}
