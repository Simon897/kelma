import { readdirSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import words from "../data/dizzjunarju/words.json";
import { getEntry } from "../lib/answers";
import { azPages } from "../lib/word-index";
import { IDIOMS } from "../lib/idioms";
import { INDEXED } from "../lib/routes";
import { LAUNCHED, SITE_URL } from "../lib/site";
import { SITEMAP_MAX, sitemapEntries } from "../lib/sitemap";
import { wordPageMetadata } from "../lib/metadata";
import { parseWordSlug, wordHref, wordSlug } from "../lib/word-href";
import { ENGLISH_WORDS } from "../lib/english-page";
import englishLists from "../data/source/english-answers.json";
import { allSlugs, isCanonical, maltaToday, pageOf, pageSlugs, SAMPLE_SLUGS, titleOf, wordPageData, type SpellingPageData } from "../lib/word-page";
import { ldJson, spellingDescription, spellingJsonLd, TITLE_MAX, wordDescription, wordJsonLd, wordTitle } from "../lib/word-seo";

// The games' days come from lib/game-days.ts (the games' side). For kitba and għajn a stand-in, with a day
// still to come and days for each of għajn's words; every other word gets its real days.
vi.mock("../lib/game-days", async (real) => {
  const actual = await real<typeof import("../lib/game-days")>();
  return {
    ...actual,
    gameDaysFor: (spelling: string, today: string) =>
      spelling === "kitba"
        ? [
            { game: "kelma", number: 38, date: "2026-11-05", hn: 0 },
            { game: "gherq", number: null, date: "2026-12-01", hn: 0 },
            { game: "kelma", number: 120, date: "2027-01-26", hn: 0 },
          ]
        : spelling === "għajn"
          ? [
              { game: "wordOfDay", number: null, date: "2026-10-10", hn: 0 },
              { game: "fil", number: null, date: "2026-11-22", hn: 2 },
            ]
          : actual.gameDaysFor(spelling, today),
  };
});

type Row = [string, string, string, string, number, number];
const rows = words as unknown as Row[];
const slugs = allSlugs();

describe("addresses", () => {
  it("every entry has one page, at its own address, and the addresses are unique (capitals count)", () => {
    const all = new Set(slugs); // a set: searching the list for every word took over 5 seconds
    expect(all.size).toBe(slugs.length);
    for (const [w, , , , , hn] of rows) {
      const slug = wordSlug(w, hn);
      expect(all.has(slug), slug).toBe(true);
      expect(parseWordSlug(slug)).toEqual([w, hn]);
    }
    expect(slugs).toContain("Ingliż-1");
    expect(slugs).toContain("ingliż-2");
  });

  it("spelling pages exist exactly for the spellings of numbered words (numbers run across capitals)", () => {
    const words = new Set(rows.map(([w, , , , , hn]) => wordSlug(w, hn)));
    const spellings = slugs.filter((s) => !words.has(s));
    const numbered = new Set(rows.filter((r) => r[5] > 0).map((r) => r[0]));
    expect(new Set(spellings)).toEqual(numbered);
    // every spelling shared by several words (case-sensitive) is among them: 525 on 2026-12-20
    const count = new Map<string, number>();
    for (const [w] of rows) count.set(w, (count.get(w) ?? 0) + 1);
    for (const [w, n] of count) if (n > 1) expect(numbered.has(w), w).toBe(true);
  });

  it("wordHref of any book spelling leads to a page", () => {
    const built = new Set(slugs);
    for (const [w] of rows) expect(built.has(wordSlug(w)), w).toBe(true);
    expect(wordHref("għajn", 2)).toBe("/dizzjunarju/g%C4%A7ajn-2");
  });

  it("no page address is taken by a page of the site's own under /dizzjunarju", () => {
    for (const dir of ["app/(mt)/dizzjunarju", "app/(en)/en/dizzjunarju"]) {
      const taken = readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith("["))
        .map((e) => e.name);
      for (const name of taken) expect(slugs, `${dir}/${name}`).not.toContain(name);
    }
    expect(slugs).toContain("antik"); // the bookshelf prototype moved to /prototip/kotba/antik for it
  });

  it("a local build makes the sample; GitHub Actions or WORD_PAGES=all make every page", () => {
    expect(pageSlugs({})).toEqual(SAMPLE_SLUGS);
    expect(pageSlugs({ WORD_PAGES: "sample" })).toEqual(SAMPLE_SLUGS);
    expect(pageSlugs({ CI: "true" })).toEqual(slugs);
    expect(pageSlugs({ WORD_PAGES: "all" })).toEqual(slugs);
    for (const s of SAMPLE_SLUGS) expect(pageOf(s, "2026-12-20"), s).not.toBeNull();
  });
});

