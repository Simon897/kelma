/**
 * The word test, "Kemm-il kelma Maltija taf?" (the user, 2026-12-26): the reader sees dictionary words and invented
 * ones, says which they know, and gets a rough count of the Maltese words they know. The first test has 50 words; after
 * it, short rounds bring back words they missed and make the number more exact. Not a daily game.
 *
 * No DOM and no data in here. What is saved stays on the reader's device (KEYS.wordTest).
 */
import type { Entry } from "./dizzjunarju-book";

/** How many real words of each level (1 is the commonest), and how many invented ones. */
export const FIRST = { real: [3, 6, 14, 10, 5], invented: 12 };
export const SHORT = { real: [1, 2, 5, 4, 2], invented: 5, back: 5 };
/** The number rests on the latest rounds with this many real words between them, so it follows what the reader learns. */
const LATEST = 200;
/** Say yes to more than this share of the invented words, and there is no fair number. */
const TOO_MANY = 0.5;
const LEVELS = [1, 2, 3, 4, 5];

/** `asked` and `yes` count words by level; place 0 is the invented ones. `n`: the number after this round. */
export type Round = { n: number; asked: number[]; yes: number[] };
/** `missed`: real words the reader didn't know yet. `seen`: every real word asked, so that new ones come first. */
export type WordBook = { rounds: Round[]; missed: string[]; seen: string[] };
/** `entry` is missing for an invented word; `back`: one the reader had missed before. */
export type Card = { w: string; level: number; entry?: Entry; back?: boolean };
export type Pool = { /** the dictionary's words by level, all of them */ sizes: number[]; words: Entry[]; invented: string[] };

export const EMPTY: WordBook = { rounds: [], missed: [], seen: [] };

const counts = (v: unknown): v is number[] => Array.isArray(v) && v.length === 6 && v.every((x) => Number.isInteger(x) && x >= 0);
const strings = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x !== ""))] : []);
/** Saved data as a book; anything unreadable is left out. */
export function cleanBook(v: unknown): WordBook {
  const b = (v && typeof v === "object" ? v : {}) as Partial<WordBook>;
  const rounds = (Array.isArray(b.rounds) ? b.rounds : []).filter((r) => r && Number.isFinite(r.n) && counts(r.asked) && counts(r.yes) && r.asked.every((n, i) => n > 0 && r.yes[i] <= n));
  return { rounds, missed: strings(b.missed), seen: strings(b.seen) };
}

/** The words that can be asked: ordinary ones, spelt like no other, never a sensitive one (lib/sensitive-words.ts). */
export function makePool(entries: readonly Entry[], never: (word: string) => boolean, invented: string[]): Pool {
  const words = entries.filter((e) => e.hn === 0 && !e.archaic && e.gloss && /^[a-zċġħżàèìòù]{3,12}$/.test(e.w) && !never(e.w));
  return { sizes: LEVELS.map((l) => entries.filter((e) => e.tier === l).length), words, invented };
}

