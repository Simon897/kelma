/**
 * Build-time side of the games' links to word pages (lib/game-links.ts): which dictionary entry each
 * game word is, worked out from the whole book, to check the links (scripts/validate-data.mjs) and to
 * write the entry numbers the links carry (scripts/build-game-links.mjs → data/game-links/<game>.json).
 * Pure and dependency-free, so the scripts and tests share it.
 */
import type { LinkNumbers } from "./game-links.ts";

/** A word a game shows and links to its page: where it is, the word, and the meaning shown with it. */
export interface LinkedWord {
  where: string;
  word: string;
  gloss: string;
}

/** words.json's rows: [spelling, label, meaning, root, tier, number among words spelt the same (0 = none), …]. */
export type BookRow = readonly [string, string, string, string, number, number, ...unknown[]];

export interface BookIndex {
  rows: readonly BookRow[];
  /** rows by spelling in capitals (Malti and malti together) */
  heads: Map<string, number[]>;
  /** rows by each of their other forms (forms.json), in capitals */
  formOf: Map<string, number[]>;
  /** rows by exact spelling */
  spelt: Map<string, number[]>;
}

const up = (s: string) => s.toLocaleUpperCase("mt");
const parts = (s: string) => s.split(";").map((x) => x.trim().toLowerCase()).filter(Boolean);
const push = (m: Map<string, number[]>, k: string, i: number) => {
  const list = m.get(k);
  if (list) list.push(i);
  else m.set(k, [i]);
};

/** `forms` is forms.json: each row's other forms, space-separated, row for row with words.json. */
export function bookIndex(rows: readonly BookRow[], forms: readonly string[]): BookIndex {
  const ix: BookIndex = { rows, heads: new Map(), formOf: new Map(), spelt: new Map() };
  rows.forEach((r, i) => {
    push(ix.heads, up(r[0]), i);
    push(ix.spelt, r[0], i);
    for (const f of (forms[i] ?? "").split(" ")) if (f) push(ix.formOf, up(f), i);
  });
  return ix;
}

/**
 * The spelling a game word stands for: the headwords spelt like it (capitals aside), or failing that the
 * headwords that list it as a form; among several, the one whose meanings share most with the meaning
 * the game shows. `best` is null when there is none, or when the meaning can't tell them apart.
 */
export function referenceSpelling(ix: BookIndex, word: string, gloss: string): { best: string | null; spellings: string[] } {
  const found = ix.heads.get(up(word)) ?? ix.formOf.get(up(word)) ?? [];
  const spellings = [...new Set(found.map((i) => ix.rows[i][0]))];
  const shown = parts(gloss);
  const score = (s: string) => Math.max(...found.filter((i) => ix.rows[i][0] === s).map((i) => parts(ix.rows[i][2]).filter((p) => shown.includes(p)).length));
  const ranked = spellings.map((s) => [s, score(s)] as const).sort((a, b) => b[1] - a[1]);
  const best = ranked.length === 1 || (ranked.length > 1 && ranked[0][1] > ranked[1][1]) ? ranked[0][0] : null;
  return { best, spellings };
}

/**
 * The entry number (words.json's hn) a link to `spelling` should carry: the spelling's own number when
 * the book has one entry spelt so (Nofsinhar is 1, as nofsinhar is 2); among several entries spelt the
 * same, the only one whose meaning holds every meaning the game shows; otherwise 0, the spelling's page,
 * which lists them all (the game's meaning mixes them, or fits more than one).
 */
export function entryNumber(ix: BookIndex, spelling: string, gloss: string): number {
  const rows = (ix.spelt.get(spelling) ?? []).map((i) => ix.rows[i]);
  if (rows.length === 1) return rows[0][5];
  const shown = parts(gloss);
  if (!shown.length) return 0;
  const fits = rows.filter((r) => {
    const own = parts(r[2]);
    return shown.every((p) => own.includes(p));
  });
  return fits.length === 1 ? fits[0][5] : 0;
}

/** The key a game meaning is looked up by in a numbers table: its first meaning (lib/game-links.ts). */
export const firstMeaning = (gloss: string) => gloss.split(";")[0].trim();

/**
 * The numbers table for one game's words: word (in capitals) → its entry number, or, when it differs
 * with the meaning, first meaning → number (the whole meaning where first meanings clash). Words whose
 * links carry no number are left out.
 */
export function linkNumbers(words: readonly LinkedWord[], ix: BookIndex, resolve: (word: string, gloss: string) => string | null): LinkNumbers {
  const byWord = new Map<string, Map<string, number>>();
  for (const { word, gloss } of words) {
    const s = resolve(word, gloss);
    if (s === null) continue;
    const key = up(word);
    const m = byWord.get(key) ?? byWord.set(key, new Map()).get(key)!;
    m.set(gloss, entryNumber(ix, s, gloss));
  }
  const out: Record<string, number | Record<string, number>> = {};
  for (const key of [...byWord.keys()].sort()) {
    const m = byWord.get(key)!;
    const ns = new Set(m.values());
    if (ns.size === 1) {
      const [n] = ns;
      if (n) out[key] = n;
      continue;
    }
    // by first meaning, unless two meanings with different numbers share one
    const first = new Map<string, Set<number>>();
    for (const [g, n] of m) first.set(firstMeaning(g), (first.get(firstMeaning(g)) ?? new Set()).add(n));
    const table: Record<string, number> = {};
    for (const [g, n] of m) {
      const k = first.get(firstMeaning(g))!.size === 1 ? firstMeaning(g) : g;
      if (n) table[k] = n;
    }
    out[key] = table;
  }
  return out;
}

/**
 * Every word a game links must lead to the right dictionary word (2026-12-20). The link's spelling
 * (lib/game-links.ts) must match referenceSpelling; where the meaning can't tell the words apart,
 * OWN_SPELLINGS must say which (one of them), and a word not linked must be listed there as null.
 * Then the number the link carries (`numbers`, data/game-links/<game>.json) must be entryNumber's.
 */
export function validateGameLinks(
  words: readonly LinkedWord[],
  ix: BookIndex,
  resolve: (word: string, gloss: string) => string | null,
  own: Readonly<Record<string, unknown>>,
  number: (word: string, gloss: string) => number,
): string[] {
  const errors: string[] = [];
  const reported = new Set<string>();
  for (const { where, word, gloss } of words) {
    const key = up(word);
    const linked = resolve(word, gloss);
    let error = "";
    if (linked === null) {
      if (own[key] !== null) error = `${word} is not linked; list it in lib/game-links.ts as null if that's meant`;
    } else {
      const { best, spellings } = referenceSpelling(ix, word, gloss);
      if (!spellings.length) error = `${word} is neither a headword nor a form in the Dizzjunarju`;
      else if (best !== null && linked !== best) error = `${word} links to "${linked}", but the dictionary's word for it is "${best}": add ${key}: "${best}" to lib/game-links.ts`;
      else if (best === null && !(spellings.includes(linked) && key in own)) error = `${word} could be any of ${spellings.join(", ")}: say which in lib/game-links.ts`;
      else if (number(word, gloss) !== entryNumber(ix, linked, gloss)) error = `${word} ("${gloss}") links to entry ${number(word, gloss)} of ${linked}, not ${entryNumber(ix, linked, gloss)}: run node scripts/build-game-links.mjs`;
    }
    if (error && !reported.has(error)) {
      reported.add(error);
      errors.push(`${where}: ${error}`);
    }
  }
  return errors;
}