describe("word page data", () => {
  it("kitba: meanings, root family in book order, neighbours", () => {
    const d = wordPageData("kitba", 0, "2026-12-19")!;
    expect(d.meanings[0]).toBe("writing");
    expect(d.root).toBe("k-t-b");
    expect(d.family.map(([w]) => w)).toEqual(["kitba", "kiteb", "kittieb", "kittiebi", "ktejjeb", "ktib", "ktieb", "nkiteb"]);
    expect(d.prev?.[0]).toBe("kitarrist");
    expect(d.next?.[0]).toBe("kiteb");
    expect(d.forms.flatMap(([, fs]) => fs)).toContain("kitbiet");
  });

  it("shows a game day only once it has passed, by the Malta date", () => {
    // Kelma's days carry the answer as the game spelt it, for its tiles
    expect(wordPageData("kitba", 0, "2026-12-19")!.days).toEqual([
      ["kelma", 38, "2026-11-05", getEntry(37)!.word],
      ["gherq", 0, "2026-12-01"],
    ]);
    expect(wordPageData("kitba", 0, "2026-11-04")!.days).toEqual([]);
    // today's puzzles are still being played: a day shows from the next day's build
    expect(wordPageData("kitba", 0, "2026-11-05")!.days).toEqual([]);
    expect(wordPageData("kitba", 0, "2027-01-26")!.days.at(-1)).toEqual(["gherq", 0, "2026-12-01"]);
    expect(wordPageData("kitba", 0, "2027-01-27")!.days.at(-1)).toEqual(["kelma", 120, "2027-01-26", getEntry(119)!.word]);
    // 23:30 UTC on 25 January is already 26 January in Malta (UTC+1): the daily rebuild runs then
    expect(maltaToday(new Date("2027-01-25T23:30:00Z"))).toBe("2027-01-26");
    expect(maltaToday(new Date("2026-07-01T22:30:00Z"))).toBe("2026-07-02"); // summer time, UTC+2
    expect(maltaToday(new Date("2026-07-01T21:30:00Z"))).toBe("2026-07-01");
  });

  it("real game days go to the entry they meant: Nofsinhar¹ (spelt alone in its case), barra¹", () => {
    expect(wordPageData("Nofsinhar", 1, "2026-12-20")!.days).toEqual([["fil", 0, "2026-12-15"]]);
    for (const slug of ["Nofsinhar", "nofsinhar"]) expect((pageOf(slug, "2026-12-20")!.data as SpellingPageData).days, slug).toEqual([]);
    expect(wordPageData("nofsinhar", 2, "2026-12-20")!.days).toEqual([]);
    const barra = wordPageData("barra", 1, "2026-12-20")!.days;
    expect(barra.length).toBe(10);
    expect(barra.every(([g]) => g === "sellum")).toBe(true);
    expect((pageOf("barra", "2026-12-20")!.data as SpellingPageData).days).toEqual([]);
  });

  it("a word with no root has no family", () => {
    const d = wordPageData("kif", 0, "2026-12-20")!;
    expect(d.root).toBe("");
    expect(d.family).toEqual([]);
  });

  it("words spelt the same are told apart by their number; a game day is on the page of the word it meant", () => {
    const one = wordPageData("għajn", 1, "2026-12-20")!;
    const two = wordPageData("għajn", 2, "2026-12-20")!;
    expect(one.meanings[0]).toBe("spring (water)");
    expect(two.meanings[0]).toBe("eye");
    expect(one.days).toEqual([]);
    expect(two.days).toEqual([["fil", 0, "2026-11-22"]]);
    // each links to the others and to the spelling's page, so no page is left without a link in
    expect(one.homographs).toEqual([["għajn", 1], ["għajn", 2]]);
    expect(one.spelling).toBe("għajn");
    expect(wordPageData("Ingliż", 1, "2026-12-20")!).toMatchObject({ homographs: [["Ingliż", 1], ["ingliż", 2]], spelling: "ingliż" });
    expect(wordPageData("kitba", 0, "2026-12-20")!).toMatchObject({ homographs: [], spelling: null });
    const page = pageOf("għajn", "2026-12-20");
    expect(page?.kind).toBe("spelling");
    const s = page!.data as SpellingPageData;
    expect(s.words.map(([w, hn]) => wordSlug(w, hn))).toEqual(["għajn-1", "għajn-2"]);
    expect(s.days).toEqual([["wordOfDay", 0, "2026-10-10"]]);
    expect(wordPageData("no-such-word")).toBeNull();
    expect(pageOf("għajn-3")).toBeNull();
  });

  it("spellings that differ only by capitals share one list, and point search engines to the lowercase page", () => {
    const upper = pageOf("Ingliż", "2026-12-20")!.data as SpellingPageData;
    const lower = pageOf("ingliż", "2026-12-20")!.data as SpellingPageData;
    expect(upper.words).toEqual(lower.words);
    expect(upper.words.map(([w, hn]) => wordSlug(w, hn))).toEqual(["Ingliż-1", "ingliż-2"]);
    expect(upper.canonical).toBe("ingliż");
    expect(lower.canonical).toBe("ingliż");
    expect(isCanonical("ingliż")).toBe(true);
    expect(isCanonical("Ingliż")).toBe(false);
    expect(isCanonical("Ingliż-1")).toBe(true);
    // sinjur¹, sinjur², Sinjur³
    expect((pageOf("sinjur", "2026-12-20")!.data as SpellingPageData).words.map(([w, hn]) => `${w}${hn}`)).toEqual(["sinjur1", "sinjur2", "Sinjur3"]);
  });

  it("same meaning: whole meanings, word for word, family left out", () => {
    const kitba = wordPageData("kitba", 0, "2026-12-20")!;
    // ktib also means "writing", but it's in kitba's family, which has its own list
    expect(kitba.sameMeaning.map(([w]) => w)).not.toContain("ktib");
    expect(wordPageData("sabiħ", 0, "2026-12-20")!.sameMeaning.map(([w]) => w)).toContain("gustuż");
  });

  it("forms: the book's, then the search's others for non-verbs; a verb lists none (its search forms include other stems')", () => {
    const sabih = wordPageData("sabiħ", 0, "2026-12-20")!;
    expect(new Map(sabih.forms).get("f")).toContain("sabiħa");
    expect(new Map(sabih.forms).get("pl")).toContain("sbieħ");
    const sab = wordPageData("sab", 0, "2026-12-20")!;
    expect(sab.forms.flatMap(([, fs]) => fs)).not.toContain("nstab"); // nsab's
  });

  it("close in meaning: up to 6, leaving out the word, its family and its same-meaning words", () => {
    for (const slug of ["kitba", "tabib", "qattus", "sabiħ"]) {
      const p = pageOf(slug, "2026-12-20")!;
      if (p.kind !== "word") throw new Error(slug);
      const d = p.data;
      expect(d.near.length, slug).toBeGreaterThan(0);
      expect(d.near.length).toBeLessThanOrEqual(6);
      const key = ([w, hn]: [string, number, ...unknown[]]) => `${w}#${hn}`;
      const taken = new Set([key([d.w, d.hn]), ...d.family.map(key), ...d.sameMeaning.map(key)]);
      for (const n of d.near) expect(taken.has(key(n)), `${slug}: ${n[0]}`).toBe(false);
    }
  });

  it("the data sent to each page stays small", () => {
    for (const slug of SAMPLE_SLUGS) {
      const size = JSON.stringify(pageOf(slug, "2026-12-20")!.data).length;
      expect(size, slug).toBeLessThan(8000);
    }
  });
});

