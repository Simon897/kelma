import formFirst from "../data/dizzjunarju/form-first.json";
import type { Reader } from "./reader";
import { readingLine, readings } from "./verb-meaning";
import { plainMeaning } from "./plain-meaning";

/**
 * The Dizzjunarju book: entries in Maltese alphabetical order, laid out on pages, and the
 * instant part of the search. No DOM in here; the component passes in a text-measuring function.
 *
 * Data: data/dizzjunarju/words.json, built by scripts/build-dizzjunarju.mjs.
 */

/** A kind of form shown under an entry, with the forms of that kind: ["pl", "kotba"]. */
export type ShownForms = [kind: string, forms: string];

/**
 * One row of words.json: [word, label, meaning, root, tier, number among same-spelt words (0 = none)],
 * then, for a noun or adjective that has them, its other forms to show, then 1 for an archaic word.
 */
export type WordRow = [string, string, string, string, number, number, ShownForms[]?, number?];

/** Printed after the part of speech of a word no longer in everyday use. */
export const ARCHAIC_LABEL = "ark.";

/** How each kind of form is labelled in an entry (Maltese abbreviations, like the part-of-speech labels). */
export const FORM_LABEL: Record<string, string> = { sing: "sing.", coll: "koll.", f: "f.", m: "m.", pl: "pl.", dual: "dual", comp: "komp." };

export interface Entry {
  w: string;
  /** part-of-speech label as printed: "n.m.", "v.", "aġġ." or "" */
  pos: string;
  gloss: string;
  root: string;
  tier: number;
  /** 1, 2, 3 for words spelt the same; 0 otherwise */
  hn: number;
  /** first letter of the Maltese alphabet ("għ" and "ie" are letters) */
  letter: string;
  /** sort key: one character per letter, in alphabet order */
  key: string;
  /** the word reduced to a-z, for matching what the reader types */
  n: string;
  /** each meaning, lower case, without brackets or a leading "to", "a", "an", "the" */
  ss: string[];
  /** row in words.json (the search vectors are indexed by it) */
  ri: number;
  /** other forms printed under the headword: plural, feminine, one of a collective... */
  forms: ShownForms[];
  /** no longer in everyday use: labelled "ark." */
  archaic: boolean;
  /** every other form of the word, reduced to a-z like `n`; empty until forms.json has loaded */
  fn: string[];
  /** the same forms as written, in step with `fn` */
  fw: string[];
  /** what each of those forms is (form-tags.json), in step with `fw`: "P1s.P2s", or "-" */
  ft?: string[];
  /** `n` and `fn` with each run of vowels as one mark (`vowelKey`), worked out the first time they're needed */
  vk?: string;
  fk?: string[];
  /** a special book's group heading, such as the root k-t-b in the roots book; consecutive entries share it */
  group?: string;
}

/** The Maltese alphabet, in order. */
export const ALPHABET = ["a", "b", "ċ", "d", "e", "f", "ġ", "g", "għ", "h", "ħ", "i", "ie", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "ż", "z"];

const plainVowels = (s: string) => s.replace(/à/g, "a").replace(/è/g, "e").replace(/ì/g, "i").replace(/ò/g, "o").replace(/ù/g, "u");

/** "Għajn" -> "ghajn": lets a reader type without Maltese letters. */
export function normalise(s: string): string {
  return plainVowels(String(s || "").toLowerCase())
    .replace(/ċ/g, "c")
    .replace(/ġ/g, "g")
    .replace(/ħ/g, "h")
    .replace(/ż/g, "z")
    .replace(/[^a-z]/g, "");
}

/** A word as letters of the Maltese alphabet: "għajn" -> għ, a, j, n. Apostrophes and hyphens are skipped. */
export function letters(word: string): string[] {
  const w = plainVowels(word.toLowerCase()).replace(/[^a-zċġħż]/g, "");
  const out: string[] = [];
  for (let i = 0; i < w.length; ) {
    const two = w.slice(i, i + 2);
    if (two === "għ" || two === "ie") {
      out.push(two);
      i += 2;
    } else {
      out.push(w[i]);
      i += 1;
    }
  }
  return out;
}

