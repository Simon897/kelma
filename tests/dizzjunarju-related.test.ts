import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import formRows from "../data/dizzjunarju/forms.json";
import rows from "../data/dizzjunarju/words.json";
import testSet from "../data/source/related-search-test.json";
import { attachForms, buildEntries, searchExact, wantsRelated, type WordRow } from "../lib/dizzjunarju-book";
import { fromTable, makeNear, mayBeInTable, NEAR_MIN, nearRows, parseEnglish, parseVectors, tableRows, wordsCheck } from "../lib/dizzjunarju-related";

const ents = buildEntries(rows as WordRow[]);
attachForms(ents, formRows as string[]);
const file = readFileSync(new URL("../public/dizzjunarju-search/embeddings.bin", import.meta.url));
const vectors = parseVectors(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, ents.length)!;
const near = makeNear(vectors, ents);
/** What the dropdown would show as related words for a Maltese query (it shows four). */
const related = (q: string) => {
  const r = searchExact(ents, q);
  return near.near(r.same ?? []).filter((i) => !r.hits.includes(i)).map((i) => ents[i].w);
};

describe("dizzjunarju related words for Maltese words", () => {
  it("reads the vectors file, which matches the word list", () => {
    expect(vectors).not.toBeNull();
    expect(vectors.senses).toBeGreaterThan(ents.length);
  });

  it("knows which hits are the Maltese word typed", () => {
    const r = searchExact(ents, "tabib");
    expect(r.same?.map((i) => ents[i].w)).toContain("tabib");
    expect(searchExact(ents, "physician").same).toEqual([]);
    // a form counts too: qtates is the plural of qattus
    expect(searchExact(ents, "qtates").same?.map((i) => ents[i].w)).toContain("qattus");
    // the start of a word isn't the word
    expect(searchExact(ents, "tabi").same).toEqual([]);
  });

  it("finds the obvious related words", () => {
    // wider since 2026-12-25: closer new words come first (pet and felin at qattus; matriċi, kolleġġjata and ekkleżjali at knisja;
    // dermatologu and dentist at doctor), and by one place more after that day's 751 words (vespri at knisja, kardjologu at doctor)
    expect(related("tabib").slice(0, 4)).toContain("mediku");
    // in the first ten, not the four shown: medicine and specialists go before it (2026-12-22, and more since 2026-12-25)
    expect(related("tabib").slice(0, 10)).toContain("kirurgu");
    expect(related("baħar").slice(0, 4)).toContain("oċean");
    expect(related("qattus").slice(0, 8)).toEqual(expect.arrayContaining(["pejxu", "kelb"]));
    expect(related("knisja").slice(0, 9)).toContain("kleru");
  });

  it("leaves out the word itself and its forms", () => {
    for (const q of ["tabib", "qattus", "qtates", "dar", "ħmar"]) {
      const own = new Set((searchExact(ents, q).same ?? []).map((i) => ents[i].w));
      for (const w of related(q)) expect(own.has(w), `${q}: ${w}`).toBe(false);
    }
    // qattusa (a she-cat) has qattus among its forms, or the other way round: either way it is the same word
    expect(related("qattus")).not.toContain("qattusa");
  });

  it("follows a word's first meaning, and each headword spelt the same in turn", () => {
    // dar is "house" (the first entry shown) as well as "to turn" and "to dwell"
    expect(related("dar")[0]).toBe("residenza");
    // ħmar is "donkey" and "to blush": related words for both, among the four shown (mogħża "goat" fell under the cut-off on 2026-12-23)
    const hmar = related("ħmar").slice(0, 4);
    expect(hmar).toEqual(expect.arrayContaining(["annimal", "staħa"]));
  });

  it("uses a word's own headwords, not the words it is a form of too", () => {
    // triq is "street", and also a form of raq "to spit": no spitting
    expect(searchExact(ents, "triq").same?.map((i) => ents[i].w)).toEqual(["triq"]);
    expect(related("triq")).not.toContain("beżaq");
  });

  it("keeps out meanings that are only a little alike", () => {
    // qattus "cat" and katastrofiku share only letters
    expect(related("qattus")).not.toContain("katastrofiku");
    expect(NEAR_MIN).toBeGreaterThan(0.55);
  });

  it("ranks by closeness, then commoner words first", () => {
    // two made-up meanings: row 0's vector points the same way as row 1's, row 2 the other way
    const dim = 384;
    const owner = new Uint16Array([0, 1, 2]);
    const v = new Int8Array(3 * dim);
    v[0] = 127;
    v[dim] = 127;
    v[2 * dim] = -127;
    const found = nearRows({ entries: 3, senses: 3, owner, vectors: v }, [0], new Set([0]), () => 1);
    expect(found).toEqual([1]);
  });

  it("needs no language model: Maltese queries don't ask for one", () => {
    for (const q of ["tabib", "baħar", "qattus"]) expect(wantsRelated(searchExact(ents, q))).toBe(false);
  });

  it("finds related words for most of the test set's Maltese words", () => {
    const maltese = testSet.queries.filter((t) => t.kind === "maltese");
    // the first six since 2026-12-25 (five before): xatt "shore" went from fifth to sixth at baħar
    const hit = maltese.filter((t) => related(t.q).slice(0, 6).some((w) => t.expect.includes(w.toLocaleLowerCase("mt"))));
    expect(hit.length / maltese.length).toBeGreaterThanOrEqual(0.7);
  });
});