describe("search metadata", () => {
  const kitba = wordPageData("kitba", 0, "2026-12-20")!;

  it("titles: the word and its first meanings, under 60 characters, ending with the site", () => {
    const title = wordTitle(kitba.w, kitba.meanings);
    expect(title).toBe("kitba: writing, handwriting · Maltese dictionary · Kelmtejn");
    expect(kitba.title).toBe(title);
    expect(title.length).toBeLessThanOrEqual(TITLE_MAX);
    // a long first meaning is cut at a word, never dropped
    const taa = wordPageData("ta'", 0, "2026-12-20")!;
    expect(wordTitle(taa.w, taa.meanings)).toMatch(/^ta': of · Maltese dictionary · Kelmtejn$/);
    expect(wordTitle("x", ["a very long meaning that goes on and on well past what fits"])).toMatch(/^x: a very long meaning… · Maltese/);
  });

  it("a word that answers an English one says so in its title, description and data", () => {
    const water = wordPageData("ilma", 0, "2026-12-20")!;
    expect(water.english).toBe("water");
    expect(water.title).toBe("ilma: water in Maltese · Kelmtejn");
    expect(wordDescription(water)).toMatch(/^Water in Maltese is ilma, masculine noun\./);
    expect(wordPageData("nanna", 0, "2026-12-20")!.title).toBe("nanna: grandmother in Maltese · Kelmtejn");
    expect(wordPageData("xita", 2, "2026-12-20")!.title).toBe("xita: rain in Maltese · Kelmtejn");
    expect(wordPageData("xita", 1, "2026-12-20")!.english).toBeNull(); // the verb
  });

  it("an English word is answered by one page only, never a sensitive word's, and every exception is still needed", () => {
    const answered = new Set<string>();
    for (const slug of slugs) {
      const english = titleOf(slug)!.match(/^\S+: (.+) in Maltese · Kelmtejn$/)?.[1];
      if (!english) continue;
      expect(answered.has(english), english).toBe(false);
      answered.add(english);
    }
    expect(answered.size).toBeGreaterThan(600);
    for (const several of ["light", "spring", "old", "saw", "suicide", ...englishLists.skip, ...ENGLISH_WORDS]) expect(answered.has(several), several).toBe(false);
    for (const w of englishLists.also) expect(answered.has(w), w).toBe(true);
  });

  it("a very long word still gets a readable meaning in its title", () => {
    const long = "ħ".repeat(70);
    const title = wordTitle(long, ["a meaning of some length, cut where it must be"]);
    expect(title).toMatch(new RegExp(`^${long}: a meaning of… · Maltese dictionary · Kelmtejn$`));
    expect(wordTitle(long, ["x"])).toBe(`${long}: x · Maltese dictionary · Kelmtejn`);
    expect(wordTitle(long, [""])).toBe(`${long}:  · Maltese dictionary · Kelmtejn`);
  });

  it("every page's title is its own, across all the pages (a word spelt the same says which)", () => {
    const seen = new Map<string, string>();
    for (const slug of slugs) {
      const title = titleOf(slug)!;
      expect(title, slug).toBeTruthy();
      expect(seen.get(title), `${slug}: ${title}`).toBeUndefined();
      seen.set(title, slug);
    }
    expect(seen.size).toBe(slugs.length);
    // a spelling's page counts its words, so it never matches one of them
    expect(titleOf("għajn")).toBe("għajn (2 words): spring (water) · Maltese dictionary · Kelmtejn");
    expect(titleOf("amerikan")).not.toBe(titleOf("amerikan-1"));
    // words spelt the same with the same first meanings add their part of speech, then their number
    expect(titleOf("soċjalist-1")).not.toBe(titleOf("soċjalist-2"));
    expect(titleOf("soċjalist-1")).toMatch(/^soċjalist \(/);
  });

  it("descriptions: meanings, plural, root family", () => {
    expect(wordDescription(kitba)).toMatch(/^kitba, Maltese feminine noun: writing; handwriting;/);
    expect(wordDescription(kitba)).toContain("Root k-t-b, like kiteb, kittieb, kittiebi and more.");
    expect(wordDescription(wordPageData("tabib", 0, "2026-12-20")!)).toContain("Plural tobba.");
    const s = pageOf("għajn", "2026-12-20")!.data as SpellingPageData;
    expect(s.title).toBe("għajn (2 words): spring (water) · Maltese dictionary · Kelmtejn");
    expect(spellingDescription(s)).toBe("2 Maltese words are spelt għajn: 1. feminine noun, spring (water); source. 2. feminine noun, eye; the evil eye.");
  });

  it("canonical: the page's own address in full, percent-encoded; no hreflang; indexed only after launch", () => {
    const m = wordPageMetadata({ canonical: "għajn-1", title: "t", description: "d" });
    expect(m.alternates).toEqual({ canonical: `${SITE_URL}/dizzjunarju/g%C4%A7ajn-1` });
    expect(m.robots).toEqual({ index: LAUNCHED, follow: true });
    expect(m.openGraph).toMatchObject({ url: `${SITE_URL}/dizzjunarju/g%C4%A7ajn-1`, locale: "mt_MT", siteName: "Kelmtejn" });
    expect(JSON.stringify(m.openGraph)).toContain(`${SITE_URL}/og/dizzjunarju.png`);
    expect(m.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("structured data: breadcrumbs Kelmtejn → Dizzjunarju → word, and the word as a DefinedTerm", () => {
    const one = wordPageData("għajn", 1, "2026-12-20")!;
    const ld = wordJsonLd(one);
    const url = `${SITE_URL}/dizzjunarju/g%C4%A7ajn-1`;
    const crumbs = ld["@graph"].find((x) => x["@type"] === "BreadcrumbList") as { itemListElement: { position: number; name: string; item: string }[] };
    expect(crumbs.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Kelmtejn", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Dizzjunarju", item: `${SITE_URL}/dizzjunarju` },
      { "@type": "ListItem", position: 3, name: "għajn", item: url },
    ]);
    const term = ld["@graph"].find((x) => x["@type"] === "DefinedTerm") as Record<string, unknown>;
    expect(term).toMatchObject({ name: "għajn", description: "spring (water); source", url, inDefinedTermSet: { "@type": "DefinedTermSet", url: `${SITE_URL}/dizzjunarju` } });
    // a capitalised spelling's page describes the lowercase page it names as its canonical
    const cap = spellingJsonLd(pageOf("Ingliż", "2026-12-20")!.data as SpellingPageData);
    const lower = `${SITE_URL}/dizzjunarju/ingli%C5%BC`;
    expect(cap["@graph"][0]).toMatchObject({ "@id": lower, url: lower });
    expect(JSON.parse(ldJson(cap))["@graph"][0]).not.toHaveProperty("name"); // its title is another page's
    expect((cap["@graph"][1] as { itemListElement: { name: string; item: string }[] }).itemListElement[2]).toMatchObject({ name: "ingliż", item: lower });
    const own = spellingJsonLd(pageOf("ingliż", "2026-12-20")!.data as SpellingPageData);
    expect(own["@graph"][0]).toMatchObject({ "@id": lower, name: titleOf("ingliż") });
    // "<" can't end the script early
    expect(ldJson({ a: "</script><b>" })).toBe('{"a":"\\u003c/script>\\u003cb>"}');
  });
});

describe("sitemap", () => {
  it("is empty before launch", () => {
    expect(sitemapEntries(false, slugs)).toEqual([]);
  });

  it("after launch lists the site's pages and every word page that is its own canonical, XML-escaped", () => {
    const all = sitemapEntries(true, slugs);
    const urls = all.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
    // the site's pages in both languages, the page of common words, the A–Z index and its letter pages, and the word pages
    expect(all.length).toBe(INDEXED.length * 2 + 1 + ENGLISH_WORDS.length + 1 + azPages().length + IDIOMS.length * 2 + slugs.filter(isCanonical).length);
    expect(urls).toContain(`${SITE_URL}/en/in-maltese/light`);
    expect(urls).toContain(`${SITE_URL}/dizzjunarju/a-z`);
    expect(urls).toContain(`${SITE_URL}/dizzjunarju/a-z/g%C4%A7`);
    expect(all.length).toBeLessThanOrEqual(SITEMAP_MAX);
    expect(urls).toContain(`${SITE_URL}/dizzjunarju/kitba`);
    expect(urls).toContain(`${SITE_URL}/dizzjunarju/g%C4%A7ajn`);
    expect(urls).toContain(`${SITE_URL}/dizzjunarju/ta&apos;`);
    expect(urls).not.toContain(`${SITE_URL}/dizzjunarju/Ingli%C5%BC`);
    for (const u of urls) expect(u).toMatch(/^https:\/\/[^\s<>"]+$/);
    expect(all.find((e) => e.url.endsWith("/kitba"))).toEqual({ url: `${SITE_URL}/dizzjunarju/kitba`, changeFrequency: "monthly", priority: 0.5 });
    // the language links are in the pages: here they would stop a browser showing the file as a tree
    expect(all.some((e) => e.alternates)).toBe(false);
  });
});

describe("meanings written by Kelmtejn", () => {
  it("marks the word whose meaning it is, not Ġabra's word spelt the same", () => {
    const ours = (slug: string) => {
      const [w, hn] = parseWordSlug(slug)!;
      return wordPageData(w, hn)?.handWritten;
    };
    expect(ours("mela-2")).toBe(true); // "so"
    expect(ours("mela-1")).toBe(false); // "to fill", from Ġabra
    expect(ours("tifla")).toBe(true);
    expect(ours("tabib")).toBe(false);
  });
});

it("doesn't show the spelling a word was corrected from as one of its forms", () => {
  for (const [w, old] of [["vjolinċell", "vjolonċell"], ["taxi", "taksi"], ["xprun", "xpruna"]])
    expect(JSON.stringify(wordPageData(w)!.forms), w).not.toContain(`"${old}"`);
});
