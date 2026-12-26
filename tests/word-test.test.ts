import { describe, expect, it } from "vitest";
import forms from "../data/dizzjunarju/forms.json";
import words from "../data/dizzjunarju/words.json";
import invented from "../data/source/word-test-invented.json";
import list from "../data/source/sensitive-words.json";
import { buildEntries, type WordRow } from "../lib/dizzjunarju-book";
import { sensitive } from "../lib/sensitive-words";
import { EMPTY, FIRST, SHORT, cleanBook, deal, estimate, finish, makePool } from "../lib/word-test";

const entries = buildEntries(words as unknown as WordRow[]);
const rule = sensitive(list);
const pool = makePool(entries, rule.never, invented.words);
const total = pool.sizes.reduce((a, b) => a + b, 0);

describe("the word test", () => {
  it("invents only words that the dictionary doesn't have, in any form", () => {
    const known = new Set([...entries.map((e) => e.w.toLowerCase()), ...(forms as string[]).flatMap((f) => f.toLowerCase().split(/[^a-zàèìòùċġħż]+/))]);
    expect(invented.words.filter((w) => known.has(w))).toEqual([]);
    expect(new Set(invented.words).size).toBe(invented.words.length);
    expect(invented.words.length).toBeGreaterThanOrEqual(3 * FIRST.invented);
  });
  it("never asks a sensitive word, and counts every word of the dictionary", () => {
    expect(pool.words.filter((e) => rule.never(e.w))).toEqual([]);
    expect(total).toBe(entries.length);
  });
  it("deals 50 different words first, opening with two common ones", () => {
    const cards = deal(pool, EMPTY);
    expect(cards).toHaveLength(50);
    expect(new Set(cards.map((c) => c.w)).size).toBe(50);
    expect(cards.slice(0, 2).map((c) => c.level)).toEqual([1, 1]);
    expect(cards.filter((c) => !c.level)).toHaveLength(FIRST.invented);
  });
  it("then deals short rounds, with missed words back and no word seen before", () => {
    const first = deal(pool, EMPTY);
    const { book } = finish(first, first.map((c) => c.level > 0 && c.level < 4), EMPTY, pool.sizes);
    const cards = deal(pool, book);
    expect(cards.filter((c) => c.back)).toHaveLength(SHORT.back);
    expect(cards.filter((c) => c.back).every((c) => book.missed.includes(c.w))).toBe(true);
    expect(cards.filter((c) => c.level && !c.back && book.seen.includes(c.w))).toEqual([]);
    const next = finish(cards, cards.map((c) => c.level > 0), book, pool.sizes);
    expect(next.met).toHaveLength(SHORT.back);
    expect(next.book.missed).toHaveLength(book.missed.length - SHORT.back);
    expect(next.number?.before).toBe(book.rounds[0].n);
    expect(next.book.rounds[1].asked.slice(1).reduce((a, b) => a + b)).toBe(14); // the words that came back don't count
  });
  it("gives nothing, everything, and no number for someone who says yes to it all", () => {
    const cards = deal(pool, EMPTY);
    expect(finish(cards, cards.map(() => false), EMPTY, pool.sizes).number?.n).toBe(0);
    expect(finish(cards, cards.map((c) => c.level > 0), EMPTY, pool.sizes).number?.n).toBe(Math.round(total / 100) * 100);
    const all = finish(cards, cards.map(() => true), EMPTY, pool.sizes);
    expect(all.number).toBeNull();
    expect(all.book).toBe(EMPTY);
  });
  it("gives a range that holds about 8 times in 10, fooled or not", () => {
    // a small fixed random series, so that the test never changes
    let seed = 7;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (const know of [[0.9, 0.6, 0.3, 0.1, 0.02], [1, 0.95, 0.7, 0.4, 0.15], [1, 1, 0.95, 0.8, 0.45]])
      for (const guess of [0, 0.1, 0.25, 0.4]) {
        const truth = pool.sizes.reduce((sum, size, i) => sum + size * know[i], 0);
        let held = 0;
        let rounds = 0;
        for (let i = 0; i < 1500; i++) {
          const asked = [FIRST.invented, ...FIRST.real];
          const yes = asked.map((n, level) => Array.from({ length: n }, () => random() < (level ? know[level - 1] + (1 - know[level - 1]) * guess : guess)).filter(Boolean).length);
          if (yes[0] > 6) continue; // no number then
          const e = estimate([{ n: 0, asked, yes }], pool.sizes);
          rounds++;
          if (e.low <= truth && truth <= e.high) held++;
        }
        expect(held / rounds, `${know} guessing ${guess}`).toBeGreaterThan(0.7);
      }
  });
  it("takes guessing off the number", () => {
    const round = (fooled: number) => [{ n: 0, asked: [12, 3, 6, 14, 10, 5], yes: [fooled, 3, 6, 10, 5, 1] }];
    expect(estimate(round(3), pool.sizes).n).toBeLessThan(estimate(round(0), pool.sizes).n);
  });
  it("reads saved books, and leaves out what isn't one", () => {
    const round = { n: 9000, asked: [12, 3, 6, 14, 10, 5], yes: [1, 3, 6, 10, 5, 1] };
    expect(cleanBook({ rounds: [round], missed: ["qamar"], seen: ["qamar"] })).toEqual({ rounds: [round], missed: ["qamar"], seen: ["qamar"] });
    for (const bad of [null, 3, "x", [], { rounds: [{ n: 1 }], missed: 4 }, { rounds: [{ ...round, asked: [0, 0, 0, 0, 0, 0] }] }]) expect(cleanBook(bad)).toEqual(EMPTY);
  });
});
