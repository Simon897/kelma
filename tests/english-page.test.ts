import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COMMON } from "../lib/english-answers";
import { ENGLISH_WORDS, englishPageData } from "../lib/english-page";
import { wordPageData } from "../lib/word-page";
import { englishDescription, englishJsonLd } from "../lib/word-seo";
import { splitSitemap } from "../scripts/after-build.mjs";

const pages = ENGLISH_WORDS.map((en) => englishPageData(en)!);

describe("the pages of English words with several answers", () => {
  it("every word keeps to the user's rule: common, two everyday words with it as first meaning, a heading of its own each", () => {
    const common = readFileSync("public/dizzjunarju-search/english.txt", "utf8").split("\n").slice(1, COMMON + 1).map((l) => l.split(" ", 1)[0]);
    for (const p of pages) {
      expect(common, p.en).toContain(p.en);
      const first = p.answers.filter((a) => new RegExp(`\\b${p.en}\\b`, "i").test(a.meanings[0]));
      expect(first.length, p.en).toBeGreaterThanOrEqual(2);
      for (const a of p.answers) {
        expect(a.meanings.join("; ").toLowerCase(), `${p.en}: ${a.w}`).toContain(p.en);
        expect(wordPageData(a.w, a.hn)!.tier, `${p.en}: ${a.w}`).toBeLessThanOrEqual(3);
      }
      expect(new Set(p.answers.map((a) => a.sense.toLowerCase())).size, p.en).toBe(p.answers.length);
    }
  });

  it("the title and the sentence under it answer the search", () => {
    const light = englishPageData("light")!;
    expect(light.title).toBe("Light in Maltese: dawl, ħafif, xegħel · Kelmtejn");
    expect(englishDescription(light)).toBe("Light in Maltese is dawl (what you see by), ħafif (not heavy) or xegħel (to switch on).");
    expect(englishDescription(englishPageData("check")!)).toContain("(from the bank, a cheque)");
    expect(light.others.map(([w]) => w)).toContain("leġġer");
    expect(new Set(pages.map((p) => p.title)).size).toBe(pages.length);
    expect(englishJsonLd(light)["@graph"]).toHaveLength(2 + 3);
    expect(englishPageData("toString")).toBeNull();
  });

  it("a meaning written by hand is marked, as on the word's own page", () => {
    expect(englishPageData("miss")!.answers.map((a) => a.handWritten)).toEqual([true, false, false]);
  });

  it("each answer's own page links back", () => {
    for (const p of pages) for (const a of p.answers) expect(wordPageData(a.w, a.hn)!.oneOf, `${p.en}: ${a.w}`).toContainEqual([p.en, p.answers.length]);
    expect(wordPageData("ilma")!.oneOf).toEqual([]);
  });

  it("they have a sitemap file of their own, so Search Console counts them apart", () => {
    const url = (p: string) => `<url><loc>https://kelmtejn.mt/${p}</loc></url>`;
    const s = splitSitemap(`<urlset>${["en", "en/in-maltese/light", "dizzjunarju/dawl"].map(url).join("")}</urlset>`)!;
    expect(s.parts.map((p) => [p.name, p.count])).toEqual([["pages", 1], ["english", 1], ["words-1", 1]]);
  });
});