/** All entries, sorted as a Maltese dictionary sorts them. */
export function buildEntries(rows: WordRow[]): Entry[] {
  const ents = rows.map((r, ri): Entry => {
    const t = letters(r[0]);
    return {
      w: r[0],
      pos: r[1],
      gloss: r[2],
      root: r[3],
      tier: r[4],
      hn: r[5],
      letter: t[0] ?? "a",
      key: t.map((x) => String.fromCharCode(65 + Math.max(0, ALPHABET.indexOf(x)))).join(""),
      n: normalise(r[0]),
      ss: r[2]
        .toLowerCase()
        .replace(/\([^)]*\)/g, "")
        .split(";")
        .map((x) => x.replace(/\s+/g, " ").trim().replace(/^(to|a|an|the) /, ""))
        .filter(Boolean),
      ri,
      forms: r[6] ?? [],
      archaic: r[7] === 1,
      fn: [],
      fw: [],
    };
  });
  ents.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.w < b.w ? -1 : a.w > b.w ? 1 : a.hn - b.hn));
  return ents;
}

/* ---------- pages ---------- */

export type PageRow =
  | { kind: "opener"; letter: string }
  | { kind: "group"; label: string }
  | { kind: "entry"; i: number; lines: string[]; /** the whole meaning, when the lines had to cut it */ full: string; h: number };

export interface Page {
  /** "end" is the last page of the book: a picture, no entries */
  kind: "front" | "dict" | "blank" | "end";
  rows: PageRow[];
  /** guide word in the page's top corner */
  guide: string;
  num: string;
}

export interface Layout {
  pages: Page[];
  /** entry index -> page index */
  wordPage: number[];
  /** letter -> page its section opens on */
  letterPage: Record<string, number>;
  /** page index -> letter of its first entry */
  pageLetter: (string | null)[];
}

export interface PageSize {
  /** width a line of meaning can take, px */
  lineWidth: number;
  /** height available for rows on a page, px */
  rowsHeight: number;
  /** 2 for an open book (the last page is padded to a full spread), 1 for one page at a time */
  perView: 1 | 2;
  /** false: no big letter opening each section (a short book, such as a theme, packs its pages instead) */
  openers?: boolean;
}

export const HEAD_H = 24; // the headword line
export const FORMS_H = 19; // the line of other forms, where an entry has one
export const LINE_H = 21; // one line of meaning
export const ROW_GAP = 10;
export const OPENER_H = 100; // the big letter that opens a section
export const GROUP_H = 30; // a group heading in a special book (a root in the roots book)
export const MAX_LINES = 3;
/** A section never opens in the last part of a page: it needs room for itself and a few entries. */
const OPENER_ROOM = 275;

