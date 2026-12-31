/**
 * The data for the Dizzjunarju's word pages, /dizzjunarju/<word> (docs/claude/dizzjunarju.md, "Word pages").
 * Read at build time only, never in the browser: each page gets only its own word's data.
 *
 * Built for ~12,000 pages: everything is indexed once per build process (entries, families, meanings,
 * addresses, the related-words vectors), and each page's data is worked out once and kept, since a page's
 * metadata and its body ask for the same word.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import words from "../data/dizzjunarju/words.json";
import formRows from "../data/dizzjunarju/forms.json";
import englishPages from "../data/source/english-pages.json";
import englishLists from "../data/source/english-answers.json";
import added from "../data/source/dizzjunarju-added.json";
import moved from "../data/source/moved-addresses.json";
import review from "../data/source/dizzjunarju-review.json";
import sensitiveWords from "../data/source/sensitive-words.json";
import { attachForms, buildEntries, type Entry, type WordRow } from "./dizzjunarju-book";
import { nearRows, parseVectors, type Vectors } from "./dizzjunarju-related";
import { maltaDateParts } from "./day-index";
import { getEntry } from "./answers";
import { englishAnswers } from "./english-answers";
import { gameDaysFor, type GameDay } from "./game-days";
import { sensitive } from "./sensitive-words";
import { wordSlug } from "./word-href";
import { answerTitle, posName, spellingTitle, wordTitle } from "./word-seo";

/* ---------- what a page gets ---------- */

/** Another word, as a page lists it: [word, number among words spelt the same (0 = none), part of speech, first meaning]. */
export type WordRef = [w: string, hn: number, pos: string, meaning: string];
/** A kind of form ("pl", "f", "comp", … or "other") and its forms. */
export type FormGroup = [kind: string, forms: string[]];
/** One person of a verb: [who ("p1 sg" … "p3 pl"), past, present, imperative, future]. A missing form is ""; only kellu has a future of its own. */
export type VerbRow = [who: string, perf: string, impf: string, imp: string, fut: string];
/**
 * A game day, compact: [game, number or 0 when the game has none, Malta date YYYY-MM-DD], and for Kelma
 * the answer as the game spelt it (KITBA; it can differ from the page's word: ĦUT counts for ħuta).
 */
export type Day = [game: GameDay["game"], number: number, date: string, answer?: string];

export type WordPageData = {
  /** the page's title, unique across the word pages (lib/word-seo.ts) */
  title: string;
  w: string;
  hn: number;
  pos: string;
  /** level, 1 (an everyday word) to 5 (a rare word), as the book shows it; 0 if none */
  tier: number;
  /** the English word it answers on its own, for "Water in Maltese is ilma"; null for most words */
  english: string | null;
  /** the English words with several answers that it is one of: [word, how many answers], for links to their pages */
  oneOf: [en: string, answers: number][];
  meanings: string[];
  /** Ġabra's example sentences, by index into `meanings` */
  examples: [meaning: number, text: string][];
  /** the forms the book prints, then the other forms the search knows, each kind once */
  forms: FormGroup[];
  root: string;
  archaic: boolean;
  /** the meaning was written by hand (data/source/dizzjunarju-added.json), not taken from Ġabra */
  handWritten: boolean;
  /** an English loan ("origin": "en" in dizzjunarju-added.json) */
  fromEnglish: boolean;
  /** Ġabra's pronunciation */
  phonetic: string;
  /** a verbal noun's verb */
  verbOf: [w: string, hn: number] | null;
  /** the verb's table: its own, or, for a verbal noun, its verb's */
  verb: VerbRow[];
  /** every word from the same root, in book order, this one included (empty when it is alone) */
  family: WordRef[];
  /** other words with one of this word's meanings, word for word (family left out) */
  sameMeaning: WordRef[];
  /** the closest meanings by the book's related-words vectors (family and sameMeaning left out), up to 6 */
  near: WordRef[];
  prev: [w: string, hn: number] | null;
  next: [w: string, hn: number] | null;
  /** for one of the words spelt the same: all of them, by number (this one included) */
  homographs: [w: string, hn: number][];
  /** for one of the words spelt the same: the address part of their spelling's page (its canonical one) */
  spelling: string | null;
  /** past days in the games, oldest first */
  days: Day[];
};

