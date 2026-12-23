import { describe, expect, it } from "vitest";
import related from "../data/dizzjunarju/related.json";
import words from "../data/dizzjunarju/words.json";
import numbers from "../data/game-links/word-of-day.json";
import list from "../data/kelma/word-of-day.json";
import sensitiveWords from "../data/source/sensitive-words.json";
import { allAnswerWords } from "../lib/answers";
import { formatMaltaDate } from "../lib/day-index";
import { wordsCheck } from "../lib/dizzjunarju-related";
import { bookWord } from "../lib/game-links";
import { dayEntry, entryAt, homeWord } from "../lib/home-book";
import { builtBook, builtHomeDay } from "../lib/home-book-built";
import { sensitive } from "../lib/sensitive-words";
import { pickWordOfDay } from "../lib/word-of-day";
import { dayIndex } from "../lib/day-index";

const book = builtBook();
const of = (w: string, hn = 0) => homeWord(entryAt(book, [w, hn])!, book);

describe("the home page's pop-up book", () => {
  it("has related words made from this words.json (rerun scripts/build-dizzjunarju-home.mjs if not)", () => {
    expect(related.check).toBe(wordsCheck(words));
    expect(book.related).not.toBeNull();
  });

  it("shows a word's family, or, without one, words close in meaning", () => {
    const ktieb = of("ktieb");
    expect(ktieb.root).toBe("k-t-b");
    expect(ktieb.family.map(([w]) => w)).toEqual(expect.arrayContaining(["kiteb", "kitba"]));
    expect(ktieb.family.length).toBeLessThanOrEqual(7);
    expect(ktieb.related).toEqual([]);
    const qattus = of("qattus");
    expect(qattus.family).toEqual([]);
    expect(qattus.related.length).toBeGreaterThan(0);
  });

  it("comes with the words that follow today's when it is tapped", () => {
    const { word, after } = builtHomeDay("mt");
    expect(after.map((o) => [o.w, o.hn])).toEqual(word.family.length ? word.family : word.related);
  });

  it("only ever leads to words in the dictionary, and never to a sensitive one", () => {
    const rule = sensitive(sensitiveWords);
    const there = new Set(book.entries.map((e) => `${e.w}\t${e.hn}`));
    const bad = book.entries.flatMap((e) => {
      const w = homeWord(e, book);
      return [...w.family, ...w.related].filter(([o, hn]) => rule.never(o) || !there.has(`${o}\t${hn}`) || (o === e.w && hn === e.hn));
    });
    expect(bad).toEqual([]);
  });

  it("keeps a word's sensitive senses for the reader who looked it up", () => {
    const [w] = Object.keys(sensitiveWords.senses);
    const e = book.entries.find((o) => o.w === w && book.rule.clean(o.w, o.gloss) !== o.gloss)!;
    expect(homeWord(e, book, true).meanings.length).toBeGreaterThan(homeWord(e, book).meanings.length);
  });

  it("has an entry, with its meaning, for every word of the day", () => {
    // looked up by spelling first: searching the whole dictionary for each of the 1,500 words is slow
    const spelt = Map.groupBy(book.entries, (e) => e.w);
    const bad = list.filter(({ word, gloss }) => {
      const link = bookWord(word, gloss, numbers);
      const e = dayEntry({ ...book, entries: spelt.get(link?.[0] ?? "") ?? [] }, link, gloss);
      return !e || !homeWord(e, book).meanings.length;
    });
    expect(bad).toEqual([]);
  });

  it("is built with the word and the date of the day in Malta", () => {
    const at = new Date("2026-12-23T23:30:00Z"); // already the 24th there
    const built = builtHomeDay("en", at);
    expect(built.day).toBe(dayIndex(at));
    expect(built.word.w).toBe(pickWordOfDay(list, dayIndex(at), allAnswerWords())!.word);
    expect(built.date).toBe(formatMaltaDate("en", at, { year: false }));
    expect(built.date).toContain("24");
  });
});
