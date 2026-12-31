// data/dizzjunarju/word-pages.json: the word pages' extras from Ġabra (scripts/build-word-pages.mjs).
import { describe, expect, it } from "vitest";
import words from "../data/dizzjunarju/words.json";
import file from "../data/dizzjunarju/word-pages.json";
import verbTables from "../data/source/verb-tables.json";
import builtTables from "../data/source/verb-tables-built.json";
import searchForms from "../data/dizzjunarju/forms.json";
import rulings from "../data/source/word-page-examples.json";
import { buildEntries, type WordRow } from "../lib/dizzjunarju-book";
import { wordSlug } from "../lib/word-href";
import { MONTHS, siteSpelling } from "../scripts/build-word-pages.mjs";

type Cell = [string, string];
type Extra = {
  ex?: [number, string][];
  fm?: [string, string][];
  vn?: string;
  vb?: { perf: Cell[]; impf: Cell[]; imp: Cell[]; fut?: Cell[] };
};
const data = file as unknown as { v: number; source: string; words: Record<string, Extra> };
const entries = buildEntries(words as WordRow[]);
const bySlug = new Map(entries.map((e) => [wordSlug(e.w, e.hn), e]));
const meaningsOf = (slug: string) => bySlug.get(slug)!.gloss.split(";").map((s) => s.trim()).filter(Boolean);
const all = Object.entries(data.words);

const PERSONS = ["p1 sg", "p2 sg", "p3 sg m", "p3 sg f", "p1 pl", "p2 pl", "p3 pl"];
const wordCount = (s: string) => s.split(/\s+/).filter((t) => /\p{L}/u.test(t)).length;