/** Breaks a meaning into lines no wider than `width`; past MAX_LINES the last line ends in "…". */
export function wrapMeaning(gloss: string, width: number, measure: (s: string) => number): { lines: string[]; full: string } {
  if (measure(gloss) <= width) return { lines: [gloss], full: "" };
  const out: string[] = [];
  let line = "";
  for (const word of gloss.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > width) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  if (out.length <= MAX_LINES) return { lines: out, full: "" };
  const trim = (s: string) => s.replace(/[\s;,.:(]+$/, "");
  let last = `${out[MAX_LINES - 1]} ${out[MAX_LINES]}`;
  while (last && measure(`${trim(last)}…`) > width) {
    const k = last.lastIndexOf(" ");
    last = k > 0 ? last.slice(0, k) : last.slice(0, -1);
  }
  return { lines: [...out.slice(0, MAX_LINES - 1), `${trim(last)}…`], full: gloss };
}

/** Lays the entries out on pages. Page 0 is the front page ("how to read an entry"); the last is the end page. */
export function paginate(ents: Entry[], size: PageSize, measure: (s: string) => number): Layout {
  const pages: Page[] = [{ kind: "front", rows: [], guide: "", num: "" }];
  const wordPage: number[] = [];
  const letterPage: Record<string, number> = {};
  let cur: Page | null = null;
  let used = size.rowsHeight;
  let last: string | null = null;
  let lastGroup: string | undefined;
  const newPage = () => {
    cur = { kind: "dict", rows: [], guide: "", num: "" };
    pages.push(cur);
    used = 0;
  };
  ents.forEach((e, i) => {
    if (e.letter !== last) {
      if (size.openers !== false) {
        if (size.rowsHeight - used < OPENER_ROOM) newPage();
        cur!.rows.push({ kind: "opener", letter: e.letter });
        used += OPENER_H + ROW_GAP;
        letterPage[e.letter] = pages.length - 1;
      } else letterPage[e.letter] = -1; // set below, once the entry has its page
      last = e.letter;
      lastGroup = undefined;
    }
    if (e.group && e.group !== lastGroup) {
      // a group heading keeps at least its first entry with it on the page
      if (used + GROUP_H + ROW_GAP + HEAD_H + LINE_H + ROW_GAP > size.rowsHeight) newPage();
      cur!.rows.push({ kind: "group", label: e.group });
      used += GROUP_H + ROW_GAP;
      lastGroup = e.group;
    }
    const wr = wrapMeaning(plainMeaning(e.gloss), size.lineWidth, measure);
    const h = HEAD_H + (e.forms.length ? FORMS_H : 0) + LINE_H * wr.lines.length;
    if (used + h + ROW_GAP > size.rowsHeight) {
      newPage();
      // a group that runs on to a new page gets its heading again there
      if (e.group) {
        cur!.rows.push({ kind: "group", label: e.group });
        used += GROUP_H + ROW_GAP;
      }
    }
    cur!.rows.push({ kind: "entry", i, lines: wr.lines, full: wr.full, h });
    used += h + ROW_GAP;
    wordPage[i] = pages.length - 1;
    if (letterPage[e.letter] === -1) letterPage[e.letter] = pages.length - 1;
  });
  // The book always closes on its end page. In an open book that is the last right-hand page, with a
  // blank one before it if the entries stop on a right-hand page.
  if (size.perView === 2 && pages.length % 2 === 0) pages.push({ kind: "blank", rows: [], guide: "", num: "" });
  pages.push({ kind: "end", rows: [], guide: "", num: "" });
  let letter: string | null = null;
  const pageLetter = pages.map((p, idx) => {
    const es = p.rows.filter((r): r is Extract<PageRow, { kind: "entry" }> => r.kind === "entry");
    if (p.kind === "dict") {
      p.num = String(idx);
      // An open book puts the first word top-left and the last word top-right.
      const lastWord = size.perView === 2 && idx % 2 === 1;
      const g = es.length ? ents[(lastWord ? es[es.length - 1] : es[0]).i] : null;
      p.guide = g ? (g.group ?? g.w) : "";
    }
    // Pages after the last entry stay under the last letter, so its tab stays lit to the end.
    if (es.length) letter = ents[es[0].i].letter;
    return letter;
  });
  return { pages, wordPage, letterPage, pageLetter };
}

/* ---------- search: the instant part ---------- */

export interface ExactResult {
  /** what was typed, lower case and trimmed */
  raw: string;
  /** best matches first, as entry indexes */
  hits: number[];
  /** the query is itself a Maltese headword, or a form of one */
  isMaltese: boolean;
  /** the best hit matched as a Maltese word (or the start of one), not through its English meaning */
  malteseTop: boolean;
  /** for a hit found through another form of the word: entry index -> the form that matched ("kotba" for ktieb) */
  via: Record<number, string>;
  /**
   * the hits that are the Maltese word typed, in order: its headwords (or another spelling of them), or
   * if it is no headword, the entries it is a form of
   */
  same?: number[];
  /** what the verb form that was typed means, by entry index (searchBook only) */
  means?: Record<number, string>;
  /** an English meaning matched the query exactly or as a whole word ("dog" in "a dog") */
  meaning?: boolean;
  /**
   * only when nothing else was found: up to three entries spelt with the same consonants and other vowels,
   * fewest vowel changes first (rumużulji -> rimiżolja), for a "Did you mean" line
   */
  vowel?: number[];
}

/**
 * The same word with or without the i a Maltese word takes in front of two consonants: issikka and
 * ssikka, ilsien and lsien (normalised spellings in, normalised spelling out), or "" when there's none.
 */
export function otherISpelling(n: string): string {
  const twoConsonants = (w: string) => w.length > 2 && !/[aeiou]/.test(w[0]) && !/[aeiou]/.test(w[1]);
  if (n.startsWith("i") && twoConsonants(n.slice(1))) return n.slice(1);
  if (twoConsonants(n)) return "i" + n;
  return "";
}

/**
 * A verb's i or j in front: Maltese writes irid, isir, ifisser after a consonant or at the start of a
 * sentence, and jrid, jsir, jfisser after a vowel; Ġabra lists only the j. Normalised spellings in and out,
 * or "" when there's none.
 */
export function otherJSpelling(n: string): string {
  if (n.length > 2 && n[0] === "i" && !/[aeiouj]/.test(n[1])) return "j" + n.slice(1);
  if (n.length > 2 && n[0] === "j" && !/[aeiou]/.test(n[1])) return "i" + n.slice(1);
  return "";
}

// the article, alone or joined to a preposition (il-, l-, iċ-, tal-, mill-, fit-, għall-, bl- ...), and a
// short word joined with an apostrophe (b'mod, f'dan, m'għandux, x'inhu, s'issa)
const CONSONANTS = ["l", "ċ", "d", "n", "r", "s", "t", "x", "ż", "z"];
const ARTICLES = new Set(["bl", "fl", "mill", "lill", "għall", ...CONSONANTS, ...CONSONANTS.map((c) => "i" + c)]);
for (const p of ["ta", "mi", "fi", "bi", "ma", "sa", "li", "għa", "ġo", "ka"]) for (const c of CONSONANTS) ARTICLES.add(p + c);
const JOINED = /^(?:b|f|m|s|x|t|l|ġ|k)['’‘](?=\p{L})/u;

// pronoun endings (wiċċu "his face", qalli "he told me", magħhom "with them"), normalised, longest first
const ENDINGS = ["hielhom", "hielha", "hielu", "ilhom", "ilha", "ilna", "ilkom", "lhom", "lha", "lna", "lkom", "hom", "kom", "lu", "li", "ha", "na", "ni", "ek", "u", "i", "k", "h"];

/**
 * The word without a pronoun ending, as normalised headwords it may be: wicciu -> wicc, qalli -> qal,
 * hiltu -> hila (a final a becomes t before an ending: ħila, ħiltu; ħajja, ħajjitha). Stems of three
 * letters or more only.
 */
export function withoutEnding(n: string): string[] {
  const out: string[] = [];
  for (const e of ENDINGS) {
    if (!n.endsWith(e) || n.length - e.length < 3) continue;
    const base = n.slice(0, -e.length);
    out.push(base);
    if (base === "magh" || base === "miegh") out.push("ma"); // ma' "with": miegħu, magħha, magħhom
    if (base.endsWith("it")) out.push(base.slice(0, -2) + "a");
    else if (base.endsWith("t")) out.push(base.slice(0, -1) + "a");
  }
  return out;
}

/**
 * The word as a reader may copy or type it, without its article or a short word joined to it: "il-kelb",
 * also typed with a space ("il kelb", "tad dar"), and "b'mod" or "b' mod".
 */
export function withoutArticle(raw: string): string {
  let w = raw.replace(/^(\S+?)(['’‘]?) (\S+)$/, (m, a: string, q: string, b: string) =>
    q && JOINED.test(a + q + b) ? a + q + b : !q && ARTICLES.has(a) ? a + "-" + b : m);
  w = w.replace(JOINED, "");
  const k = w.indexOf("-");
  const art = w.slice(0, k);
  // the article takes on the word's first letter (ix-xemx, tad-dar), so x-ray and t-shirt stay as they are
  // (nor does an article typed on its own, tal- or fil-, which has an entry)
  if (k > 0 && k < w.length - 1 && ARTICLES.has(art) && (art.endsWith("l") || w[k + 1] === art[art.length - 1])) w = w.slice(k + 1);
  return w.replace(JOINED, "");
}

/**
 * Maltese headwords and English meanings at once. A reader typing "dog" wants kelb before
 * dogmatiku, so a meaning that is exactly the query outranks a headword that merely starts with it.
 * Between equals, the more common word (lower tier) comes first.
 *
 * Other forms count too, once forms.json has loaded: "kotba" finds ktieb, "bebbuxu" finds bebbux,
 * "jikteb" finds kiteb. A form typed in full ranks just under the headword itself.
 *
 * The i in front of two consonants is optional both ways: "ssikka" finds issikka and "ilsien" finds
 * lsien, just under an exact match; so is a verb's i or j ("irid" finds ried through its form jrid).
 * A word copied from a text with its article or a joined short word ("il-kelb", "tal-belt", "b'mod")
 * is looked up without it.
 */
/** data/dizzjunarju/form-first.json by the word as search compares it (ħadra -> hadra). The games use the list too. */
const FORM_FIRST = new Map(Object.entries(formFirst as Record<string, string>).map(([w, h]) => [normalise(w), h]));

/** Misspellings are looked for from this many letters (shorter words are a letter away from too many others). */
const FUZZY_MIN = 4;
/** A word one letter away scores this, two letters 12 less: under a word's beginning, above a meaning containing the query. */
const FUZZY_SCORE = 40;

/**
 * Letters to add, drop, change or swap with a neighbour to turn a into b, or max + 1 once it is more than max.
 * Doubled letters are the usual slip in Maltese (karretun for karrettun), and each is one step.
 */
export function editDistance(a: string, b: string, max: number): number {
  const n = b.length;
  if (Math.abs(a.length - n) > max) return max + 1;
  if (n + 1 > ROW) return max + 1;
  // three rows reused across calls: search runs this on every word at each keystroke
  let prev2 = rowC, prev = rowA, cur = rowB;
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    let low = i;
    const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const bj = b.charCodeAt(j - 1);
      let v = prev[j - 1] + (ai === bj ? 0 : 1);
      if (prev[j] + 1 < v) v = prev[j] + 1;
      if (cur[j - 1] + 1 < v) v = cur[j - 1] + 1;
      if (i > 1 && j > 1 && ai === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === bj && prev2[j - 2] + 1 < v) v = prev2[j - 2] + 1;
      cur[j] = v;
      if (v < low) low = v;
    }
    if (low > max) return max + 1;
    const t = prev2;
    prev2 = prev;
    prev = cur;
    cur = t;
  }
  return Math.min(prev[n], max + 1);
}
const ROW = 64;
const rowA = new Int32Array(ROW), rowB = new Int32Array(ROW), rowC = new Int32Array(ROW);

export function searchExact(ents: Entry[], query: string, limit = 5): ExactResult {
  const raw = String(query || "").toLowerCase().replace(/\s+/g, " ").trim();
  const word = withoutArticle(raw);
  const single = !word.includes(" ");
  const nq = normalise(single ? word : raw);
  if (!nq) return { raw, hits: [], isMaltese: false, malteseTop: false, via: {} };
  const alt = otherISpelling(nq) || otherJSpelling(nq);
  const stems = new Set(single ? withoutEnding(nq) : []);
  // a word whose everyday reading is a form of another headword (ħadra is "green", aħdar, far more often
  // than "a wedding party"): that headword goes first, the one spelt the same second
  const firstOf = single ? FORM_FIRST.get(nq) : undefined;
  const eq = raw.replace(/^(to|a|an|the) /, "");
  const words = (s: string) => s.split(" ").length;
  const wholeWord = (s: string) => {
    const k = s.indexOf(eq);
    return k >= 0 && !/[a-z]/.test(s.charAt(k - 1)) && !/[a-z]/.test(s.charAt(k + eq.length));
  };
  const scored: [score: number, entry: number, maltese: boolean, same: number][] = [];
  const via: Record<number, string> = {};
  let isMaltese = false;
  let meaning = false;
  ents.forEach((e, i) => {
    let sc = 0;
    if (e.n === nq) {
      sc = e.w.toLowerCase() === raw ? 205 : 200; // ta' typed with its apostrophe is ta', not ta "to give"
      isMaltese = true;
    } else if (alt && e.n === alt) {
      sc = 195;
      isMaltese = true;
    } else if (e.n.startsWith(nq)) sc = 90 - 2 * (e.n.length - nq.length);
    else if (nq.length > 2 && e.n.includes(nq)) sc = 25;
    if (sc < 150) {
      // another form of the word: typed in full, or (from four letters) its beginning
      let best = 0;
      let found = "";
      for (let k = 0; k < e.fn.length; k++) {
        const f = e.fn[k];
        const v = f === nq ? 150 : alt && f === alt ? 145 : nq.length > 3 && f.startsWith(nq) ? 70 - 2 * (f.length - nq.length) : 0;
        if (v > best) {
          best = v;
          found = e.fw[k];
        }
      }
      if (best > sc) {
        sc = best;
        via[i] = found;
        if (best >= 145) isMaltese = true;
      }
      // the word with a pronoun ending: its headword goes before a form spelt the same (wiċċu is "his
      // face" far more often than "grimace!", a form of wiċċeċ)
      if (sc < 152 && stems.has(e.n)) {
        sc = e.w === "ma'" ? 153 : 152; // miegħu is ma' "with", not ma "not"
        via[i] = raw;
        isMaltese = true;
      }
    }
    if (firstOf === e.w && e.fn.includes(nq)) {
      sc = 210; // above a headword typed exactly (205)
      via[i] = e.fw[e.fn.indexOf(nq)];
      isMaltese = true;
    }
    let maltese = sc > 0;
    if (eq.length > 1) {
      e.ss.forEach((s, k) => {
        let v = 0;
        if (s === eq) v = 100 - 4 * k;
        else if (wholeWord(s)) v = 62 - 4 * k - 2 * Math.max(0, words(s) - words(eq));
        if (v > 0) meaning = true;
        else if (eq.length > 2 && ` ${s}`.includes(` ${eq}`)) v = 30 - 4 * k;
        if (v > sc) {
          sc = v;
          maltese = false;
          delete via[i];
        }
      });
    }
    if (sc > 0) scored.push([sc - 1.5 * e.tier, i, maltese, !maltese ? 0 : sc >= 195 ? 2 : sc >= 145 ? 1 : 0]);
  });
  // nothing Maltese typed in full: words a letter or two away, for a misspelling ("karretun" finds
  // karrettun). They rank below any real match, and don't count as Maltese, so related words still come.
  if (!isMaltese && single && nq.length >= FUZZY_MIN) {
    const max = nq.length >= 7 ? 2 : 1;
    const seen = new Set(scored.map((x) => x[1]));
    ents.forEach((e, i) => {
      if (seen.has(i)) return;
      let d = editDistance(nq, e.n, max);
      let found = "";
      for (let k = 0; k < e.fn.length && d > 1; k++) {
        const fd = editDistance(nq, e.fn[k], max);
        if (fd < d) {
          d = fd;
          found = e.fw[k];
        }
      }
      if (d > max) return;
      if (found) via[i] = found;
      scored.push([FUZZY_SCORE - 12 * (d - 1) - 1.5 * e.tier, i, false, 0]);
    });
  }
  scored.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  // still nothing: the same consonants with other vowels, as a word is said in one village or another
  // (rumużulji for rimiżolji). Only offered, under "Did you mean", never counted as found.
  const vowel = !scored.length && single && nq.length >= FUZZY_MIN ? otherVowels(ents, nq, via) : [];
  const hits = scored.slice(0, limit);
  const level = Math.max(0, ...hits.map((x) => x[3]));
  const same = level ? hits.filter((x) => x[3] === level).map((x) => x[1]) : [];
  return { raw, hits: hits.map((x) => x[1]), isMaltese, malteseTop: scored.length > 0 && scored[0][2], via, meaning, same, ...(vowel.length ? { vowel } : {}) };
}

/** A spelling with each run of vowels as one mark: rimizolji and rumuzulji are both "r.m.z.lj.". */
export const vowelKey = (n: string) => n.replace(/[aeiou]+/g, ".");
/** Suggestions offered for a search that found nothing. */
const VOWEL_MAX = 3;

/**
 * Entries with a spelling (headword or form) that has the query's consonants and other vowels, fewest
 * letter changes first, then the more common. Sets `via` for one found through a form. Measured on
 * 2026-12-20: for words with 1 to 3 vowels changed the right one is in the three for 98-99% and first for
 * 79-90%; Ġabra's own vowel variants 83% and 70%.
 */
function otherVowels(ents: Entry[], nq: string, via: Record<number, string>): number[] {
  const key = vowelKey(nq);
  const found: [changes: number, tier: number, entry: number, form: string][] = [];
  ents.forEach((e, i) => {
    e.vk ??= vowelKey(e.n);
    let best = e.vk === key && e.n !== nq ? editDistance(nq, e.n, 9) : 99;
    let form = "";
    if (e.fn.length) {
      e.fk ??= e.fn.map(vowelKey);
      for (let k = 0; k < e.fk.length; k++) {
        if (e.fk[k] !== key || e.fn[k] === nq) continue;
        const d = editDistance(nq, e.fn[k], 9);
        if (d < best) {
          best = d;
          form = e.fw[k];
        }
      }
    }
    if (best < 99) found.push([best, e.tier, i, form]);
  });
  found.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  return found.slice(0, VOWEL_MAX).map(([, , i, form]) => {
    if (form) via[i] = form;
    return i;
  });
}

/**
 * The model-based related search only makes sense for English: the model doesn't know Maltese. So not when
 * the query is a Maltese word, or its best match is the start of one ("bebbuxi", on the way to bebbuxiet).
 * A Maltese word typed in full gets its related words from its own meanings instead (`same`, loadNear).
 */
export function wantsRelated(r: ExactResult): boolean {
  if (r.vowel?.length) return false; // "Did you mean" instead
  return r.raw.length >= 3 && !r.isMaltese && !r.malteseTop && !/[ċġħż]/.test(r.raw);
}

/** Gives each entry its searchable forms. `rows` is forms.json: one space-separated string per row of words.json. */
export function attachForms(ents: Entry[], rows: string[], tags?: string[]): void {
  for (const e of ents) {
    if (tags) e.ft = tags[e.ri] ? tags[e.ri].split(" ") : [];
    e.fw = rows[e.ri] ? rows[e.ri].split(" ") : [];
    e.fn = e.fw.map(normalise);
    e.fk = undefined;
  }
}

/** A verb's headword is itself a form: "he wrote", and also the order, where forms.json lists no other for one person (ħallas "pay!"). */
function headTags(ft: string[]): string[] {
  const all = ft.join(".").split(".");
  if (!all.includes("P3sf") && !all.includes("P3p")) return [];
  return all.includes("M2p") && !all.includes("M2s") ? ["P3sm", "M2s"] : ["P3sm"];
}

/**
 * What was typed means, for a verb found through it: “I wrote” or “you wrote” (one person), for ktibt under kiteb.
 * "" for any other word, for a misspelling, and for a form whose person isn't known.
 */
export function explainForm(e: Entry, typed: string): string {
  if (e.pos !== "v." || !e.ft) return "";
  const word = withoutArticle(typed.toLowerCase().trim());
  const nq = normalise(word);
  const alt = otherJSpelling(nq);
  const as = (same: (w: string, n: string) => boolean) => [
    ...(same(e.w.toLowerCase(), e.n) ? headTags(e.ft!) : []),
    ...e.fw.flatMap((f, k) => (e.ft![k] && e.ft![k] !== "-" && same(f, e.fn[k]) ? e.ft![k].split(".") : [])),
  ];
  // as typed; without its Maltese letters; with the other of i and j in front (irid, jrid)
  for (const same of [(w: string) => w === word, (_: string, n: string) => n === nq, (_: string, n: string) => !!alt && n === alt]) {
    const tags = as(same);
    if (tags.length) return readingLine(readings(e.gloss, [...new Set(tags)]));
  }
  return "";
}

/** Reads a verb's endings; set once forms.json has loaded, and built when first needed, or when the browser is idle. */
let endings: (() => Reader) | null = null;
export function setEndings(make: () => Reader): void {
  let made: Reader | undefined;
  endings = () => (made ??= make());
}

/**
 * searchExact, with what a verb form means, and verb forms with an ending (ktibtlu “I wrote to/for him”, jridhiex): those go
 * first, as the word that was typed. A word that is anything itself is left as it is.
 */
export function searchBook(ents: Entry[], query: string, limit = 5): ExactResult {
  let r = searchExact(ents, query, limit);
  const means: Record<number, string> = {};
  for (const i of r.hits) {
    const m = explainForm(ents[i], r.raw);
    if (m) means[i] = m;
  }
  const word = withoutArticle(/^ma \S+x$/.test(r.raw) ? r.raw.slice(3) : r.raw);
  // "talk" and "make" are English, not verbs with an ending
  if (endings && !r.meaning && !Object.keys(means).length && !/[ -]/.test(word) && word.length > 3) {
    const found = endings().endings(word);
    for (const ri of new Set(found.map((h) => h.i))) {
      const i = ents.findIndex((e) => e.ri === ri);
      if (i < 0) continue;
      const all = found.filter((h) => h.i === ri).flatMap((h) => readings(ents[i].gloss, h.head && !h.tags.length ? ["P3sm"] : h.tags, h.parts));
      const line = readingLine(all.filter((x, k) => all.findIndex((y) => y.text === x.text && y.note === x.note) === k));
      if (!line) continue;
      means[i] = line;
      r = { ...r, hits: r.isMaltese ? [i, ...r.hits.filter((x) => x !== i)].slice(0, limit) : [i] /* the rest were misspellings of it */, via: { ...r.via, [i]: word }, isMaltese: true, malteseTop: true, same: [i], vowel: undefined };
      break;
    }
  }
  return { ...r, means };
}

let formsPromise: Promise<void> | null = null;
/** forms.json (~390 KB) loads after the entries; until then only headwords and meanings are searched. */
export function loadForms(ents: Entry[]): Promise<void> {
  formsPromise ??= Promise.all([import("../data/dizzjunarju/forms.json"), import("../data/dizzjunarju/form-tags.json"), import("../data/dizzjunarju/words.json"), import("./reader")]).then(([m, t, w, { Reader }]) => {
    const [forms, tags] = [(m.default ?? m) as string[], (t.default ?? t) as string[]];
    attachForms(ents, forms, tags);
    setEndings(() => new Reader((w.default ?? w) as unknown as WordRow[], forms, tags, formFirst));
    if (typeof requestIdleCallback === "function") requestIdleCallback(() => endings?.());
  }).catch((e) => {
    formsPromise = null; // a lost connection: the next search tries again
    throw e;
  });
  return formsPromise;
}

let promise: Promise<Entry[]> | null = null;
/** words.json (~600 KB) loads as its own chunk, after first paint. */
export function loadEntries(): Promise<Entry[]> {
  promise ??= import("../data/dizzjunarju/words.json").then((m) => buildEntries((m.default ?? m) as WordRow[])).catch((e) => {
    promise = null; // a lost connection: the next search tries again
    throw e;
  });
  return promise;
}