/** The page of a spelling shared by several words (għajn: għajn¹ "spring", għajn² "eye"). */
export type SpellingPageData = {
  title: string;
  /** the spelling, as this page's address has it */
  w: string;
  /** the words, by number: [word, number, part of speech, all its meanings] */
  words: [w: string, hn: number, pos: string, meanings: string][];
  days: Day[];
  /**
   * The address part of the page search engines should use. Spellings that differ only by capitals
   * (Ingliż, ingliż) list the same words (their numbers run across both), so both pages exist, for
   * links, and the other points to the lowercase one.
   */
  canonical: string;
};

/* ---------- the index, built once ---------- */

/** Extras from Ġabra, per page address (data/dizzjunarju/word-pages.json, scripts/build-word-pages.mjs). */
type Extra = {
  ph?: string;
  ex?: [number, string][];
  fm?: [string, string][];
  vn?: string;
  vb?: { perf?: [string, string][]; impf?: [string, string][]; imp?: [string, string][]; fut?: [string, string][] };
};

type Index = {
  ents: Entry[];
  /** word page address -> entry */
  bySlug: Map<string, number>;
  /** shared spelling -> its words (entries), for the spelling pages */
  spellings: Map<string, number[]>;
  byRoot: Map<string, number[]>;
  /** a whole meaning, lower case -> entries with it */
  byMeaning: Map<string, number[]>;
  /** a word reduced to a-z -> entries spelt so, and entries that have it as a form (for "close in meaning") */
  byN: Map<string, number[]>;
  byForm: Map<string, number[]>;
  /** row of words.json -> entry (the vectors are indexed by row) */
  byRow: Map<number, number>;
  /** Entries (by position) whose meaning Kelmtejn wrote. */
  handWritten: Set<number>;
  /** Entries (by position) that are English loans. */
  fromEnglish: Set<number>;
  extras: Record<string, Extra>;
};

const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => {
  const at = m.get(k);
  if (at) at.push(v);
  else m.set(k, [v]);
};

/** A word's meanings, whole and lower case: "spring (water)" must not match the season. */
const meaningKeys = (e: Entry) => e.gloss.split(";").map((m) => m.trim().toLowerCase()).filter(Boolean);
export const meaningsOf = (gloss: string) => gloss.split(";").map((s) => s.trim()).filter(Boolean);

/** word-pages.json, or nothing if it isn't there yet (or is half written): pages then have no extras. */
function readExtras(): Record<string, Extra> {
  try {
    const file = JSON.parse(readFileSync(join(process.cwd(), "data/dizzjunarju/word-pages.json"), "utf8")) as { v?: number; words?: Record<string, Extra> };
    return file && file.v === 1 && file.words && typeof file.words === "object" ? file.words : {};
  } catch {
    return {};
  }
}

/** Sensitive words and senses have no example sentence (lib/sensitive-words.ts). */
const rule = sensitive(sensitiveWords);

let index: Index | null = null;
function idx(): Index {
  if (index) return index;
  const ents = buildEntries(words as WordRow[]);
  attachForms(ents, formRows as string[]);
  const bySlug = new Map<string, number>();
  const byRoot = new Map<string, number[]>();
  const byMeaning = new Map<string, number[]>();
  const byN = new Map<string, number[]>();
  const byForm = new Map<string, number[]>();
  const groups = new Map<string, number[]>();
  ents.forEach((e, i) => {
    bySlug.set(wordSlug(e.w, e.hn), i);
    if (e.root) push(byRoot, e.root, i);
    for (const k of new Set(meaningKeys(e))) push(byMeaning, k, i);
    push(byN, e.n, i);
    for (const f of new Set(e.fn)) push(byForm, f, i);
    // words spelt the same are numbered across capitals (Ingliż¹, ingliż²), so they're grouped the same way
    if (e.hn > 0) push(groups, e.w.toLowerCase(), i);
  });
  const spellings = new Map<string, number[]>();
  for (const list of groups.values()) {
    list.sort((a, b) => ents[a].hn - ents[b].hn); // by number: the book puts Sinjur³ before sinjur¹
    for (const w of new Set(list.map((i) => ents[i].w))) spellings.set(w, list);
  }
  const sameSpelling = new Map<string, number[]>();
  ents.forEach((e, i) => push(sameSpelling, e.w, i));
  const handWritten = new Set<number>();
  const fromEnglish = new Set<number>();
  for (const { word, from, meaning, origin } of added as { word: string; from: string; meaning?: string; origin?: string }[]) {
    if (from === "gabra") continue;
    // spelt like a Ġabra word (mela "so", mela "to fill"): only the one with the written meaning is ours
    const same = sameSpelling.get(word) ?? [];
    for (const i of same.length > 1 ? same.filter((j) => ents[j].gloss === meaning) : same) {
      handWritten.add(i);
      if (origin === "en") fromEnglish.add(i);
    }
  }
  index = { ents, bySlug, spellings, byRoot, byMeaning, byN, byForm, byRow: new Map(ents.map((e, i) => [e.ri, i])), handWritten, fromEnglish, extras: readExtras() };
  return index;
}

