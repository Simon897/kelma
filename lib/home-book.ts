/**
 * What the home page's pop-up book (components/popup) shows of a word. Used at build time for the word of the
 * day and in the browser for every other word, so both follow the same rules.
 */
import type { Entry } from "./dizzjunarju-book";
import type { Sensitive } from "./sensitive-words";

/** A word a reader can go to: its spelling and its number among words spelt the same (0 = the only one). */
export type WordKey = [w: string, hn: number];

export interface HomeWord {
  w: string;
  hn: number;
  pos: string;
  meanings: string[];
  forms: [kind: string, forms: string][];
  root: string;
  /** a verb form the reader typed, and what it means: ktibt, “I wrote” or “you wrote” (one person) */
  typed?: { form: string; means: string };
  /** the other words from the same root */
  family: WordKey[];
  /** for a word with no family: words close to it in meaning */
  related: WordKey[];
}

/** data/dizzjunarju/related.json, made by scripts/build-dizzjunarju-home.mjs: rows of words.json, in base 36. */
export type RelatedFile = { check: string; rows: string[] };

export interface HomeBook {
  entries: Entry[];
  byRoot: Map<string, Entry[]>;
  byRow: Entry[];
  rule: Sensitive;
  related: RelatedFile | null;
}

/** How many of a root's other words, or of the related words, are listed. */
const FAMILY = 7;

export function homeBook(entries: Entry[], rule: Sensitive, related: RelatedFile | null): HomeBook {
  const byRoot = new Map<string, Entry[]>();
  const byRow: Entry[] = [];
  for (const e of entries) {
    byRow[e.ri] = e;
    if (!e.root) continue;
    const list = byRoot.get(e.root);
    if (list) list.push(e);
    else byRoot.set(e.root, [e]);
  }
  return { entries, byRoot, byRow, rule, related: related?.rows.length === entries.length ? related : null };
}

/** Up to seven others from the root, the commonest first, one of each spelling, never a sensitive word. */
function familyOf(e: Entry, { byRoot, rule }: HomeBook): WordKey[] {
  const seen = new Set([e.w]);
  return (e.root ? (byRoot.get(e.root) ?? []) : [])
    .toSorted((a, b) => a.tier - b.tier)
    .filter((o) => !rule.never(o.w) && !seen.has(o.w) && seen.add(o.w))
    .slice(0, FAMILY)
    .map((o) => [o.w, o.hn]);
}

function relatedTo(e: Entry, { byRow, rule, related }: HomeBook): WordKey[] {
  const rows = related?.rows[e.ri];
  if (!rows) return [];
  return rows
    .split(" ")
    .map((r) => byRow[parseInt(r, 36)])
    .filter((o) => o && !rule.never(o.w))
    .map((o) => [o.w, o.hn]);
}

/** `asked`: the reader searched for it, so its meaning is whole; otherwise it is shown without its sensitive senses. */
export function homeWord(e: Entry, book: HomeBook, asked = false): HomeWord {
  const gloss = asked ? e.gloss : book.rule.clean(e.w, e.gloss);
  const family = familyOf(e, book);
  return {
    w: e.w,
    hn: e.hn,
    pos: e.pos,
    meanings: gloss.split(/;\s*/).filter(Boolean),
    forms: e.forms,
    root: e.root,
    family,
    related: family.length ? [] : relatedTo(e, book),
  };
}

export const entryAt = ({ entries }: HomeBook, [w, hn]: WordKey) => entries.find((e) => e.w === w && e.hn === hn);

/** The words that follow when the reader taps this one: its family or, where it has none, the words like it. */
export const wordsAfter = ({ family, related }: HomeWord, book: HomeBook): HomeWord[] =>
  (family.length ? family : related).flatMap((key) => {
    const e = entryAt(book, key);
    return e ? [homeWord(e, book)] : [];
  });

/** The entry of the word of the day: of words spelt the same without a number, the one with that meaning. */
export function dayEntry({ entries }: HomeBook, link: readonly [string, number] | null, gloss: string): Entry | undefined {
  if (!link) return;
  const same = entries.filter((e) => e.w === link[0] && (!link[1] || e.hn === link[1]));
  return same.find((e) => e.gloss === gloss) ?? same.find((e) => e.gloss.split(/;\s*/)[0] === gloss.split(/;\s*/)[0]) ?? same[0];
}
