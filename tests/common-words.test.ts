import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFooter } from "../components/SiteFooter";
import { commonWords } from "../lib/common-words";
import { sitemapEntries } from "../lib/sitemap";
import { COMMON_PATH } from "../lib/word-href";
import { wordPageData } from "../lib/word-page";
import { COMMON_DESCRIPTION, COMMON_TITLE, TITLE_MAX } from "../lib/word-seo";

const words = commonWords().flatMap((g) => g.words);

describe("the page of 100 common Maltese words", () => {
  it("has 100 different words, as its title says", () => {
    expect(new Set(words.map((x) => x.w)).size).toBe(100);
    expect(COMMON_TITLE).toMatch(/^100 /);
    expect(COMMON_TITLE.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(COMMON_DESCRIPTION).toContain(`${words.length - 3} more`);
  });

  it("the English beside each word is in the dictionary's own meaning of it, and is given once", () => {
    for (const x of words) {
      const d = wordPageData(x.of ?? x.w, x.hn)!;
      const meaning = d.meanings.find((m) => new RegExp(`\\b${x.en}\\b`).test(m));
      expect(meaning, `${x.w}: ${d.meanings.join("; ")}`).toBeDefined();
      if (x.of) expect(meaning).toContain(x.w);
    }
    expect(new Set(words.map((x) => x.en)).size).toBe(100);
  });

  it("is in the sitemap, and in the English footer only", () => {
    expect(sitemapEntries(true, []).map((e) => e.url)).toContain(`https://kelmtejn.mt${COMMON_PATH}`);
    expect(renderToStaticMarkup(createElement(SiteFooter, { lang: "en" }))).toContain(`href="${COMMON_PATH}"`);
    expect(renderToStaticMarkup(createElement(SiteFooter, { lang: "mt" }))).not.toContain(COMMON_PATH);
  });
});