describe("dizzjunarju related words for English words, worked out in advance", () => {
  const text = readFileSync(new URL("../public/dizzjunarju-search/english.txt", import.meta.url), "utf8");
  const table = parseEnglish(text, ents.length)!;
  const byRow = new Map(ents.map((e, i) => [e.ri, i]));
  /** The table's entries for a query, closest first. */
  const inTable = (q: string) => (tableRows(table, q) ?? []).map((row) => ents[byRow.get(row)!].w);
  /** What the dropdown would show as related words for an English query from the table (it shows four). */
  const fromTheTable = (q: string) => {
    const r = searchExact(ents, q);
    return (tableRows(table, q) ?? []).map((row) => byRow.get(row)!).filter((i) => !r.hits.includes(i)).map((i) => ents[i].w);
  };

  it("was built from this words.json (rerun scripts/build-dizzjunarju-english.mjs if not)", () => {
    expect(table).not.toBeNull();
    expect(text.split("\n")[0]).toBe(`en ${rows.length} ${wordsCheck(rows as unknown[][])}`);
    expect(parseEnglish(text, ents.length + 1)).toBeNull();
  });

  it("has the 20,000 commonest words, each with 12 entries of the dictionary", () => {
    expect(table.size).toBe(20000);
    // one expect for the whole table: one for each of its 240,000 entries came close to the 5 s limit
    const bad = [...table].filter(([w, found]) => !/^[a-z]+$/.test(w) || found.length !== 12 || ![...found].every((row) => row >= 0 && row < rows.length));
    expect(bad).toEqual([]);
    // common words; names and slang that WordNet doesn't list stay out (it lists john, "a toilet")
    for (const w of ["house", "doctor", "physician", "sea", "beautiful", "run"]) expect(table.has(w), w).toBe(true);
    for (const w of ["london", "michael", "sarah", "paris", "gonna"]) expect(table.has(w), w).toBe(false);
  });

  it("answers one English word, not a phrase", () => {
    expect(tableRows(table, "physician")).not.toBeNull();
    expect(tableRows(table, "  Physician ")).toEqual(tableRows(table, "physician"));
    expect(tableRows(table, "the room where you cook")).toBeNull();
    expect(tableRows(table, "xqzwv")).toBeNull();
    expect(mayBeInTable("physician")).toBe(true);
    expect(mayBeInTable("ice cream")).toBe(false);
  });

  it("takes a plural's singular when the plural isn't in the table", () => {
    for (const [plural, one] of [["doctors", "doctor"], ["boxes", "box"], ["cities", "city"]]) {
      if (!table.has(plural)) expect(tableRows(table, plural), plural).toEqual(table.get(one));
    }
    // a word ending in ss isn't a plural
    if (!table.has("pinkness")) expect(tableRows(table, "pinkness")).toBeNull();
  });

  it("finds the obvious related words", () => {
    // doctor and physician are in tabib's meaning, so tabib is a direct match and the related words are the rest
    expect(fromTheTable("physician").slice(0, 4)).toContain("mediku");
    expect(fromTheTable("doctor").slice(0, 6)).toEqual(expect.arrayContaining(["psikjatra", "pazjent"]));
    expect(inTable("puppy").slice(0, 5)).toEqual(expect.arrayContaining(["ġeru"]));
  });

  it("does as well as the model on the test set's one-word English searches", () => {
    const english = testSet.queries.filter((t) => t.kind !== "maltese" && tableRows(table, t.q));
    expect(english.length).toBeGreaterThanOrEqual(40);
    // measured as the 2026-12-14 test did: the table's own list, before direct matches are taken out
    const hit = english.filter((t) => inTable(t.q).slice(0, 5).some((w) => t.expect.includes(w.toLocaleLowerCase("mt"))));
    // 39 of 41 when it was built (the model: 0.86 on all 50)
    expect(hit.length / english.length).toBeGreaterThanOrEqual(0.9);
  });

  it("fetches the table, not the model, and gives entry indexes", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      return new Response(text);
    });
    try {
      const found = await fromTable("physician", ents);
      expect(found?.map((i) => ents[i].w)).toContain("tabib");
      expect(await fromTable("someone who looks after sheep", ents)).toBeNull();
      expect(asked).toEqual(["/dizzjunarju-search/english.txt"]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
