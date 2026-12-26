/**
 * Finds the dictionary word behind each word of a Maltese text, for the reader on /malti: articles, pronoun endings,
 * the negative -x, and the words around it. No DOM and no data in here. Measured on 2026-12-26 on three texts it wasn't
 * tuned on: 406 of 436 words found, about 4 with the wrong meaning first (judged by Claude, not a native speaker).
 */
import type { WordRow } from "./dizzjunarju-book";

type Found = { /** row in words.json */ i: number; tags: string[]; /** the headword itself, not a form of it */ head: boolean };
/** `parts`: what the endings add, in English; `near`: only a similar spelling. */
export type Hit = Found & { form: string; parts?: string[]; near?: boolean; /** how it is usually written, when the text left out its hyphen or apostrophe */ written?: string; cost?: number; score?: number };
/** "sure" one word, "many" several with the likeliest first, "guess" a similar spelling only, "name" probably a name, "none" not in the dictionary. */
export type Look = { kind: "sure" | "many" | "guess" | "name" | "none"; hits: Hit[] };
/** A piece of the text: a word (`w`, with what it was found to be), an article or a joined short word before one, or what is between. */
export type Token = { t: string; w?: true; art?: string; join?: string; look?: Look };
type Context = { prev?: string | null; art?: boolean; start?: boolean };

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
 * dan, dar and the rest of da-, di- and bħal are words too.
 */
const ITSELF = /^(mar|sar|lil|għax|minn|miss|mitt|miżż|għadd|għass|għaxx|għażż|lixx|liżż|d[ai].+|bħa.+)$/;
/** These can be either: min "who" or "from the" (min-nies), għad "still" or "for the" (għad-dar). */
const EITHER = /^(min|għad)$/;
/** Joined short words typed without their apostrophe: b mod, f dan, x inhu, m għandux. */
const ALONE: Record<string, string> = { b: "bi", f: "fi", x: "xi", m: "ma" };

/** Text as pieces: { t } for what is between words, { t, w: true } for a word, { t, art } for an article before one. */
export function tokens(text: string): Token[] {
  const out: Token[] = [];
  const L = "A-Za-zÀ-ÖØ-öø-ÿĀ-ž";
  const re = new RegExp(`[${L}]+(?:['’‘][${L}]+)*['’‘]?(?:-(?=[${L}0-9]))?`, "g");
  let at = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > at) out.push({ t: text.slice(at, m.index) });
    let t = m[0];
    at = m.index + t.length;
    let tail = "";
    // a closing quotation mark is not the apostrophe of ta', ma', tista'
    if (/['’‘]$/.test(t) && /['‘]/.test(text[m.index - 1] || "")) { tail = t.slice(-1); t = t.slice(0, -1); }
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
  if (cons(w[0]) && cons(w[1]) && w[1] !== "ħ") r.push("i" + w);
  if (w[0] === "w" && cons(w[1])) r.push("u" + w.slice(1));
  if (w[0] === "u" && cons(w[1])) r.push("w" + w.slice(1));
  if (/^i?m[mbp]/.test(w)) r.push(w.replace(/^i?m/, "n"), w.replace(/^i?m/, "in")); // mmorru
  return r;
}