/** The book's entries in book order, and the spellings that have a page of their own (for the A–Z index). */
export function bookEntries(): { ents: readonly Entry[]; spellings: ReadonlyMap<string, readonly number[]> } {
  const { ents, spellings } = idx();
  return { ents, spellings };
}

/** Each corrected word's earlier spellings. */
const oldSpellings = new Map<string, Set<string>>();
for (const [from, to] of [...Object.entries(moved), ...(review as { do: string; of?: string; to?: string }[]).flatMap((r) => (r.do === "respell" && r.of && r.to ? [[r.of, r.to]] : []))])
  oldSpellings.set(to, (oldSpellings.get(to) ?? new Set()).add(from));

let nevers: number[] | null = null;
/** The entries that are never featured (lib/sensitive-words.ts). */
const neverRows = () => (nevers ??= idx().ents.flatMap((e, i) => (rule.never(e.w) ? [i] : [])));

let vectors: Vectors | null | undefined;
/** public/dizzjunarju-search/embeddings.bin, read once; null if it's missing or doesn't match the word list. */
function vecs(): Vectors | null {
  if (vectors !== undefined) return vectors;
  try {
    const buf = readFileSync(join(process.cwd(), "public/dizzjunarju-search/embeddings.bin"));
    vectors = parseVectors(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, idx().ents.length);
  } catch {
    vectors = null;
  }
  return vectors;
}

let answers: Map<number, string> | undefined;
/** The English word each entry answers, for "Water in Maltese is ilma" (lib/english-answers.ts). The commonest English
    words, in order, are the first column of the search's own table. */
function english(): Map<number, string> {
  if (answers) return answers;
  const table = readFileSync(join(process.cwd(), "public/dizzjunarju-search/english.txt"), "utf8");
  const common = table.split("\n").slice(1).map((l) => l.split(" ", 1)[0]).filter(Boolean);
  return (answers = englishAnswers(idx().ents, common, englishLists, rule.never));
}

/** The everyday words (levels 1 to 3) with this English word among their meanings, commonest first: [word, number, part of speech, meanings]. */
export function hasMeaning(en: string): [string, number, string, string][] {
  return idx()
    .ents.filter((e) => e.tier <= 3 && !e.archaic && !rule.never(e.w) && meaningsOf(e.gloss).some((m) => m.toLowerCase().replace(/^to /, "") === en))
    .sort((a, b) => a.tier - b.tier)
    .map((e) => [e.w, e.hn, e.pos, meaningsOf(e.gloss).join("; ")]);
}

/* ---------- addresses ---------- */

/**
 * The sample of pages a local build makes (and the dev server lists), each a different kind of word: a
 * full build writes ~12,000 files, too many for the Google Drive folder. Ingliż (the spelling page with a
 * capital) is left out: on Windows it would overwrite ingliż.html, which differs only by its capital.
 */
