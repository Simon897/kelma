/**
 * Finds the dictionary word behind each word of a Maltese text, for the learners page, /malti: articles, pronoun endings,
 * the negative -x, and the words around it. No DOM and no data in here. Measured on 2026-12-26 on three texts it wasn't
 * tuned on: 406 of 436 words found, about 4 with the wrong meaning first (judged by Claude, not a native speaker). With one usual mistake put into
 * each of 14,000 places in Ġabra's sentences, it finds the word 97% of the time (reader-spelling.ts). With a harder one (a letter or a syllable
 * left out, two or three mistakes, something joined to the word), 85% of 7,900 unseen places on 2026-12-27; it was 70%.
 */
import type { WordRow } from "./dizzjunarju-book";
import { distance, respelt, sound } from "./reader-spelling";

type Found = { /** row in words.json */ i: number; tags: string[]; /** the headword itself, not a form of it */ head: boolean; /** what the endings add, in English */ parts?: string[] };
/** `near`: only a similar spelling. */
export type Hit = Found & { form: string; /** how far the spelling is (reader-spelling.ts) */ far?: number; near?: boolean; /** how it is usually written, when the text left out its hyphen or apostrophe */ written?: string; cost?: number; score?: number };
/** "sure" one word, "many" several with the likeliest first, "guess" a similar spelling only, "name" probably a name, "none" not in the dictionary, "english" an English word (its hits: the Maltese for it, where that is spelt alike). */
export type Look = { kind: "sure" | "many" | "guess" | "name" | "none" | "english"; hits: Hit[] };
/** A piece of the text: a word (`w`, with what it was found to be), an article or a joined short word before one, or what is between. */
export type Token = { t: string; w?: true; art?: string; join?: string; look?: Look };
type Context = { prev?: string | null; art?: boolean; start?: boolean; /** the whole text has no Maltese letters: zejt may be żejt */ plain?: boolean; /** the word before is English */ english?: boolean };

