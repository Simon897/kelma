import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { AllWordsFooter, AllWordsLink } from "../components/AllWordsLink";
import { ALPHABET } from "../lib/dizzjunarju-book";
import { AZ, AZ_PER_PAGE, azHref, azLetters, azPage, azPages, azSlug, azUrl, letterOf } from "../lib/word-index";
import { wordHref, wordSlug } from "../lib/word-href";
import { allSlugs, bookEntries, isCanonical, titleOf } from "../lib/word-page";
import { azDescription, azIndexTitle, azJsonLd, azTitle } from "../lib/word-seo";
import { SITE_URL } from "../lib/site";

const slugs = allSlugs();
const pages = azPages().map(([l, p]) => azPage(l, p)!);
const links = pages.flatMap((d) => d.items);

describe("the A–Z index", () => {
  it("has the book's 30 letters, in its order (għ and ie are letters, ġ before g, ż before z)", () => {
    expect(azLetters().map((l) => l.letter)).toEqual(ALPHABET);
    expect(azLetters().find((l) => l.letter === "għ")!.count).toBeGreaterThan(0);
    expect(azPage("ie")!.items.every(([w]) => w.toLowerCase().startsWith("ie"))).toBe(true);
    expect(azPage("i")!.items.some(([w]) => w.toLowerCase().startsWith("ie"))).toBe(false);
  });

  it("lists every entry exactly once, in book order, letter by letter", () => {
    const { ents } = bookEntries();
    const own = new Set(ents.filter((e) => e.hn === 0).map((e) => e.w));
    const entries = links.filter(([w, hn]) => hn > 0 || own.has(w)); // all but the shared spellings' pages
    expect(entries.map(([w, hn]) => wordSlug(w, hn))).toEqual(ents.map((e) => wordSlug(e.w, e.hn)));
  });

  it("links every page search engines should index, and only pages that exist", () => {
    const linked = links.map(([w, hn]) => wordSlug(w, hn));
    expect(new Set(linked).size).toBe(linked.length);
    const pagesSet = new Set(slugs);
    for (const s of linked) expect(pagesSet.has(s), s).toBe(true);
    expect(new Set(linked)).toEqual(new Set(slugs.filter(isCanonical)));
    // a shared spelling's page comes just before its words; a capitalised twin (Ingliż) is left out
    const at = linked.indexOf("għajn");
    expect(linked.slice(at, at + 3)).toEqual(["għajn", "għajn-1", "għajn-2"]);
    expect(linked).toContain("ingliż");
    expect(linked).not.toContain("Ingliż");
  });

  it("splits a long letter into even pages of at most AZ_PER_PAGE links", () => {
    for (const d of pages) expect(d.items.length, `${d.letter} ${d.page}`).toBeLessThanOrEqual(AZ_PER_PAGE);
    const t = azLetters().find((l) => l.letter === "t")!;
    expect(t.pages).toBeGreaterThan(1);
    const sizes = pages.filter((d) => d.letter === "t").map((d) => d.items.length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    expect(azPage("t", 0)).toBeNull();
    expect(azPage("t", t.pages + 1)).toBeNull();
    expect(azPage("c")).toBeNull(); // no c in Maltese
    // previous and next run through every page in order
    expect(pages[0].prev).toBeNull();
    expect(pages.at(-1)!.next).toBeNull();
    for (let i = 1; i < pages.length; i++) expect(pages[i].prev).toEqual([pages[i - 1].letter, pages[i - 1].page]);
  });

  it("has addresses no word can take, encoded like the word pages'", () => {
    expect(slugs).not.toContain(AZ);
    expect(azSlug()).toBe("a-z");
    expect(azSlug("għ")).toBe("a-z/għ");
    expect(azSlug("t", 2)).toBe("a-z/t/2");
    expect(azHref("għ")).toBe("/dizzjunarju/a-z/g%C4%A7");
    expect(azUrl("t", 2)).toBe(`${SITE_URL}/dizzjunarju/a-z/t/2`);
    expect(letterOf("g%C4%A7")).toBe("għ");
    expect(letterOf("ħ")).toBe("ħ");
  });

  it("gives every page its own title, unlike any word page's, and a description", () => {
    const titles = [azIndexTitle(), ...pages.map(azTitle)];
    expect(new Set(titles).size).toBe(titles.length);
    const words = new Set(slugs.map((s) => titleOf(s)));
    for (const t of titles) expect(words.has(t), t).toBe(false);
    expect(azTitle(azPage("għ")!)).toBe("Maltese words starting with GĦ · Dizzjunarju · Kelmtejn");
    expect(azTitle(azPage("t", 2)!)).toMatch(/^Maltese words starting with T \(2\/\d\) · /);
    for (const d of pages) expect(azDescription(d).length, d.letter).toBeLessThanOrEqual(200);
    const ld = azJsonLd(azPage("t", 2)!);
    const crumbs = (ld["@graph"][1] as { itemListElement: { name: string; item: string }[] }).itemListElement;
    expect(crumbs.map((c) => c.name)).toEqual(["Kelmtejn", "Dizzjunarju", "A–Z", expect.stringMatching(/^T \(2\/\d\)$/)]);
    expect(crumbs[3].item).toBe(`${SITE_URL}/dizzjunarju/a-z/t/2`);
  });

  it("is linked from the footer, as a plain link, in both languages", () => {
    expect(renderToStaticMarkup(createElement(AllWordsLink, { lang: "mt" }))).toBe('<a href="/dizzjunarju/a-z">Il-kliem kollu</a>');
    expect(renderToStaticMarkup(createElement(AllWordsFooter, { lang: "en" }))).toContain('href="/dizzjunarju/a-z"');
    expect(wordHref("għajn")).toBe("/dizzjunarju/g%C4%A7ajn");
  });
});