export const SAMPLE_SLUGS = [
  "kitba", // verbal noun, examples, a past Kelma day
  "kiteb", // a verb, with its table
  "tabib", // a common noun with a plural
  "għajn-1", "għajn-2", "għajn", // spelt the same, and the spelling's page
  "sabiħ", // adjective: feminine, plural, comparative
  "kif", // no root: a thin page
  "qattus", // no root, but a plural
  "bidwi", // a past Kelma answer
  "twerdin", // a rare word
  "raħ", // an archaic word
  "antik", // was the address of a bookshelf prototype
  "ta'", // an apostrophe in the address
  "Ingliż-1", "ingliż-2", "ingliż", // capitals: different words, one spelling page
  "sinjur", // a spelling page of three, across capitals
  "ħażen-1", // the biggest family (ħ-ż-n, 25 words)
  "sab", // a verb with many forms
];

/** Every word page's address and every spelling page's, in book order (spelling pages after their words). */
export function allSlugs(): string[] {
  const { ents, spellings } = idx();
  const out: string[] = [];
  const done = new Set<string>();
  for (const e of ents) {
    out.push(wordSlug(e.w, e.hn));
    if (e.hn > 0 && !done.has(e.w)) {
      done.add(e.w);
      if (spellings.has(e.w)) out.push(e.w);
    }
  }
  return out;
}

/**
 * The pages this build makes: all of them on GitHub Actions (CI=true) or with WORD_PAGES=all, otherwise
 * the sample. The sitemap lists the same pages.
 */
export function pageSlugs(env: Record<string, string | undefined> = process.env): string[] {
  return env.CI === "true" || env.WORD_PAGES === "all" ? allSlugs() : SAMPLE_SLUGS;
}

/**
 * Every page's title, worked out once: "ilma: water in Maltese" for a word that answers an English one
 * (lib/english-answers.ts), otherwise the word and its first meanings; words spelt the same whose titles
 * would be identical add their part of speech, and if still identical their number (eżatt: exact). A
 * spelling page says how many words it lists, so it never matches one of them.
 */
let titles: Map<string, string> | null = null;
export function titleOf(slug: string): string | undefined {
  if (!titles) {
    const { ents, spellings } = idx();
    const pass = (tag: (e: Entry) => string | undefined, from: string[]) => {
      const count = new Map<string, number>();
      for (const t of from) count.set(t, (count.get(t) ?? 0) + 1);
      return ents.map((e, i) => (count.get(from[i])! > 1 ? wordTitle(e.w, meaningsOf(e.gloss), tag(e)) : from[i]));
    };
    const plain = ents.map((e, i) => (english().has(i) ? answerTitle(e.w, english().get(i)!) : wordTitle(e.w, meaningsOf(e.gloss))));
    const withPos = pass((e) => posName(e.pos) || undefined, plain);
    const withNumber = pass((e) => [posName(e.pos), String(e.hn)].filter(Boolean).join(", "), withPos);
    titles = new Map(ents.map((e, i) => [wordSlug(e.w, e.hn), withNumber[i]]));
    for (const [w, list] of spellings) titles.set(w, spellingTitle(w, list.map((i) => meaningsOf(ents[i].gloss)[0] ?? "")));
  }
  return titles.get(slug);
}

export type PageOf = { kind: "word"; data: WordPageData } | { kind: "spelling"; data: SpellingPageData };

/* ---------- a page's data ---------- */