export function shuffle<T>(list: readonly T[], random = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The words of the next round. It opens with common ones, so nobody meets an invented word first. */
export function deal(pool: Pool, book: WordBook, random = Math.random): Card[] {
  const again = book.rounds.length > 0;
  const plan = again ? SHORT : FIRST;
  const missed = new Set(book.missed);
  const seen = new Set(book.seen);
  const card = (e: Entry): Card => ({ w: e.w, level: e.tier, entry: e });
  const back = again ? shuffle(pool.words.filter((e) => missed.has(e.w)), random).slice(0, SHORT.back).map((e) => ({ ...card(e), back: true })) : [];
  const coming = new Set(back.map((c) => c.w));
  const real = LEVELS.flatMap((level) => {
    const all = shuffle(pool.words.filter((e) => e.tier === level && !coming.has(e.w)), random);
    return [...all.filter((e) => !seen.has(e.w)), ...all.filter((e) => seen.has(e.w))].slice(0, plan.real[level - 1]).map(card);
  });
  const fake = shuffle(pool.invented, random).slice(0, plan.invented).map((w): Card => ({ w, level: 0 }));
  const first = real.filter((c) => c.level === 1).slice(0, 2);
  return [...first, ...shuffle([...real.filter((c) => !first.includes(c)), ...back, ...fake], random)];
}

export type Estimate = { n: number; low: number; high: number; total: number };
/**
 * The share known of each level, times the words that level has. Saying yes to invented words shows how often the
 * reader says yes without knowing, and that share is taken off. The range holds about 8 times in 10, and is wider for a
 * reader who was fooled, because a few invented words say only roughly how often that happens.
 */
export function estimate(rounds: readonly Round[], sizes: readonly number[]): Estimate {
  let real = 0;
  let from = rounds.length;
  while (from > 0 && real < LATEST) real += rounds[--from].asked.slice(1).reduce((a, b) => a + b, 0);
  const sum = (what: "asked" | "yes", level: number) => rounds.slice(from).reduce((n, r) => n + r[what][level], 0);
  const fakes = sum("asked", 0);
  const wrong = sum("yes", 0) / fakes;
  const honest = 1 - wrong || 1;
  const total = sizes.reduce((a, b) => a + b, 0);
  let known = 0;
  let variance = 0;
  /** how far the number moves when `wrong` does */
  let lean = 0;
  for (const level of LEVELS) {
    const size = sizes[level - 1];
    const n = sum("asked", level);
    const yes = sum("yes", level);
    const share = Math.max(0, (yes / n - wrong) / honest);
    known += size * share;
    lean += (size * (1 - share)) / honest;
    const p = (yes + 0.5) / (n + 1); // never quite certain
    variance += (size * size * p * (1 - p)) / n / honest ** 2;
  }
  // someone fooled by none is taken at their word
  const q = wrong && (sum("yes", 0) + 0.5) / (fakes + 1);
  variance += (lean * lean * q * (1 - q)) / fakes;
  const off = 1.28 * Math.sqrt(variance);
  const round = (v: number) => Math.round(Math.min(total, Math.max(0, v)) / 100) * 100;
  return { n: round(known), low: round(known - off), high: round(known + off), total };
}

export type Result = {
  /** the invented words the reader said they knew, of how many */
  fooled: string[];
  invented: number;
  /** real words they didn't know, the commonest first */
  missed: Entry[];
  /** none when they claimed too many invented words: then nothing is saved */
  number: (Estimate & { before?: number }) | null;
  /** missed before, known now */
  met: string[];
  book: WordBook;
};
/** A finished round: what to show, and the reader's book with it added. Words that came back don't count towards the number, because they were picked for being missed. */
export function finish(cards: readonly Card[], answers: readonly boolean[], book: WordBook, sizes: readonly number[]): Result {
  const all = cards.map((c, i) => ({ ...c, yes: answers[i] }));
  const fakes = all.filter((c) => !c.level);
  const real = all.filter((c) => c.level);
  const fooled = fakes.filter((c) => c.yes).map((c) => c.w);
  const missed = real.filter((c) => !c.yes).sort((a, b) => a.level - b.level);
  const shown = { fooled, invented: fakes.length, missed: missed.map((c) => c.entry!) };
  if (fooled.length > fakes.length * TOO_MANY) return { ...shown, number: null, met: [], book };
  const count = (list: typeof all) => [0, ...LEVELS].map((level) => list.filter((c) => c.level === level && !c.back).length);
  const round = { n: 0, asked: count(all), yes: count(all.filter((c) => c.yes)) };
  const number = estimate([...book.rounds, round], sizes);
  round.n = number.n;
  const met = real.filter((c) => c.back && c.yes).map((c) => c.w);
  const known = new Set(met);
  return {
    ...shown,
    number: { ...number, before: book.rounds.at(-1)?.n },
    met,
    book: {
      rounds: [...book.rounds, round],
      missed: [...new Set([...book.missed, ...missed.map((c) => c.w)])].filter((w) => !known.has(w)),
      seen: [...new Set([...book.seen, ...real.map((c) => c.w)])],
    },
  };
}

/** 12500 -> "12,500" */
export const commas = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