export const fold = (s: string) => s.replace(/ċ/g, "c").replace(/ġ/g, "g").replace(/ħ/g, "h").replace(/ż/g, "z").replace(/[àèìòù]/g, (c) => "aeiou"["àèìòù".indexOf(c)]).replace(/['-]/g, "");
const V = "aeiouàèìòù";
const vowel = (c?: string) => !!c && V.includes(c);
const cons = (c?: string) => !!c && !V.includes(c);

/** The article and the prepositions joined to it, with the dictionary's entry for each. */
const SUN = "ċdnrstxżz";
const PRE: Record<string, string> = { "": "il-", ta: "tal-", fi: "fil-", bi: "bil-", ma: "mal-", mi: "mill-", għa: "għall-", li: "lill-", sa: "sal-", "ġo": "ġol-", ka: "", da: "dal-", di: "dil-", bħa: "bħall-", f: "fil-", b: "bil-" };
const MEAN: Record<string, [string, string]> = { "sal-": ["sal-", "until the; up to the (sa + the article)"], "ġol-": ["ġol-", "inside the (ġo + the article)"], "dil-": ["dil-", "this (din + the article)"] };
const JOIN: Record<string, [string, string]> = { b: ["bi", "with; by; in"], f: ["fi", "in; at"], x: ["xi", "what"], m: ["ma", "not (the negative particle)"], t: ["ta'", "of"], s: ["sa", "until; as far as"], l: ["li", "that; who; which"], k: ["", ""] };

export function articleOf(a: string): string | null {
  const w = a.toLowerCase();
  if (w === "l" || w === "il") return "il-";
  if (w === "bl" || w === "fl") return PRE[w[0]];
  if (w === "xil" || w === "għal") return null;
  if (w.length === 1 && SUN.includes(w)) return "il-";
  if (w.length === 2 && w[0] === "i" && SUN.includes(w[1])) return "il-";
  const m = w.match(/^(ta|fi|bi|ma|mi|għa|li|sa|ġo|ka|da|di|bħa)(.+)$/);
  if (!m) return null;
  const e = m[2];
  const long = /^(mi|għa|li|bħa)$/.test(m[1]);
  if (e === "l" || (e.length === 1 && SUN.includes(e))) return PRE[m[1]];
  if (long && e.length === 2 && e[0] === e[1] && ("l" + SUN).includes(e[0])) return PRE[m[1]];
  return null;
}

/**
 * Typed without its hyphen ("it tiġieġa"), a short word like these is nearly always itself: mar "went", sar "became", għax "because".
 * dan, dar and bħal are words too, and are kept when the dictionary has them.
 */
const ITSELF = /^(mar|sar|lil|għax|minn|miss|mitt|miżż|għadd|għass|għaxx|għażż|lixx|liżż)$/;
/** These can be either: għad "still" or "for the" (għad-dar). */
const EITHER = /^għad$/;
/** Joined short words typed without their apostrophe: b mod, f dan, x inhu, m għandux. */
const ALONE = new Map(Object.entries({ b: "bi", f: "fi", x: "xi", m: "ma" }));

/** Text as pieces: { t } for what is between words, { t, w: true } for a word, { t, art } for an article before one. */
export function tokens(text: string): Token[] {
  const out: Token[] = [];
  const L = "A-Za-zÀ-ÖØ-öø-ÿĀ-ž";
  const re = new RegExp(`[${L}]+(?:['’‘\u0060´][${L}]+)*['’‘\u0060´]?(?:-(?=[${L}0-9]))?`, "g");
  let at = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > at) out.push({ t: text.slice(at, m.index) });
    let t = m[0];
    at = m.index + t.length;
    let tail = "";
    // a closing quotation mark is not the apostrophe of ta', ma', tista'
    if (/['’‘`´]$/.test(t) && /['‘`]/.test(text[m.index - 1] || "")) { tail = t.slice(-1); t = t.slice(0, -1); }
    // ’il and ’l, short for lil and lejn, start with their apostrophe
    const before = out.at(-1);
    if (before && /^(il|l)$/i.test(t) && /['’‘]$/.test(before.t)) {
      before.t = before.t.slice(0, -1);
      if (!before.t) out.pop();
      out.push({ t: "’" + t, w: true });
      continue;
    }
    const hy = t.endsWith("-");
    const bare = hy ? t.slice(0, -1) : t;
    // fl'università: an apostrophe for the hyphen
    const q = hy ? null : t.match(/^([^'’‘`]{2,5})(['’‘`])([^'’‘`]{2,})$/);
    if (q && articleOf(q[1])) { out.push({ t: q[1] + q[2], art: articleOf(q[1])! }, { t: q[3], w: true }); if (tail) out.push({ t: tail }); continue; }
    const art = hy ? articleOf(bare) : null;
    if (art) out.push({ t, art });
    else {
      // b'mod, f'dan, x'inhu, m'għandux
      const j = bare.match(/^([bfxmtslk])(['’‘])(.{2,})$/i);
      if (j) { out.push({ t: j[1] + j[2], join: j[1].toLowerCase() }); out.push({ t: j[3], w: true }); }
      else out.push({ t: bare, w: true });
      if (hy) out.push({ t: "-" });
    }
    if (tail) out.push({ t: tail });
  }
  if (at < text.length) out.push({ t: text.slice(at) });
  return out;
}

/** Spellings that differ only in the i, j, u or w at the start, which depend on the word before. */
function starts(w: string): string[] {
  const r: string[] = [];
  if (w[0] === "i" && cons(w[1])) { r.push("j" + w.slice(1)); if (cons(w[2])) r.push(w.slice(1)); }
  if (w[0] === "j" && cons(w[1])) r.push("i" + w.slice(1));
  if (/^ji/.test(w)) r.push(w.slice(1)); // jismi, isem after a vowel
  if (cons(w[0]) && cons(w[1]) && w[1] !== "ħ") r.push("i" + w);
  if (w[0] === "w" && cons(w[1])) r.push("u" + w.slice(1));
  if (w[0] === "u" && cons(w[1])) r.push("w" + w.slice(1));
  if (/^i?m[mbp]/.test(w)) r.push(w.replace(/^i?m/, "n"), w.replace(/^i?m/, "in")); // mmorru
  return r;
}

const NEG = "x";
const TO = [["lhom", "to them"], ["lkom", "to you"], ["lha", "to her"], ["lna", "to us"], ["lek", "to you"], ["lok", "to you"], ["li", "to me"], ["lu", "to him"]];
const OBJ = [["hom", "them"], ["kom", "you"], ["ha", "her, it"], ["na", "us"], ["ni", "me"], ["ek", "you"], ["ok", "you"], ["ik", "you"], ["ak", "you"], ["k", "you"], ["h", "him, it"], ["u", "him, it"]];
const HAVE = [["hom", "their"], ["kom", "your"], ["ha", "her, its"], ["na", "our"], ["ja", "my"], ["ek", "your"], ["ok", "your"], ["ik", "your"], ["k", "your"], ["h", "his, its"], ["u", "his, its"], ["i", "my"]];

/** What a stem may have been before an ending was added to it: tħassib(ni) from tħasseb, għaddie(li) from għadda. */
function verbStems(b: string, ending: string): string[] {
  const r = [b];
  const n = b.length;
  if (b.endsWith("ie")) r.push(b.slice(0, -2) + "a");
  if (/i[^aeiou]+$/.test(b)) { r.push(b.replace(/i([^aeiou]+)$/, "e$1")); }
  if (/u[^aeiou]+$/.test(b)) r.push(b.replace(/u([^aeiou]+)$/, "o$1"));
  if (vowel(ending[0]) && n > 2 && cons(b[n - 1]) && cons(b[n - 2])) for (const v of "eao") r.push(b.slice(0, -1) + v + b[n - 1]); // kitb(u) from kiteb
  if (b.endsWith("għ")) r.push(b.slice(0, -2) + "'");
  if (b.endsWith("a")) r.push(b + "'"); // jibqa(x) from jibqa'
  if (/^[^aeiou]*i[^aeiou]+(u|it)$/.test(b)) r.push(b.replace(/i([^aeiou]+)(u|it)$/, (_, c, e) => "ie" + c + (e === "u" ? "u" : "et"))); // kinux, kinitx
  if (b.endsWith("i") && n > 3) r.push(b.slice(0, -1) + "a");
  if (b.endsWith("i") && n > 3 && ending[0] === "l") {
    const c = b.slice(0, -1); // tidħl-i-lhom
    r.push(c);
    if (/it$/.test(c)) r.push(c.slice(0, -2) + "et"); // sarit-i-lha
    if (cons(c.at(-1)) && cons(c.at(-2))) for (const v of "eao") r.push(c.slice(0, -1) + v + c.at(-1)); // fetħ-i-lhom
  }
  if (/[^aeiou]it$/.test(b)) r.push(b.slice(0, -2) + "iet"); // ħallit(ha) from ħalliet
  return r;
}
function nounStems(b: string, ending: string): string[] {
  const r = [b];
  const n = b.length;
  if (b.endsWith("t")) { r.push(b.slice(0, -1) + "a"); if (b.endsWith("it")) r.push(b.slice(0, -2) + "a"); }
  if (b.endsWith("j") && ending !== "ja") r.push(b.slice(0, -1) + "n");
  if (b.endsWith("ej") || b.endsWith("aj")) r.push(b + "n"); // għajnej(h) from għajnejn
  if (vowel(ending[0]) && n > 2 && cons(b[n - 1]) && cons(b[n - 2])) for (const v of "eoai") r.push(b.slice(0, -1) + v + b[n - 1]); // xogħl(u), ism(u)
  if (b.endsWith("i")) r.push(b.slice(0, -1));
  if (b.endsWith("ie")) r.push(b.slice(0, -2) + "a");
  if (/i[^aeiou]+$/.test(b)) r.push(b.replace(/i([^aeiou]+)$/, "ie$1"));
  return r;
}

/** Everyday words that lose a letter so often that the word they become is hardly ever meant: kolla "glue", for kollha. */
const OFTEN = new Map(Object.entries({ ed: "qed", ija: "hija", uwa: "huwa", kolla: "kollha", att: "qatt", ħal: "għal", ilum: "illum" }));

/** Spellings that Maltese hardly has: such a word is probably English, and a word far from it would only mislead. */
const ENGLISH = /[ye]y|[^aeiou]y$|ck|oa|ou|ee|oo|ow$|ing$/;
/** An English word less far than this from a common Maltese one may be that word with a mistake. */
const ENGLISH_FROM = 0.4;
/** The same for a word of two or three letters and an everyday Maltese one. */
const SHORT = 0.6;
/** Two spellings nearer than this differ only by Maltese letters. */
const LETTERS_ONLY = 0.2;
/** How far a word is from itself with a syllable left out. */
const SYLLABLE = 1.2;
/** Whether the word is this spelling with two or three letters in a row left out of the middle. */
function gap(wrote: string, word: string): boolean {
  const n = word.length - wrote.length;
  if (wrote.length < 6 || n < 2 || n > 3) return false;
  const [a, b] = [fold(wrote), fold(word)];
  let k = 0;
  while (k < a.length && a[k] === b[k]) k++;
  return k > 1 && k < a.length && a.slice(k) === b.slice(k + b.length - a.length);
}
/** Places so common in posts that a small letter doesn't hide that they are names. */
const PLACES = new Set(["malta", "għawdex", "ghawdex", "ewropa", "europa"]);
/** A spelling this near (reader-spelling.ts) is one or two usual mistakes away; with none, the reader looks further. */
const CLOSE = 0.9;
/** The level from which a word is uncommon (words.json: 1 the most common, 5 the rarest). */
const RARE = 4;

/** Prepositions that take a pronoun on the end: minnu "from him", dwarhom "about them". */
const PREPS = new Set(["minn", "lil", "dwar", "fost", "kontra", "bejn", "fuq", "taħt", "qabel", "wara", "quddiem", "ħdejn", "bħal", "għand", "lejn", "madwar"]);
const WITH: Record<string, string> = { their: "them", your: "you", "her, its": "her, it", our: "us", my: "me", "his, its": "him, it" };

export class Reader {
  readonly rows: readonly WordRow[];
  /** spelling -> the words it can be */
  private map = new Map<string, Found[]>();
  /** the same spellings without Maltese letters */
  private folded = new Map<string, string[]>();
  private first: Map<string, string>;
  private english: ReadonlySet<string>;
  private forms: readonly string[];
  private tags: readonly string[];
  private at = new Map<string, number>();

  /** `forms` and `tags` are forms.json and form-tags.json, in step with `rows`; `first` is form-first.json, `english` english-words.json. */
  constructor(rows: readonly WordRow[], forms: readonly string[], tags: readonly string[], first: Record<string, string>, english = "") {
    this.english = new Set(english.split(" "));
    this.rows = rows;
    this.first = new Map(Object.entries(first));
    this.forms = forms;
    this.tags = tags;
    const put = (f: string, i: number, own: string[], head: boolean) => {
      let a = this.map.get(f);
      if (!a) {
        this.map.set(f, (a = []));
        const k = fold(f);
        this.folded.set(k, [...(this.folded.get(k) ?? []), f]);
      }
      if (!a.some((x) => x.i === i)) a.push({ i, tags: own, head });
    };
    rows.forEach((w, i) => {
      put(w[0].toLowerCase(), i, [], true);
      if (!this.at.has(w[0])) this.at.set(w[0], i);
    });
    forms.forEach((row, i) => {
      const own = tags[i] ? tags[i].split(" ") : [];
      if (row) row.split(" ").forEach((f, k) => put(f, i, own[k] && own[k] !== "-" ? own[k].split(".") : [], false));
    });
    this.first.set("hi", "hija");
    // mitt darba: the dictionary doesn't list it with mija
    if (this.at.has("mija") && !this.map.get("mitt")?.some((x) => x.i === this.at.get("mija"))) put("mitt", this.at.get("mija")!, [], false);
    // tiegħi "my" and għandi "I have" have entries of their own, which say more than their main words, ta' "of" and kellu "to have"
    for (const [f, a] of this.map) if (this.own(a)) this.map.set(f, a.filter((x) => x.head || !(this.little(x.i) || rows[x.i][0] === "kellu")));
    for (const f of ["waħedha", "waħedna", "waħedhom", "daqsu"]) this.map.set(f, (this.map.get(f) ?? []).filter((x) => x.head));
  }
  /** Whether a spelling is a small word's own: ta', and daqs "as big as" (though also a noun, "size"). */
  private mainWord(w: string) { return this.own(this.map.get(w.toLowerCase()) ?? []); }
  /** Whether a small word (tiegħi, minnek) is among these as itself, not as a form of another. */
  private own(a: readonly Found[]) { return a.some((x) => x.head && this.little(x.i)); }
  private verb(i: number) { return this.rows[i][1] === "v."; }
  private noun(i: number) { return /^n\./.test(this.rows[i][1]); }
  /** A preposition, a pronoun, an adverb or another small word (Sinjura "Mrs" has no label either). */
  private little(i: number) { return (!this.rows[i][1] && !/^[A-ZĊĠĦŻ]/.test(this.rows[i][0])) || /^(prep|pron|avv)\./.test(this.rows[i][1]); }

  private exact(w: string): Hit[] {
    let a = this.map.get(w);
    // issajjar "she cooks" (tsajjar) is also a verb of its own
    const t = /^i([sżzċdxġ])\1/.test(w) ? (this.map.get(w.slice(1)) ?? this.map.get("t" + w.slice(2)) ?? []).filter((x) => !a?.some((y) => y.i === x.i)) : [];
    if (a) return [...a, ...t].map((x) => ({ ...x, form: w }));
    for (const s of starts(w)) if ((a = this.map.get(s))) return a.map((x) => ({ ...x, form: s }));
    return [];
  }

  /** The word with a pronoun or the negative -x on the end. */
  private ended(w: string, find: (stem: string) => Hit[] = (stem) => this.exact(stem)): Hit[] {
    const out: Hit[] = [];
    const seen = new Set<string>();
    // tħalliha is of tħalli "she leaves", a form as it stands, before tħalla "to be left"; and għamilha of għamel, not għam + ilha
    const dropped = (b: string, s: string) => b.endsWith("i") && (s === b.slice(0, -1) || s === b.slice(0, -1) + "a");
    const take = (stems: string[], ok: (h: Hit) => boolean, parts: string[], cost: number) => {
      stems.forEach((s, k) => {
        if (s.length < 2) return;
        for (const h of find(s)) if (ok(h) && !seen.has(h.i + parts.join())) { seen.add(h.i + parts.join()); out.push({ ...h, parts, cost: cost + (k ? 0.4 : 0) + (k && h.head && dropped(stems[0], s) ? 1.6 : 0) }); }
      });
    };
    const isVerb = (h: Hit) => this.verb(h.i);
    const active = (h: Hit) => isVerb(h) && !/^to (be|become) /.test(this.rows[h.i][2]);
    const plural = (s: string, i: number) => this.exact(s + "u").some((x) => this.rows[x.i][0] === this.rows[i][0] && x.tags.some((t) => /p/.test(t)));
    const isNoun = (h: Hit) => this.noun(h.i);
    const isPrep = (h: Hit) => h.head && PREPS.has(this.rows[h.i][0]);
    const body = (b: string, neg: boolean) => {
      const x = neg ? ["not"] : [];
      if (neg) take([b, ...verbStems(b, "x").slice(1), ...(b.endsWith("ie") ? [b.slice(0, -2) + "a"] : [])], (h) => !isNoun(h), x, 1);
      for (const [e, m] of TO) {
        if (!b.endsWith(e) || b.length - e.length < 2) continue;
        const s = b.slice(0, -e.length);
        take(verbStems(s, e), isVerb, [m, ...x], 1.2);
        for (const [d, dm] of [["hu", "him, it"], ["hie", "her, it"], ["hom", "them"], ["u", "him, it"]]) if (s.endsWith(d) && s.length - d.length > 2) take(verbStems(s.slice(0, -d.length), d), (h) => active(h) && !(d === "u" && plural(s.slice(0, -1), h.i)), [dm, m, ...x], 1.8);
      }
      for (const [e, m] of OBJ) if (b.endsWith(e) && b.length - e.length >= 2) take(verbStems(b.slice(0, -e.length), e), (h) => active(h) && !(e === "u" && (h.tags.some((t) => /p/.test(t)) || plural(b.slice(0, -1), h.i))), [m, ...x], 1.4);
      if (neg) return;
      for (const [e, m] of HAVE) if (b.endsWith(e) && b.length - e.length >= 2) take(nounStems(b.slice(0, -e.length), e), isNoun, [m], e === "i" || e === "u" ? 1.6 : 1.3);
      for (const [e, m] of HAVE) if (b.endsWith(e) && b.length - e.length >= 2) take(nounStems(b.slice(0, -e.length), e).slice(0, 1).flatMap((x) => [x, x + "t", x.replace(/n$/, ""), x.replace(/^qabl$/, "qabel"), x === "kontri" ? "kontra" : x]), isPrep, [WITH[m]], 0.6);
    };
    if (w.endsWith(NEG) && w.length > 3) {
      const b = w.slice(0, -1);
      body(b, true);
      if (b.endsWith("hie")) body(b.slice(0, -2) + "a", true); // iħobbhiex: iħobbha + x
      if (b.endsWith("nie")) body(b.slice(0, -2) + "a", true); // ħallewniex: ħallewna + x
    }
    body(w, false);
    return out;
  }

  /**
   * A verb form with a pronoun or the negative -x on the end (ktibtlu, jridhiex), for the dictionary's search: every way of making it from
   * one verb, the likeliest verb first. [] for a word that is something of its own (a headword, or a form that is already explained), and where
   * the ending is more likely a noun's (xogħlu "his work").
   */
  endings(raw: string): Hit[] {
    const w = raw.replace(/[’‘`´]/g, "'").toLowerCase();
    if (w.length < 3 || w.length > 40) return [];
    const itself = this.exact(w);
    if (itself.some((h) => h.head || h.tags.length)) return [];
    // forms.json lists some of these forms with no tags: they are at least known to be of that verb
    const known = new Set(itself.map((h) => h.i));
    const all = this.ended(w).filter((h) => !known.size || known.has(h.i));
    for (const h of all) h.score = this.score(h, raw, w, {});
    all.sort((a, b) => b.score! - a.score! || a.i - b.i);
    const best = all[0];
    if (!best || !this.verb(best.i)) return [];
    return all.filter((h) => this.verb(h.i) && (h.head || h.tags.length > 0) && h.score! > best.score! - 5);
  }

  /** Whether the first meaning of an entry is this English word. */
  private means(i: number, word: string) { return this.rows[i][2].split(/[;,(]/)[0].replace(/^(an?|the|to) /, "").trim() === word; }
  /**
   * Whether an English word, in a text typed without Maltese letters, is rather the Maltese word that it is without its letters. `of`: that
   * word's entries. Hut is ħut "fish" and accident aċċident, but hat isn't the rare ħat "he sewed", and il-car can't be ċar "clear".
   */
  maltesed(english: string, of: readonly number[], art: boolean): boolean {
    return of.some((i) => this.means(i, english) || (this.rows[i][4] < 3 && (!art || this.noun(i))));
  }

  /** The English word a spelling is, without its plural s (penguins, boxes, cities), or undefined. A single letter is one only `beside` another. */
  englishWord(raw: string, beside = false): string | undefined {
    const w = raw.toLowerCase();
    const stems = [w, ...(w.length < 4 || w.endsWith("ss") || !w.endsWith("s") ? [] : [w.slice(0, -1), ...(w.endsWith("ies") ? [w.slice(0, -3) + "y"] : w.endsWith("es") ? [w.slice(0, -2)] : [])])];
    return w.length > 1 || beside ? stems.find((s) => this.english.has(s)) : undefined;
  }

  /**
   * One word in its place. A Maltese word is always Maltese, and so is one typed without its Maltese letters. An English word is English only where
   * the dictionary has nothing but a likeness for it: phone is not poni "pony" (the user, 2026-12-31: people mix English into their Maltese).
   */
  look(raw: string, ctx: Context = {}): Look {
    const got = this.maltese(raw, ctx);
    const word = this.englishWord(raw, ctx.english);
    if (!word) return got;
    const [best] = got.hits;
    // car is ċar only in a text typed without Maltese letters; kin and ax are more likely kien and għax with a mistake, unless more English is around
    const level = best && this.rows[best.i][4];
    const slip = got.kind === "guess" && (!!best.written || (best.far! < LETTERS_ONLY ? ctx.plain && this.maltesed(word, got.hits.map((h) => h.i), !!ctx.art) : (best.far! < ENGLISH_FROM && level < 3) || (raw.length < 4 && best.far! <= SHORT && level === 1 && !ctx.english)));
    const likeness = got.kind === "guess" ? !slip : got.kind === "none" || got.kind === "name";
    // il-boss: no verb follows an article; and flush, bush are not a noun with "your" on it
    const misfit = !likeness && got.kind !== "guess" && got.hits.every((h) => (ctx.art && this.verb(h.i)) || (!!h.parts && !h.near));
    if (!likeness && !misfit) return got;
    return { kind: "english", hits: got.hits.filter((h) => this.means(h.i, word) || this.means(h.i, raw.toLowerCase())).map(({ i }) => ({ i, tags: [], head: true, form: this.rows[i][0] })) };
  }

  /**
   * One word in its place, as Maltese. Returns { kind, hits }: "sure" one word, "many" several with the likeliest first,
   * "guess" a nearby spelling only, "name" probably a name, "none" not in the dictionary.
   */
  private maltese(raw: string, ctx: Context): Look {
    const w = raw.replace(/[’‘`´]/g, "'").toLowerCase();
    if (w.length > 40) return { kind: "none", hits: [] }; // no word is so long, and looking for one like it would take seconds
    const cap = /^[A-ZÀ-ÞĊĠĦŻ]/.test(raw) && !(raw.length > 4 && raw === raw.toUpperCase());
    let hits = this.exact(w);
    let direct = hits.length > 0;
    if (!direct && w.endsWith("'")) { hits = this.exact(w.slice(0, -1)); direct = hits.length > 0; }
    // ħuti, ħutha "my, her brothers and sisters", far more often than "fish"
    const hut = w.match(/^ħut(i|ek|u|ha|na|kom|hom)$/);
    if (hut) return { kind: "sure", hits: [{ i: this.at.get("ħu")!, tags: ["pl"], head: false, form: w, parts: [HAVE.find((x) => x[0] === hut[1])![1]] }] };
    if (/^'i?l$/.test(w)) return { kind: "none", hits: [] };
    // "tahom" can be made of ta and hom, and "kolla" is a rare word: a common word with one usual mistake may be meant (tagħhom, kollha)
    const meant = (over: number, most = 0.62) =>
      [...this.alike(w, most, most > 0.62), ...(most > 0.62 ? this.nearEnded(w, most) : [])].filter((h) => h.far! > 0 && this.rows[h.i][4] <= over && !hits.some((k) => k.i === h.i || fold(k.form) === fold(h.form)));
    // rajtu: the verb with "him" as well as "you saw"; wiċċu: the face, not the rare verb
    const own = this.own(hits);
    const ended = this.ended(w).filter((e) => !hits.some((h) => h.i === e.i) && !(own && this.mainWord(this.rows[e.i][0])));
    if (direct) for (const e of ended) e.cost = e.cost! + (hits.some((h) => h.head || (this.little(h.i) && w.endsWith(NEG))) ? 2.5 : 0.5); // għadux: "no longer", not "say"
    // klinik: a slip for klinika, far likelier than "your rosemary", an uncommon noun that happens to fit with an ending
    const odd = !direct && ended.length > 0 && ended.every((e) => this.noun(e.i) && this.rows[e.i][4] >= RARE);
    if (odd) for (const e of ended) e.cost = e.cost! + 1;
    // tattik, kritik: tattika and kritika without their last letter, not "your" something
    const cut = !direct && w.length > 4 && w.endsWith("ik") ? this.exact(w + "a").filter((h) => h.head && this.noun(h.i)) : [];
    hits = [...hits, ...ended.filter((e) => !direct || this.rows[e.i][4] <= 2)];
    if (hits.length) {
      const f = this.first.get(w);
      for (const h of hits) h.score = this.score(h, raw, w, ctx) + (f && this.rows[h.i][0] === f ? 6 : 0);
      const level = Math.min(...hits.map((h) => this.rows[h.i][4]));
      const other = f || (cap && !ctx.start) ? [] : direct ? (level > 1 ? meant(level - 2) : []) : odd ? meant(level - 2, 0.85) : meant(2);
      // a word that is written correctly stays first, except in a text typed without Maltese letters
      const best = Math.max(...hits.map((h) => h.score!));
      for (const h of other) {
        h.score = this.score({ ...h, form: w, cost: 0 }, raw, w, ctx) - 6 * h.far!;
        if (h.far! < 0.2 && ctx.plain) h.score += 2;
        else if (direct) h.score = Math.min(h.score, best - 0.1);
      }
      hits.push(...other);
      // an everyday word with one letter missing that happens to be another word
      const often = OFTEN.get(w);
      if (often && !ctx.art && !(cap && !ctx.start)) {
        hits = hits.filter((h) => !often.includes(h.form) || !h.near);
        const best = Math.max(...hits.map((h) => h.score!));
        for (const h of this.often(w)) hits.push({ ...h, score: best + 0.5 });
      }
      for (const h of cut) hits = [{ ...h, near: true, far: 0.8, score: Math.max(...hits.map((x) => x.score!)) + 0.1 }, ...hits.filter((x) => x.i !== h.i)];
      hits.sort((a, b) => b.score! - a.score! || a.i - b.i);
      const top = hits[0].score!;
      // the same meaning listed twice (qabel, a preposition and a conjunction) is one reading, not two
      const sense = (h: Hit) => this.rows[h.i][2].split(/[;,(]/)[0].trim();
      const fits: Hit[] = [];
      for (const h of hits) if (h.score! > top - 5.5 && !fits.some((k) => sense(k) === sense(h)) && !(fits[0]?.head && this.rows[h.i][0] === "huwa")) fits.push(h);
      hits = fits.slice(0, 5).map((h) => this.negative(h));
      if ((odd || cut.length) && hits[0].near) return { kind: "guess", hits: hits.slice(0, 3) };
      return { kind: hits.length > 1 ? "many" : "sure", hits };
    }
    if (PLACES.has(w)) return { kind: "name", hits: [] };
    if (OFTEN.has(w)) return { kind: "guess", hits: this.often(w) };
    const near = this.near(raw, w.replace(/[áéíóú]/g, (c) => "àèìòù"["áéíóú".indexOf(c)]), ctx);
    if (near[0]?.written && !near[0].near) return { kind: "sure", hits: near.slice(0, 1) };
    // Marija at the start of a sentence: a name, not a slip for "marida"
    // but Issottomejt is too long, and too like issottomettejt, to be one
    if (cap && !(near.length && near[0].far! <= (ctx.start ? (w.length > 8 ? 0.14 * w.length : 0.6) : 0.3))) return { kind: "name", hits: [] };
    return near.length ? { kind: "guess", hits: near.map((h) => this.negative(h)) } : { kind: "none", hits: [] };
  }

  /**
   * The dictionary lists most negative forms (stajtx) under their verb without saying what they are. This says so: "not", and whose form it is
   * where the verb has the same form without the -x (stajt). Without it, the card would teach the opposite.
   */
  private negative(h: Hit): Hit {
    const [head] = this.rows[h.i];
    // the verb itself is "he", in the past (jistħoqq "he deserves" has no past)
    const he = /^ji?[^aeiou]/.test(head) ? "I3sm" : "P3sm";
    if (h.head && h.parts?.includes("not") && this.verb(h.i)) return { ...h, head: false, tags: [he] };
    if (h.head || h.parts || h.tags.length || !h.form.endsWith(NEG)) return h;
    const b = h.form.slice(0, -1);
    const not = (form: string, tags: string[], parts = ["not"]): Hit => ({ ...h, form, tags, parts, ...(h.near && { written: h.form }) });
    if (!this.verb(h.i)) return h;
    // every form with a person
    const own = this.tags[h.i]?.split(" ") ?? [];
    const all: [string, string[]][] = [[head, [he]]];
    (this.forms[h.i] ?? "").split(" ").forEach((f, k) => /^[PI]/.test(own[k] ?? "") && all.push([f, own[k].split(".").filter((t) => t[0] !== "M")]));
    // the -x moves the stress, so the vowels before it change: kienet, kinitx; jista', jistax; konna, konniex
    const heard = (f: string) => f.replace(/'/g, "").replace(/ie|e/g, "i").replace(/^i(?=[^aiou])/, "");
    const a = b.endsWith("ie") ? b.slice(0, -2) + "a" : b;
    // the present in j- is written with i- too: ikunx, jkunx
    const as = [b, /^i[^aeiou]/.test(a) ? "j" + a.slice(1) : a, a, a.replace(/^j(?=[^aeiou])/, "i")];
    let found: typeof all = [];
    as.forEach((x, k) => { if (!found.length) found = all.filter(([f]) => (k ? heard(f) === heard(x) && !(a !== b && f.endsWith("'")) : f === x)); });
    if (found.length) return not(found[0][0], [...new Set(found.flatMap(([, t]) => t))]);
    // stajnhiex: "it" as well as "not"
    const [ended] = this.ended(h.form).filter((e) => e.i === h.i && e.parts!.includes("not") && (e.head || e.tags.length)).sort((x, y) => x.cost! - y.cost!);
    if (ended) return not(ended.form, ended.head ? [he] : ended.tags.filter((t) => t[0] !== "M"), ended.parts);
    // fittex and other verbs that end in x have forms that only look negative
    return head.endsWith(NEG) ? h : not(h.form, []);
  }

  private score(h: Hit, raw: string, w: string, ctx: Context): number {
    const r = this.rows[h.i];
    const v = r[1] === "v.", n = /^n\./.test(r[1]), adj = r[1] === "aġġ.";
    let s = -1.7 * r[4] + (h.head ? 1.6 : 0) - (h.cost ?? 0) - (h.form !== w && !h.cost ? 0.2 : 0);
    const cap = raw[0] !== raw[0].toLowerCase();
    if (r[0][0] !== r[0][0].toLowerCase()) s += cap ? 3 : -3;
    // an order ("write!") is rarer than "he wrote" or "I write", except where the text gives orders
    if (v && h.tags.length && h.tags.every((t) => t[0] === "M")) s -= 1.2;
    // with no article before it, a word that is also a preposition, a pronoun or a number is usually that:
    // skont "according to", not "discount"
    if (!ctx.art && h.head && (!r[1] || /^(prep|konġ|avv|pron|num)/.test(r[1]))) s += 1.5;
    if (ctx.art) s += n ? 3 : v ? -5 : adj ? 2 : /^num/.test(r[1]) ? 2.5 : 0;
    if (r[0] === "kellu" && /^(għ|gh|)and/.test(w)) s += 3.5; // għandu "he has", before "at his place"
    const p = ctx.prev;
    if (p) {
      if (/^(ta'|t'|ma'|fi|f'|bi|b'|minn|għal|bla|xi|kull|bħala|lejn|sa|żewġ|ħafna|ftit)$/.test(p)) s += n || (r[1] === "pron." && /^(xi|bla)$/.test(p)) ? 2 : v ? -3 : 0;
      if (/^(ma|m'|se|sa|qed|ħa|jien|int|inti|hu|hi|huwa|hija|aħna|intom|huma|biex|kien|kienet|kienu|kont|konna|jista'|tista'|nista'|jistgħu|tistgħu|nistgħu|għandu|għandha|għandhom|m'għandux)$/.test(p)) s += v ? 2 : n ? -1 : 0;
      if (p === "x'") s += v ? 1.5 : 0;
      // the passive: ġie ippruvat "it was proven", not "she tried"
      if (/^(ġie|ġiet|ġew|ġejt|ġejna|ġejtu|[njt]iġ[iu])x?$/.test(p)) s += adj && h.head ? 3 : 0;
    }
    // an adjective or describing word after a word with the article: il-belt il-kbira
    return s;
  }

  private often(w: string): Hit[] {
    const all = this.exact(OFTEN.get(w)!);
    return [{ ...(all.find((h) => h.head) ?? all[0]), near: true, far: 0.5 }];
  }

  /**
   * Whether a spelling is right as it stands: "word" when the dictionary lists it ("name" when it can be a word with a capital, Ingliż; "small"
   * when it is an everyday small word, hu), "ending" when it is a listed form with a pronoun or -x on it. `of`: the entries it belongs to.
   */
  knows(raw: string): { how: "word" | "name" | "small" | "ending"; of: number[] } | null {
    const w = raw.replace(/[’‘`´]/g, "'").toLowerCase();
    const own = this.exact(w);
    const of = own.map((h) => h.i);
    if (own.length) return { of, how: this.mainWord(w) ? "small" : own.some((h) => /^[A-ZĊĠĦŻ]/.test(this.rows[h.i][0])) ? "name" : "word" };
    return w.length > 3 && w.length <= 40 && this.ended(w).length ? { how: "ending", of } : null;
  }

  /** What each spelling sounds like, for the first word that isn't found. */
  private sounds?: Map<string, string[]>;
  private alike(w: string, most: number, wide = false, ok: (x: Found) => boolean = () => true): Hit[] {
    if (!this.sounds) {
      this.sounds = new Map();
      for (const f of this.map.keys()) {
        const k = sound(f);
        const a = this.sounds.get(k);
        if (a) a.push(f);
        else this.sounds.set(k, [f]);
      }
    }
    const best = new Map<number, Hit>();
    const seen = new Set<string>();
    for (const [s, extra] of respelt(w)) {
      const key = sound(s);
      const keys = [key];
      // one more sound, one fewer, another one, or two the wrong way round
      if (wide || s.length < 4)
        for (let i = 0; i <= key.length; i++) {
          keys.push(key.slice(0, i) + "k" + key.slice(i)); // q, which many leave out
          if (key.length < 3) continue;
          keys.push(key.slice(0, i) + key.slice(i + 1), key.slice(0, i) + key[i + 1] + key[i] + key.slice(i + 2));
          for (const c of "aiuklmnprstfx") keys.push(key.slice(0, i) + c + key.slice(i), key.slice(0, i) + c + key.slice(i + 1));
        }
      for (const k of keys)
        for (const f of this.sounds.get(k) ?? []) {
          if (seen.has(s + " " + f)) continue;
          seen.add(s + " " + f);
          const far = extra + distance(s, f);
          if (far > most) continue;
          for (const x of this.map.get(f)!) if (ok(x) && !(best.get(x.i)?.far! <= far)) best.set(x.i, { ...x, form: f, far, near: true });
        }
    }
    return [...best.values()];
  }

  /** Every spelling with what it sounds like and which sounds it has, by its first sound. */
  private starting?: Map<string, { f: string; n: number; has: number }[]>;
  /**
   * Words further from the spelling than alike() looks, for when it finds nothing close: a syllable left out (issottomejt, for issottomettejt),
   * or several mistakes in one word. It compares the word with every spelling that starts with the same sound and has nearly the same sounds.
   */
  private wider(w: string, most: number): Hit[] {
    const has = (k: string) => { let n = 0; for (const c of k) n |= 1 << (c.charCodeAt(0) & 31); return n; };
    if (!this.starting) {
      this.starting = new Map();
      for (const f of this.map.keys()) {
        const k = sound(f);
        const row = { f, n: k.length, has: has(k) };
        const a = this.starting.get(k[0]);
        if (a) a.push(row);
        else this.starting.set(k[0], [row]);
      }
    }
    const best = new Map<number, Hit>();
    for (const [s, extra] of respelt(w)) {
      const k = sound(s);
      const own = has(k);
      for (const { f, n, has: theirs } of this.starting.get(k[0]) ?? []) {
        if (n - k.length > 3 || k.length - n > 2) continue;
        let odd = 0;
        for (let x = own ^ theirs; x; x &= x - 1) odd++;
        if (odd > 3) continue;
        const far = extra + (gap(s, f) ? Math.min(SYLLABLE, distance(s, f)) : distance(s, f));
        if (far > most + 0.25) continue;
        // a common word may be a little further away
        for (const x of this.map.get(f)!) if (far <= most + (this.rows[x.i][4] <= 2 ? 0.25 : 0) && !(best.get(x.i)?.far! <= far)) best.set(x.i, { ...x, form: f, far, near: true });
      }
    }
    return [...best.values()];
  }

  /** A misspelt word with something joined to the front of it: laffarjiet (l-affarijiet), hajghamel (ħa jagħmel). */
  private joined(w: string): Hit[] {
    const out: Hit[] = [];
    const add = (front: string, rest: string, cost: number, ok: (h: Found) => boolean) => {
      if (rest.length < 4) return;
      for (const h of [...this.exact(rest).filter(ok).map((x) => ({ ...x, far: 0 })), ...this.alike(rest, 0.9, rest.length > 5, ok)])
        out.push({ ...h, near: true, far: h.far! + cost, written: front + h.form });
    };
    // ħa, se and ser say that something will happen
    const will = w.match(/^(ħa|ha|se|ser)(?=[jtni])/)?.[1];
    if (will) add((will === "ha" ? "ħa" : will) + " ", w.slice(will.length), 0.4, (h) => this.verb(h.i) && h.tags.some((t) => t[0] === "I"));
    for (let n = 1; n <= 5 && n < w.length - 3; n++) {
      const [a, rest] = [w.slice(0, n), w.slice(n)];
      const art = n > 1 ? articleOf(a) : a === "l" && /^[aeiouàħh]|^għ|^gh/.test(rest) ? "il-" : null;
      if (art && (a.endsWith("l") || a.at(-1) === rest[0])) add(a + "-", rest, 0.4, (h) => !this.verb(h.i));
    }
    return out;
  }

  /** A word with an ending, either of them misspelt: rajtom, minnom, għandom. */
  private nearEnded(w: string, most: number, wide = false): Hit[] {
    const out: Hit[] = [];
    const whole: [string, number][] = [[w, 0]];
    // the h of -hom and -ha isn't heard after most sounds
    if (/[^h]om(x?)$/.test(w)) whole.push([w.replace(/om(x?)$/, "hom$1"), 0.3]);
    if (/[^h]a$/.test(w)) whole.push([w.replace(/a$/, "ha"), 0.45]);
    if (/[^n]nix?$/.test(w)) whole.push([w.replace(/ni(x?)$/, "nni$1"), 0.35]); // tgħini
    for (const [s, extra] of whole)
      for (const e of this.ended(s, (stem) => (stem.length > 1 ? this.alike(stem, Math.min(wide ? 1.2 : 0.9, most), wide && stem.length > 4) : []))) {
        const far = extra + (e.far ?? 0) + 0.12 + 0.1 * e.cost!;
        if (far <= most) out.push({ ...e, far, near: true });
      }
    return out;
  }

  /**
   * What a word that isn't in the dictionary may be, the likeliest first: a usual mistake in a word or in one with an ending (għandom), an
   * article or a short word joined to it (ittifel, bmod), or another small slip.
   */
  private near(raw: string, w: string, ctx: Context): Hit[] {
    const most = Math.min(1.6, 0.3 + 0.16 * w.length);
    const name = raw !== raw.toLowerCase() && raw !== raw.toUpperCase();
    const hits = this.alike(w, most, w.length > 3);
    if (w.length > 2) hits.push(...this.nearEnded(w, most));
    for (let n = 1; n <= 5 && n < w.length - 1; n++) {
      const [a, rest] = [w.slice(0, n), w.slice(n)];
      const art = n > 1 ? articleOf(a) : null;
      const small = n === 1 && ALONE.has(a);
      const el = a === "l" && /^[aeiouàħ]|^għ/.test(rest); // liskola
      if (!el && !(art && (a.endsWith("l") || a.at(-1) === rest[0])) && !small) continue;
      for (const h of this.exact(rest)) if (rest.length > 2 && (small || !this.verb(h.i))) hits.push({ ...h, far: small ? 0.55 : 0.4, written: a + (small ? "'" : "-") + rest });
    }
    // nothing close: look further
    if (w.length > 3 && (!name || ctx.start) && !ENGLISH.test(w) && !hits.some((h) => h.far! <= CLOSE && this.rows[h.i][4] < RARE)) {
      const far = Math.min(2.6, 0.1 + 0.2 * w.length);
      hits.push(...this.wider(w, far), ...this.nearEnded(w, far, true), ...this.joined(w));
    }
    for (const h of hits) h.score = this.score({ ...h, form: w, cost: h.cost ?? 0 }, raw, w, ctx) + (this.first.get(h.form) === this.rows[h.i][0] ? 3 : 0) - 6 * h.far!;
    const out: Hit[] = [];
    for (const h of hits.sort((a, b) => b.score! - a.score! || a.i - b.i)) if (!out.some((x) => x.i === h.i) && h.score! > hits[0].score! - 4) out.push(h);
    return out.slice(0, 3);
  }

  /**
   * An article or a short preposition typed on its own, without its hyphen or apostrophe: it tiġieġa, fit triq, b mod, ma ommi.
   * `first`: likelier than any other word with this spelling.
   */
  private bare(raw: string, next: string | false | undefined): { hit: Hit; word: string; article: boolean; first: boolean } | null {
    if (!next) return null;
    const w = raw.toLowerCase();
    const after = next.toLowerCase();
    const found = (word: string, written: string, article: boolean, first = true) => {
      const i = this.at.get(word) ?? this.at.get(word === "dil-" ? "dan" : word.replace(/l+-$/, ""));
      return i === undefined ? null : { hit: { i, tags: [], head: true, form: word, written }, word, article, first };
    };
    // a noun, and nothing a verb's particle could stand before
    const thing = () => {
      const hits = [...this.exact(after), ...this.ended(after)];
      return hits.some((h) => this.noun(h.i)) && !hits.some((h) => this.verb(h.i));
    };
    // fic, iz: typed without the dot
    // min "who", and very often minn "from" with one n
    if (w === "min") return thing() || after !== next ? found("minn", "minn", false, after !== next) : null;
    for (const s of [w, w.replace(/c/g, "ċ").replace(/z/g, "ż"), w.replace(/^gh/, "għ").replace(/^g(?=o)/, "ġ")]) {
      const art = articleOf(s);
      if (!art || ITSELF.test(s) || (/^(d[ai]|bħa)/.test(s) && this.map.has(s)) || (raw === "San" && after !== next)) continue; // San Niklaw
      const last = s.at(-1)!;
      if (last !== "l" && fold(last) !== fold(after[0])) continue;
      if (EITHER.test(s)) return thing() ? found(art, s + "-", true, false) : null;
      return found(art, s + "-", true);
    }
    const alone = ALONE.get(w);
    if (alone) return found(alone, w + "'", false);
    if (w === "ma" && thing()) return found("ma'", "ma'", false);
    // ta "gave" is right too, but not before a name
    if (w === "ta" && !/^(il|lil|l)$/.test(after)) return found("ta'", "ta'", false, after !== next);
    return null;
  }

  /** The whole text, each word looked up with the words around it. */
  read(text: string): Token[] {
    // some programs copy ż as a z and a dot
    const ts = tokens(text.normalize("NFC"));
    let prev: string | null = null;
    let art = false;
    let start = true;
    let english = false;
    const plain = !/[ċġħżĊĠĦŻ]/.test(text);
    for (const [n, t] of ts.entries()) {
      if (t.art) { art = true; prev = t.art; continue; }
      if (t.join) { prev = t.join + "'"; art = false; continue; }
      if (!t.w) {
        if (/[.!?:\n“"•*–]/.test(t.t)) { start = true; prev = null; art = false; }
        else if (/[,;()/]/.test(t.t)) { prev = null; art = false; }
        continue;
      }
      const next = /^(-?[ \u00a0]+|-)$/.test(ts[n + 1]?.t ?? "") ? ts.slice(n + 2, n + 4).find((x) => x.t !== "-") : undefined;
      const bare = this.bare(t.t, next?.w ? next.t : t.t.toLowerCase() === "min" && next?.art ? "Il" : undefined);
      t.look = this.look(t.t, { prev, art, start, plain, english });
      english = t.look.kind === "english";
      if (bare) {
        const own = t.look.kind === "sure" || t.look.kind === "many" ? t.look.hits.filter((h) => h.i !== bare.hit.i) : [];
        const hits = bare.first ? [bare.hit, ...own] : [...own, bare.hit];
        t.look = { kind: hits.length > 1 ? "many" : "sure", hits };
        if (bare.first) {
          prev = bare.word;
          art = bare.article;
          start = false;
          continue;
        }
      }
      prev = t.t.replace(/[’‘]/g, "'").toLowerCase();
      art = false;
      start = false;
    }
    return ts;
  }
  /** The dictionary's entry for an article or a joined short word. */
  small(t: Token): { w: string; m: string } {
    if (t.art === "il-") return { w: "il-", m: "the" };
    if (t.art) return this.at.has(t.art) ? { w: t.art, m: this.rows[this.at.get(t.art)!][2] } : { w: MEAN[t.art]?.[0] ?? t.art, m: MEAN[t.art]?.[1] ?? "the" };
    const [w, m] = JOIN[t.join!];
    return { w, m };
  }
}

/** What a form's tags say, in order: its number or gender, then who does it and when. The words for them are in lib/i18n. */
export type FormNote = { kind: "pl" | "f" | "m" | "one" | "dual" | "coll" | "comp" } | { kind: "past" | "present" | "order"; who: Person[] };
export type Person = "1s" | "2s" | "3s" | "3sm" | "3sf" | "1p" | "2p" | "3p";
const PEOPLE: readonly string[] = ["1s", "2s", "3s", "3sm", "3sf", "1p", "2p", "3p"];
const KIND: Record<string, "pl" | "f" | "m" | "one" | "dual" | "coll" | "comp"> = { pl: "pl", f: "f", m: "m", one: "one", sing: "one", dual: "dual", coll: "coll", comp: "comp" };
export function formNotes(tags: readonly string[]): FormNote[] {
  const out: FormNote[] = [];
  for (const kind of new Set(tags.flatMap((t) => KIND[t] ?? []))) out.push({ kind });
  for (const [letter, kind] of [["P", "past"], ["I", "present"], ["M", "order"]] as const) {
    const who = tags.filter((t) => /^[PIM][123]/.test(t) && t[0] === letter).map((t) => t.slice(1).replace("mf", ""));
    const people = [...new Set(who)].filter((p): p is Person => PEOPLE.includes(p));
    if (people.length) out.push({ kind, who: people });
  }
  return out;
}