/** Today in Malta, YYYY-MM-DD: the daily rebuild runs just after Malta midnight, when UTC is still the day before. */
export function maltaToday(now: Date = new Date()): string {
  const { year, month, day } = maltaDateParts(now);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The build's Malta date, taken once: a build that runs across midnight gives every page the same day. */
const BUILD_DAY = maltaToday();

const ref = (e: Entry): WordRef => [e.w, e.hn, e.pos, meaningsOf(e.gloss)[0] ?? ""];
/** The days of the entry numbered `hn` among those spelt so (0: the spelling's own page, or a word spelt alone). */
const days = (spellings: string[], today: string, hn: number): Day[] => {
  const seen = new Set<string>();
  const out: Day[] = [];
  for (const s of spellings)
    for (const g of gameDaysFor(s, today)) {
      if (g.date >= today) continue; // only days that are over (today's puzzles are still being played)
      if (g.hn !== hn) continue; // another entry's day, or (0) one the game's meaning didn't pin to one entry
      const key = `${g.game} ${g.date} ${g.number}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const answer = g.game === "kelma" && g.number ? getEntry(g.number - 1)?.word : undefined;
      out.push(answer ? [g.game, g.number ?? 0, g.date, answer] : [g.game, g.number ?? 0, g.date]);
    }
  return out.sort((a, b) => (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0));
};

/** Ġabra's number labels ("pl mf", "sg f", "coll m", "sgv f", "dl") as the book's kinds of form; others are "other". */
function kindOf(label = ""): string {
  const [n, g = ""] = label.split(" ");
  if (n.startsWith("pl")) return "pl";
  if (n === "coll") return "coll";
  if (n === "sgv") return "sing";
  if (n === "dl") return "dual";
  if ((n === "sg" || n === "sp") && (g === "f" || g === "m")) return g;
  return "other"; // a bare "f" or "m" is a slip in Ġabra (għaqdiet, a plural, is labelled "f")
}

function wordData(i: number, today: string): WordPageData {
  const { ents, bySlug, byRoot, byMeaning, byN, byForm, byRow, handWritten, fromEnglish, extras } = idx();
  const e = ents[i];
  const x = extras[wordSlug(e.w, e.hn)] ?? {};
  const meanings = meaningsOf(e.gloss);

  // the verb's table: on the verb's own entry, or a verbal noun's verb's
  const verbOf = typeof x.vn === "string" ? bySlug.get(x.vn) : undefined;
  const vb = verbOf != null ? extras[x.vn!]?.vb : x.vb;
  const of = (cells: [string, string][] | undefined, who: string) => cells?.find(([w]) => w === who)?.[1] ?? "";
  const verb: VerbRow[] = (vb?.impf ?? []).map(([who, impf]) => [who, of(vb?.perf, who), impf, of(vb?.imp, who), of(vb?.fut, who)]);

  // forms: the book's, then the search's others with Ġabra's labels, each kind once (miktub, miktuba, miktubin).
  // Not for verbs: their search forms include object endings and other stems' forms (sab has nsab's nstab),
  // so a verb shows its table instead.
  const forms: FormGroup[] = [];
  const add = (kind: string, f: string) => {
    const at = forms.find(([k]) => k === kind);
    if (at) at[1].includes(f) || at[1].push(f);
    else forms.push([kind, [f]]);
  };
  for (const [kind, fs] of e.forms) for (const f of fs.split(/,\s*/)) if (f) add(kind, f);
  const shown = new Set([e.w, ...forms.flatMap(([, fs]) => fs), ...(verbOf == null ? verb.flatMap(([, ...fs]) => fs) : [])]);
  const label = new Map((x.fm ?? []).map(([f, n]) => [f, n]));
  // The spelling a word was corrected from is searchable, but isn't one of its forms (vjolonċell, now vjolinċell).
  const old = (f: string) => !label.has(f) && (oldSpellings.get(e.w)?.has(f) ?? false);
  if (e.pos !== "v.") for (const f of e.fw) if (!shown.has(f) && !old(f)) add(kindOf(label.get(f)), f);

  const family = e.root ? (byRoot.get(e.root) ?? []) : [];
  const inFamily = new Set(family);
  const same = new Set<number>();
  for (const k of meaningKeys(e)) for (const j of byMeaning.get(k) ?? []) if (j !== i && !inFamily.has(j)) same.add(j);
  // a slur isn't offered beside an ordinary word (omosesswali), only on the pages of such words themselves
  const hidden = (j: number) => rule.never(ents[j].w) && !rule.never(e.w);
  const sameMeaning = [...same].filter((j) => !hidden(j)).sort((a, b) => a - b);

  // close in meaning: leave out the word, its forms and the words it is a form of (as the book's search
  // does), its family and the words already listed as the same meaning
  let near: number[] = [];
  const v = vecs();
  if (v) {
    const leave = new Set<number>([i, ...family, ...same]);
    if (!rule.never(e.w)) for (const j of neverRows()) leave.add(j);
    for (const n of [e.n, ...e.fn]) for (const j of byN.get(n) ?? []) leave.add(j);
    for (const j of byForm.get(e.n) ?? []) leave.add(j);
    const rows = new Set([...leave].map((j) => ents[j].ri));
    near = nearRows(v, [e.ri], rows, (row) => ents[byRow.get(row)!].tier, 6).map((row) => byRow.get(row)!);
  }

  const link = (x: Entry | undefined): [string, number] | null => (x ? [x.w, x.hn] : null);
  const group = e.hn > 0 ? idx().spellings.get(e.w) : undefined;
  return {
    title: titleOf(wordSlug(e.w, e.hn))!,
    w: e.w,
    hn: e.hn,
    pos: e.pos,
    tier: e.tier,
    english: english().get(i) ?? null,
    oneOf: Object.entries(englishPages.pages).flatMap(([en, list]): [string, number][] => (list.some(([w, hn]) => w === e.w && hn === e.hn) ? [[en, list.length]] : [])),
    meanings,
    examples: (x.ex ?? []).filter(([m, s]) => Number.isInteger(m) && m >= 0 && m < meanings.length && typeof s === "string" && s.trim() !== "" && !rule.never(e.w) && !rule.isSensitive(e.w, meanings[m])),
    forms,
    root: e.root,
    archaic: e.archaic,
    handWritten: handWritten.has(i),
    fromEnglish: fromEnglish.has(i),
    phonetic: typeof x.ph === "string" ? x.ph : "",
    verbOf: verbOf != null ? [ents[verbOf].w, ents[verbOf].hn] : null,
    verb,
    family: family.length > 1 ? family.map((j) => ref(ents[j])) : [],
    sameMeaning: sameMeaning.map((j) => ref(ents[j])),
    near: near.map((j) => ref(ents[j])),
    prev: link(ents[i - 1]),
    next: link(ents[i + 1]),
    homographs: group ? group.map((j) => [ents[j].w, ents[j].hn]) : [],
    spelling: group ? canonicalSpelling(e.w, group) : null,
    // a game day is on the page of the entry it meant (GameDay.hn); one that fits several words spelt
    // the same is on the spelling's page, where the reader sees each meaning
    days: days([e.w], today, e.hn),
  };
}

/** The spellings of a spelling page's words (Ingliż and ingliż share one list). */
const spelt = (list: number[]) => [...new Set(list.map((i) => idx().ents[i].w))];

/** The address search engines should use for a spelling page: its lowercase spelling's, when there is one. */
function canonicalSpelling(w: string, list: number[]): string {
  const lower = w.toLowerCase();
  return idx().spellings.has(lower) ? lower : spelt(list)[0];
}

function spellingData(w: string, list: number[], today: string): SpellingPageData {
  const { ents } = idx();
  return {
    title: titleOf(w)!,
    w,
    words: list.map((i) => [ents[i].w, ents[i].hn, ents[i].pos, ents[i].gloss] as SpellingPageData["words"][number]),
    days: days(spelt(list), today, 0),
    canonical: canonicalSpelling(w, list),
  };
}

/** Whether a page's address is the one search engines should use (all but the capitalised twins of spelling pages). */
export function isCanonical(slug: string): boolean {
  const { bySlug, spellings } = idx();
  if (bySlug.has(slug)) return true;
  const list = spellings.get(slug);
  return list != null && canonicalSpelling(slug, list) === slug;
}

const pages = new Map<string, PageOf | null>();
/**
 * The page at an address part (as spelt: "għajn-1", not encoded), or null. `today` (a Malta date) sets
 * which game days have passed; a page is worked out once per build and kept.
 */
export function pageOf(slug: string, today: string = BUILD_DAY): PageOf | null {
  const key = `${today} ${slug}`;
  if (pages.has(key)) return pages.get(key)!;
  const { bySlug, spellings } = idx();
  const i = bySlug.get(slug);
  const page: PageOf | null = i != null ? { kind: "word", data: wordData(i, today) } : spellings.has(slug) ? { kind: "spelling", data: spellingData(slug, spellings.get(slug)!, today) } : null;
  pages.set(key, page);
  return page;
}

/** A word page's data, or null. `hn` picks among words spelt the same. */
export function wordPageData(word: string, hn = 0, today?: string): WordPageData | null {
  const p = pageOf(wordSlug(word, hn), today);
  return p?.kind === "word" ? p.data : null;
}
