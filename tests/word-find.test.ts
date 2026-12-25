// The search box on the word pages (lib/word-find.ts): what it offers, and where Enter goes.
import { describe, expect, it } from "vitest";
import forms from "../data/dizzjunarju/forms.json";
import rows from "../data/dizzjunarju/words.json";
import { attachForms, buildEntries, type WordRow } from "../lib/dizzjunarju-book";
import { enterHref, findWords } from "../lib/word-find";
import { parseWordSlug } from "../lib/word-href";
import { pageOf } from "../lib/word-page";

const ents = buildEntries(rows as unknown as WordRow[]);
attachForms(ents, forms as string[]);
const enter = (typed: string) => {
  const { found } = findWords(ents, typed);
  return decodeURIComponent(enterHref(found[0], typed)).replace(/^.*\/dizzjunarju\//, "");
};

describe("the word pages' search box", () => {
  it("finds a word by its spelling, by another form and by its meaning", () => {
    expect(enter("ktieb")).toBe("ktieb");
    expect(enter("kotba")).toBe("ktieb");
    expect(findWords(ents, "kotba").found[0].via).toBe("kotba");
    expect(findWords(ents, "dog").found.map((f) => f.w)).toContain("kelb");
  });

  it("opens the page that lists them all for a spelling several words share", () => {
    expect(enter("għajn")).toBe("għajn");
    expect(findWords(ents, "għajn").found.slice(0, 2).map((f) => f.hn)).toEqual([1, 2]);
  });

  it("only guesses when nothing was found, and offers nothing for nonsense", () => {
    expect(findWords(ents, "ktieb").guess).toBe(false);
    expect(findWords(ents, "zzzzqq").found).toEqual([]);
  });

  it("never leads to a page that doesn't exist", () => {
    const shared = ents.filter((e) => e.hn === 2).filter((_, i) => i % 40 === 0);
    for (const e of [...shared, ...ents.filter((_, i) => i % 900 === 0)]) {
      const slug = enter(e.w);
      expect(pageOf(slug), `${e.w} -> ${slug}`).toBeTruthy();
      expect(parseWordSlug(slug)).toBeTruthy();
    }
  }, 30_000); // some 35 whole searches: 2 seconds, but over the usual 5 on a busy computer
});
