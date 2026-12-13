import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import formRows from "../data/dizzjunarju/forms.json";
import rows from "../data/dizzjunarju/words.json";
import testSet from "../data/source/related-search-test.json";
import { attachForms, buildEntries, searchExact, wantsRelated, type WordRow } from "../lib/dizzjunarju-book";
import { makeNear, NEAR_MIN, nearRows, parseVectors } from "../lib/dizzjunarju-related";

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
    expect(related("tabib").slice(0, 4)).toEqual(expect.arrayContaining(["mediku", "kirurgu"]));
    expect(related("baħar").slice(0, 4)).toContain("oċean");
    expect(related("qattus").slice(0, 4)).toEqual(expect.arrayContaining(["pejxu", "kelb"]));
    expect(related("knisja").slice(0, 6)).toContain("kleru");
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
    expect(related("dar")[0]).toBe("abitazzjoni");
    // ħmar is "donkey" and "to blush": related words for both
    const hmar = related("ħmar").slice(0, 4);
    expect(hmar).toEqual(expect.arrayContaining(["mogħża", "staħa"]));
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
    const hit = maltese.filter((t) => related(t.q).slice(0, 5).some((w) => t.expect.includes(w.toLocaleLowerCase("mt"))));
    expect(hit.length / maltese.length).toBeGreaterThanOrEqual(0.7);
  });
});