describe("word-pages.json", () => {
  it("has the agreed shape", () => {
    expect(data.v).toBe(1);
    expect(data.source).toMatch(/^gabra_data_\d{4}-\d{2}-\d{2}$/);
    expect(all.length).toBeGreaterThan(1000);
    for (const [slug, x] of all) {
      expect(Object.keys(x).length, slug).toBeGreaterThan(0);
      for (const k of Object.keys(x)) expect(["ex", "fm", "vn", "vb"], `${slug}: ${k}`).toContain(k);
      for (const v of Object.values(x)) if (Array.isArray(v)) expect(v.length, slug).toBeGreaterThan(0);
    }
  });

  it("numbers words spelt the same as the book does (row[5] is buildEntries' hn)", () => {
    const seen = new Set<string>();
    for (const e of entries) {
      const slug = wordSlug(e.w, e.hn);
      expect(seen.has(slug), slug).toBe(false);
      seen.add(slug);
    }
    const counts = new Map<string, number>();
    for (const e of entries) counts.set(e.w.toLocaleLowerCase("mt"), (counts.get(e.w.toLocaleLowerCase("mt")) ?? 0) + 1);
    for (const e of entries) expect(e.hn > 0, e.w).toBe(counts.get(e.w.toLocaleLowerCase("mt"))! > 1);
  });

  it("only has the book's words", () => {
    for (const [slug] of all) expect(bySlug.has(slug), slug).toBe(true);
  });

  it("gives examples under meanings the entry has, in the shape the rules ask for", () => {
    const rejected = new Set<string>((rulings.rejected as string[]).map(siteSpelling));
    for (const [slug, x] of all) {
      if (!x.ex) continue;
      const n = meaningsOf(slug).length;
      expect(x.ex.length, slug).toBeLessThanOrEqual(3);
      const per = new Map<number, number>();
      for (const [i, s] of x.ex) {
        expect(Number.isInteger(i) && i >= 0 && i < n, `${slug}: meaning ${i} of ${n}`).toBe(true);
        per.set(i, (per.get(i) ?? 0) + 1);
        expect(s, slug).toMatch(/^\p{Lu}/u);
        expect(s, slug).toMatch(/[.!?]$/);
        expect(s, slug).not.toMatch(/\d/);
        expect(s, slug).not.toMatch(/["“”«»()[\]…]|\s[.,;:!?]| -\p{L}/u);
        expect(wordCount(s), `${slug}: ${s}`).toBeGreaterThanOrEqual(5);
        expect(wordCount(s), `${slug}: ${s}`).toBeLessThanOrEqual(25);
        expect(rejected.has(s), `${slug}: rejected by the user: ${s}`).toBe(false);
      }
      for (const k of per.values()) expect(k, slug).toBeLessThanOrEqual(2);
    }
  });

  it("publishes only examples that were read or approved", () => {
    const approved = rulings.approved as string[];
    const passed = new Set<string>([...(rulings.read as string[]), ...approved].map(siteSpelling));
    const out = new Set((rulings.readOut as [string, string][]).map(([s]) => siteSpelling(s)));
    for (const [slug, x] of all)
      for (const [, s] of x.ex ?? []) {
        expect(passed.has(s), `${slug}: not read: ${s}`).toBe(true);
        expect(out.has(s) && !approved.map(siteSpelling).includes(s), `${slug}: left out on reading: ${s}`).toBe(false);
      }
  });

  it("has complete verb tables, on verbs, headed by the headword, only where Wiktionary confirmed or gave them, or the user accepted them", () => {
    const confirmed = new Set(rulings.verbsConfirmed as string[]);
    const given = verbTables.tables as Record<string, { vb: unknown }>;
    for (const [reason, slugs] of Object.entries(rulings.verbsHeld))
      for (const slug of slugs) expect(data.words[slug]?.vb, `${slug}: held back, ${reason}`).toBeUndefined();
    for (const slug of Object.keys(given)) {
      expect(confirmed.has(slug), `${slug}: in both lists`).toBe(false);
      expect(data.words[slug]?.vb, slug).toEqual(given[slug].vb);
    }
    const own = builtTables.own as Record<string, Record<string, string[]>>;
    for (const [slug, t] of Object.entries(own)) {
      expect(slug in builtTables.tables || slug in given || confirmed.has(slug), `${slug}: in two lists`).toBe(false);
      const vb = data.words[slug]?.vb as Record<string, Cell[]>;
      expect(Object.fromEntries(Object.entries(vb).map(([a, cells]) => [a, cells.map(([, f]) => f)])), slug).toEqual(t);
    }
    const built = builtTables.tables as Record<string, string>;
    for (const [slug, forms] of Object.entries(built)) {
      expect(confirmed.has(slug) || slug in given, `${slug}: in two lists`).toBe(false);
      const vb = data.words[slug]?.vb;
      expect(vb && [...vb.perf, ...vb.impf, ...vb.imp].map(([, f]) => f.replace(" / ", "/")).join(" "), slug).toBe(forms);
    }
    for (const [slug, x] of all) {
      if (!x.vb || slug in own) continue;
      expect(confirmed.has(slug) || slug in given || slug in built, `${slug}: table not confirmed`).toBe(true);
      const e = bySlug.get(slug)!;
      expect(e.pos, slug).toBe("v.");
      expect(x.vb.perf.map(([w]) => w), slug).toEqual(PERSONS);
      expect(x.vb.impf.map(([w]) => w), slug).toEqual(PERSONS);
      expect(x.vb.imp.map(([w]) => w), slug).toEqual(["p2 sg", "p2 pl"]);
      for (const [, f] of [...x.vb.perf, ...x.vb.impf, ...x.vb.imp]) expect(f, slug).toMatch(/^[a-zàèìòùċġħż'-]+( \/ [a-zàèìòùċġħż'-]+)?$/);
      expect(x.vb.perf[2][1], slug).toBe(e.w.toLocaleLowerCase("mt"));
    }
  });

  it("finds every form of a verb table, and every loan verb's form, by the search", () => {
    const found = new Map(entries.map((e) => [wordSlug(e.w, e.hn), new Set([e.w.toLocaleLowerCase("mt"), ...searchForms[e.ri].split(" ")])]));
    const missing: string[] = [];
    const look = (slug: string, forms: string[]) => forms.forEach((f) => found.get(slug)?.has(f) || missing.push(`${slug}: ${f}`));
    for (const [slug, x] of all) if (x.vb) look(slug, [...x.vb.perf, ...x.vb.impf, ...(x.vb.imp ?? []), ...(x.vb.fut ?? [])].flatMap(([, f]) => f.split(" / ")).map((f) => f.split(" ").at(-1)!));
    for (const [slug, forms] of Object.entries(builtTables.search as Record<string, string>)) look(slug, forms.split(" "));
    expect(missing).toEqual([]);
  });

  it("finds loan verbs by the spelling with u, where the o loses its stress", () => {
    const formsOf = (w: string) => searchForms[entries.find((e) => e.w === w)!.ri].split(" ");
    for (const [w, f] of [["ipprova", "jippruvaw"], ["ivvota", "jivvutaw"], ["informa", "jinfurmaw"], ["informa", "tinfurma"], ["imbotta", "jimbuttaw"]]) expect(formsOf(w), f).toContain(f);
  });

  it("links verbal nouns to a verb that has a table, never a verb to itself", () => {
    for (const [slug, x] of all) {
      if (!x.vn) continue;
      expect(x.vn, slug).not.toBe(slug);
      expect(bySlug.get(slug)!.pos, slug).not.toBe("v.");
      expect(data.words[x.vn]?.vb, `${slug} -> ${x.vn}`).toBeDefined();
    }
  });

  it("labels forms with Ġabra's labels, never the headword itself", () => {
    for (const [slug, x] of all)
      for (const [f, label] of x.fm ?? []) {
        expect(f, slug).not.toBe(bySlug.get(slug)!.w.toLocaleLowerCase("mt"));
        expect(label, `${slug}: ${f}`).toMatch(/^(sg|pl|coll|sgv|sp|pl_pl|pl_ind|pl_det)( (m|f|mf))?$/);
      }
  });

  it("writes the site's spellings in the sentences: anki, months in small letters", () => {
    const month = new RegExp(`(?<!^|[.!?:]\\s*)(?<![\\p{L}'’-])(${MONTHS.map((m) => m[0].toLocaleUpperCase("mt") + m.slice(1)).join("|")})(?![\\p{L}])`, "u");
    for (const [slug, x] of all)
      for (const [, s] of x.ex ?? []) {
        expect(s, slug).not.toMatch(/(^|[^\p{L}])(anke|Anke|ġieb|Ġieb|turnavit|paġama)(?![\p{L}])/u);
        expect(s.slice(1), `${slug}: ${s}`).not.toMatch(month);
      }
  });
});

describe("siteSpelling", () => {
  it("changes the user's spellings and the months, nothing else", () => {
    expect(siteSpelling("Kienet miegħu dejjem, anke fl-hemm li ġarrab.")).toBe("Kienet miegħu dejjem, anki fl-hemm li ġarrab.");
    expect(siteSpelling("Anke bżar aħmar mimli bir-ross naf nagħmel.")).toBe("Anki bżar aħmar mimli bir-ross naf nagħmel.");
    expect(siteSpelling("F’Mejju li għadda, waqt serata.")).toBe("F’mejju li għadda, waqt serata.");
    expect(siteSpelling("Bejn Jannar u Marzu ta’ din is-sena.")).toBe("Bejn jannar u marzu ta’ din is-sena.");
    expect(siteSpelling("kien f'Ġunju, u f’Diċembru.")).toBe("kien f'ġunju, u f’diċembru.");
    // a sentence that starts with a month keeps its capital, here and after a full stop
    expect(siteSpelling("Diċembru, bix-xita tiegħu, kien xahar sabiħ.")).toBe("Diċembru, bix-xita tiegħu, kien xahar sabiħ.");
    expect(siteSpelling("Għadda. April wasal.")).toBe("Għadda. April wasal.");
    // whole words only; a name like Aprile and the word anke inside another are left alone
    expect(siteSpelling("Ġie Aprile u ħareġ ankesa.")).toBe("Ġie Aprile u ħareġ ankesa.");
    expect(siteSpelling("ĠIEB")).toBe("ĠIEB");
  });
});