/** ma' "with" changes its shape before a pronoun, and the dictionary doesn't list the forms. */
const WITH_MA: Record<string, string> = { miegħi: "me", miegħek: "you", miegħu: "him, it", magħha: "her, it", magħna: "us", magħkom: "you", magħhom: "them" };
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
  if (b.endsWith("i") && n > 3) r.push(b.slice(0, -1) + "a", b.slice(0, -1)); // tidħl-i-lhom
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
  private at = new Map<string, number>();

  /** `forms` and `tags` are forms.json and form-tags.json, in step with `rows`; `first` is form-first.json. */
  constructor(rows: readonly WordRow[], forms: readonly string[], tags: readonly string[], first: Record<string, string>) {
    this.rows = rows;
    this.first = new Map(Object.entries(first));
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
  }
  private verb(i: number) { return this.rows[i][1] === "v."; }
  private noun(i: number) { return /^n\./.test(this.rows[i][1]); }

  private exact(w: string): Hit[] {
    let a = this.map.get(w);
    if (a) return a.map((x) => ({ ...x, form: w }));
    for (const s of starts(w)) if ((a = this.map.get(s))) return a.map((x) => ({ ...x, form: s }));
    return [];
  }

  /** The word with a pronoun or the negative -x on the end. */
  private ended(w: string): Hit[] {
    const out: Hit[] = [];
    const seen = new Set<string>();
    const take = (stems: string[], ok: (h: Hit) => boolean, parts: string[], cost: number) => {
      stems.forEach((s, k) => {
        if (s.length < 2) return;
        for (const h of this.exact(s)) if (ok(h) && !seen.has(h.i + parts.join())) { seen.add(h.i + parts.join()); out.push({ ...h, parts, cost: cost + (k ? 0.4 : 0) }); }
      });
    };
    const isVerb = (h: Hit) => this.verb(h.i);
    const isNoun = (h: Hit) => this.noun(h.i);
    const isPrep = (h: Hit) => h.head && PREPS.has(this.rows[h.i][0]);
    const body = (b: string, neg: boolean) => {
      const x = neg ? ["not"] : [];
      if (neg) take([b, ...verbStems(b, "x").slice(1), ...(b.endsWith("ie") ? [b.slice(0, -2) + "a"] : [])], (h) => !isNoun(h), x, 1);
      for (const [e, m] of TO) {
        if (!b.endsWith(e) || b.length - e.length < 2) continue;
        const s = b.slice(0, -e.length);
        take(verbStems(s, e), isVerb, [m, ...x], 1.2);
        for (const [d, dm] of [["hu", "it"], ["hie", "it"], ["hom", "them"], ["u", "it"]]) if (s.endsWith(d) && s.length - d.length > 2) take(verbStems(s.slice(0, -d.length), d), isVerb, [dm, m, ...x], 1.8);
      }
      for (const [e, m] of OBJ) if (b.endsWith(e) && b.length - e.length >= 2) take(verbStems(b.slice(0, -e.length), e), (h) => isVerb(h) && !(e === "u" && h.tags.some((t) => /p/.test(t))), [m, ...x], 1.4);
      if (neg) return;
      for (const [e, m] of HAVE) if (b.endsWith(e) && b.length - e.length >= 2) take(nounStems(b.slice(0, -e.length), e), isNoun, [m], e === "i" || e === "u" ? 1.6 : 1.3);
      for (const [e, m] of HAVE) if (b.endsWith(e) && b.length - e.length >= 2) take(nounStems(b.slice(0, -e.length), e).slice(0, 1).flatMap((x) => [x, x + "t", x.replace(/n$/, ""), x.replace(/^qabl$/, "qabel"), x === "kontri" ? "kontra" : x]), isPrep, [WITH[m]], 0.6);
    };
    if (w.endsWith(NEG) && w.length > 3) {
      const b = w.slice(0, -1);
      body(b, true);
      if (b.endsWith("hie")) body(b.slice(0, -2) + "a", true); // iħobbhiex: iħobbha + x
      if (b.endsWith("nie")) { body(b.slice(0, -2) + "i", true); body(b.slice(0, -2) + "a", true); }
    }
    body(w, false);
    return out;
  }

  /**
   * One word in its place. Returns { kind, hits }: "sure" one word, "many" several with the likeliest first,
   * "guess" a nearby spelling only, "name" probably a name, "none" not in the dictionary.
   */
  look(raw: string, ctx: Context = {}): Look {
    const w = raw.replace(/[’‘]/g, "'").toLowerCase();
    const cap = /^[A-ZÀ-ÞĊĠĦŻ]/.test(raw);
    let hits = this.exact(w);
    let direct = hits.length > 0;
    if (!direct && w.endsWith("'")) { hits = this.exact(w.slice(0, -1)); direct = hits.length > 0; }
    if (WITH_MA[w]) return { kind: "sure", hits: [{ i: this.at.get("ma'")!, tags: [], head: true, form: "ma'", parts: [WITH_MA[w]] }] };
    // ħuti, ħutha "my, her brothers and sisters", far more often than "fish"
    const hut = w.match(/^ħut(i|ek|u|ha|na|kom|hom)$/);
    if (hut) return { kind: "sure", hits: [{ i: this.at.get("ħu")!, tags: ["pl"], head: false, form: w, parts: [HAVE.find((x) => x[0] === hut[1])![1]] }] };
    if (/^'i?l$/.test(w)) return { kind: "none", hits: [] };
    // rajtu: the verb with "him" as well as "you saw"; wiċċu: the face, not the rare verb
    const ended = this.ended(w).filter((e) => !hits.some((h) => h.i === e.i));
    if (direct) for (const e of ended) e.cost = e.cost! + (hits.some((h) => h.head) ? 2.5 : 0.5);
    hits = [...hits, ...ended.filter((e) => !direct || this.rows[e.i][4] <= 2)];
    if (hits.length) {
      const f = this.first.get(w);
      for (const h of hits) h.score = this.score(h, raw, w, ctx) + (f && this.rows[h.i][0] === f ? 6 : 0);
      hits.sort((a, b) => b.score! - a.score! || a.i - b.i);
      const top = hits[0].score!;
      // the same meaning listed twice (qabel, a preposition and a conjunction) is one reading, not two
      const sense = (h: Hit) => this.rows[h.i][2].split(/[;,(]/)[0].trim();
      const fits: Hit[] = [];
      for (const h of hits) if (h.score! > top - 5.5 && !fits.some((k) => sense(k) === sense(h)) && !(fits[0]?.head && this.rows[h.i][0] === "huwa")) fits.push(h);
      hits = fits.slice(0, 5);
      return { kind: hits.length > 1 ? "many" : "sure", hits };
    }
    if (cap && !ctx.start) return { kind: "name", hits: [] };
    const near = this.near(w);
    // Marija at the start of a sentence: a name, not a slip for "marida"
    if (cap && !near.some((h) => fold(h.form) === fold(w))) return { kind: "name", hits: [] };
    return near.length ? { kind: "guess", hits: near } : { kind: cap ? "name" : "none", hits: [] };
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
    if (r[0] === "kellu" && w.startsWith("għand")) s += 2; // għandu "he has", before "at his place"
    const p = ctx.prev;
    if (p) {
      if (/^(ta'|t'|ma'|fi|f'|bi|b'|minn|għal|bla|xi|kull|bħala|lejn|sa|żewġ|ħafna|ftit)$/.test(p)) s += n || (r[1] === "pron." && /^(xi|bla)$/.test(p)) ? 2 : v ? -3 : 0;
      if (/^(ma|m'|se|sa|qed|ħa|jien|int|inti|hu|hi|huwa|hija|aħna|intom|huma|biex|kien|kienet|kienu|kont|konna|jista'|tista'|nista'|jistgħu|tistgħu|nistgħu|għandu|għandha|għandhom|m'għandux)$/.test(p)) s += v ? 2 : n ? -1 : 0;
      if (p === "x'") s += v ? 1.5 : 0;
    }
    // an adjective or describing word after a word with the article: il-belt il-kbira
    return s;
  }

  /** Spellings close to a word that wasn't found: the same without Maltese letters (hobz, ħobż), else one letter away. */
  private near(w: string): Hit[] {
    const k = fold(w);
    const out: Hit[] = [];
    const take = (f: string) => {
      for (const x of this.map.get(f)!) if (!out.some((h) => h.i === x.i)) out.push({ ...x, form: f, near: true });
    };
    for (const f of this.folded.get(k) ?? []) take(f);
    if (!out.length) for (const s of starts(k)) for (const f of this.folded.get(s) ?? []) take(f);
    if (!out.length && k.length >= 5) {
      const seen = new Set<string>();
      const abc = "abcdefghijklmnopqrstuvwxz";
      const tryIt = (s: string) => { if (!seen.has(s)) { seen.add(s); for (const f of this.folded.get(s) ?? []) take(f); } };
      for (let i = 0; i <= k.length; i++) {
        tryIt(k.slice(0, i) + k.slice(i + 1));
        for (const c of abc) { tryIt(k.slice(0, i) + c + k.slice(i)); if (i < k.length) tryIt(k.slice(0, i) + c + k.slice(i + 1)); }
      }
    }
    return out.sort((a, b) => this.rows[a.i][4] - this.rows[b.i][4]).slice(0, 2);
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
      const i = this.at.get(word) ?? this.at.get(word.replace(/l+-$/, ""));
      return i === undefined ? null : { hit: { i, tags: [], head: true, form: word, written }, word, article, first };
    };
    // a noun, and nothing a verb's particle could stand before
    const thing = () => {
      const hits = [...this.exact(after), ...this.ended(after)];
      return hits.some((h) => this.noun(h.i)) && !hits.some((h) => this.verb(h.i));
    };
    // fic, iz: typed without the dot
    for (const s of [w, w.replace(/c/g, "ċ").replace(/z/g, "ż")]) {
      const art = articleOf(s);
      if (!art || ITSELF.test(s) || (raw === "San" && after !== next)) continue; // San Niklaw
      const last = s.at(-1)!;
      if (last !== "l" && fold(last) !== fold(after[0])) continue;
      if (EITHER.test(s)) return thing() ? found(art, s + "-", true, false) : null;
      return found(art, s + "-", true);
    }
    if (ALONE[w]) return found(ALONE[w], w + "'", false);
    if (w === "ma" && thing()) return found("ma'", "ma'", false);
    if (w === "ta" && thing()) return found("ta'", "ta'", false, false);
    return null;
  }

  /** The whole text, each word looked up with the words around it. */
  read(text: string): Token[] {
    const ts = tokens(text);
    let prev: string | null = null;
    let art = false;
    let start = true;
    for (const [n, t] of ts.entries()) {
      if (t.art) { art = true; prev = t.art; continue; }
      if (t.join) { prev = t.join + "'"; art = false; continue; }
      if (!t.w) {
        if (/[.!?:\n“"•*–]/.test(t.t)) { start = true; prev = null; art = false; }
        else if (/[,;()/]/.test(t.t)) { prev = null; art = false; }
        continue;
      }
      const next = /^(-?[ \u00a0]+|-)$/.test(ts[n + 1]?.t ?? "") ? ts.slice(n + 2, n + 4).find((x) => x.t !== "-") : undefined;
      const bare = this.bare(t.t, next?.w && next.t);
      t.look = this.look(t.t, { prev, art, start });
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
