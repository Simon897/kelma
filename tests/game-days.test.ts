import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import words from "../data/dizzjunarju/words.json";
import forms from "../data/dizzjunarju/forms.json";
import wordOfDayList from "../data/kelma/word-of-day.json";
import { allAnswerWords, getEntry } from "../lib/answers";
import { dayIndex, filPuzzleIndex, gherqDayIndex, sellumDayIndex } from "../lib/day-index";
import { PUZZLES, puzzleFor } from "../lib/fil/puzzles";
import { FIRST_DAY, gameDaysFor, type GameDay } from "../lib/game-days";
import { OWN_SPELLINGS, bookSpelling, bookWord, sellumWord, type LinkNumbers } from "../lib/game-links";
import { bookIndex, entryNumber, linkNumbers, validateGameLinks, type BookRow } from "../lib/game-link-check";
import filNumbers from "../data/game-links/fil.json";
import kelmaNumbers from "../data/game-links/kelma.json";
import sellumNumbers from "../data/game-links/sellum.json";
import { builtWordOfDay } from "../lib/word-of-day-built";
// @ts-expect-error: a plain .mjs module, shared with the scripts
import { LINK_GAMES, gameLinkedWords } from "../scripts/lib/game-linked-words.mjs";
import { gherqShareText } from "../lib/gherq/game";
import { getGherqPuzzle } from "../lib/gherq/puzzles";
import { addDays } from "../lib/history";
import { getSellumPuzzle } from "../lib/sellum/puzzles";
import { sellumShareText } from "../lib/sellum/share";
import { shareText } from "../lib/share";
import { pickWordOfDay, type WordOfDay } from "../lib/word-of-day";

const TODAY = "2026-12-20";
const noon = (date: string) => new Date(`${date}T11:00:00Z`);
/** The word page a game word is on: jowgurt was respelt jogurt on 2026-12-22, after its puzzle. */
const lower = (w: string) => (typeof OWN_SPELLINGS[w] === "string" ? bookSpelling(w)! : w.toLocaleLowerCase("mt"));
const on = (days: GameDay[], game: GameDay["game"], date: string) => days.find((d) => d.game === game && d.date === date);
/** The number in a game's own share text ("Kelma #75 3/6" → 75). */
const shareNumber = (text: string) => Number(/#(\d+)/.exec(text)![1]);

describe("gameDaysFor", () => {
  it("knows bidwi was Kelma #75 on 12 December 2026", () => {
    expect(getEntry(74)?.word).toBe("BIDWI");
    expect(gameDaysFor("bidwi", TODAY)).toContainEqual({ game: "kelma", number: 75, date: "2026-12-12", hn: 0 });
  });

  it("never lists today or a day to come, and lists a day once it has passed", () => {
    const tomorrow = addDays(TODAY, 1);
    const answer = lower(getEntry(dayIndex(noon(tomorrow)))!.word);
    const today = lower(getEntry(dayIndex(noon(TODAY)))!.word);
    expect(on(gameDaysFor(answer, TODAY), "kelma", tomorrow)).toBeUndefined();
    expect(on(gameDaysFor(answer, tomorrow), "kelma", tomorrow)).toBeUndefined(); // still being played
    expect(on(gameDaysFor(answer, addDays(tomorrow, 1)), "kelma", tomorrow)).toBeDefined();
    expect(on(gameDaysFor(today, TODAY), "kelma", TODAY)).toBeUndefined();
  });

  it("numbers each day as the game's own share text does", () => {
    for (const date of ["2026-10-04", "2026-11-30", "2026-12-12", "2026-12-19"]) {
      const at = noon(date);
      const k = getEntry(dayIndex(at))!;
      const kelma = on(gameDaysFor(lower(k.word), TODAY), "kelma", date);
      expect(kelma?.number).toBe(shareNumber(shareText({ day: dayIndex(at), guesses: [], solution: k.word, won: false, highContrast: false, link: "" })));

      const s = getSellumPuzzle(sellumDayIndex(at))!;
      const sellum = on(gameDaysFor(lower(s.start), TODAY), "sellum", date);
      expect(sellum?.number).toBe(shareNumber(sellumShareText({ day: sellumDayIndex(at), start: s.start, target: s.target, livesLeft: 3, link: "" })));
      for (const w of [s.target, ...s.example]) expect(on(gameDaysFor(lower(w), TODAY), "sellum", date)?.number).toBe(sellum?.number);

      const g = getGherqPuzzle(gherqDayIndex(at))!;
      const gherq = on(gameDaysFor(lower(g.words[0].word), TODAY), "gherq", date);
      expect(gherq?.number).toBe(shareNumber(gherqShareText({ day: gherqDayIndex(at), root: g.root, stars: 0, found: 0, total: 1, hints: 0, lang: "mt", link: "" })));
      // every word of the root counts, bonus words included
      for (const w of g.words) expect(on(gameDaysFor(lower(w.word), TODAY), "gherq", date)).toBeDefined();
    }
  });

  it("starts each game on its first day on the site", () => {
    const all = (game: GameDay["game"], date: string, words: string[]) => words.every((w) => on(gameDaysFor(lower(w), TODAY), game, date));
    // Sellum #1 (30 Sep) never reached a player; #4 (3 Oct) did
    const s1 = getSellumPuzzle(0)!;
    expect(on(gameDaysFor(lower(s1.start), TODAY), "sellum", "2026-09-30")).toBeUndefined();
    expect(on(gameDaysFor(lower(getSellumPuzzle(3)!.start), TODAY), "sellum", "2026-10-03")?.number).toBe(4);
    // Għerq went up on 4 October, its #6
    expect(on(gameDaysFor(lower(getGherqPuzzle(4)!.words[0].word), TODAY), "gherq", "2026-10-03")).toBeUndefined();
    expect(on(gameDaysFor(lower(getGherqPuzzle(5)!.words[0].word), TODAY), "gherq", "2026-10-04")?.number).toBe(6);
    // Kobba #1 came out (weekly) on Sunday 15 November, but Kobba was on the site from the 18th
    const k1 = PUZZLES[0].words.map((w) => w.word);
    expect(all("fil", "2026-11-18", k1)).toBe(true);
    expect(k1.some((w) => on(gameDaysFor(lower(w), TODAY), "fil", "2026-11-15"))).toBe(false);
    // the other weekly ones on their Sundays, then one a day from 11 December (#5)
    expect(all("fil", "2026-11-22", PUZZLES[1].words.map((w) => w.word))).toBe(true);
    expect(all("fil", "2026-12-11", PUZZLES[4].words.map((w) => w.word))).toBe(true);
    expect(all("fil", "2026-12-19", puzzleFor(filPuzzleIndex(noon("2026-12-19")))!.words.map((w) => w.word))).toBe(true);
    // a weekly puzzle counts once, on the day it came out, not every day of its week
    expect(gameDaysFor(lower(PUZZLES[1].words[0].word), TODAY).filter((d) => d.game === "fil" && d.date < "2026-11-29")).toHaveLength(1);
    // the earliest day of all is Kelma's first
    const firsts = [...allAnswerWords()].flatMap((w) => gameDaysFor(lower(w), TODAY)).map((d) => d.date).sort();
    expect(firsts[0]).toBe(FIRST_DAY.kelma);
  });

  it("lists the word of the day as the home page picks it, without a number", () => {
    const answers = allAnswerWords();
    for (const date of ["2026-09-29", "2026-11-01", "2026-12-19"]) {
      const w = pickWordOfDay(wordOfDayList as WordOfDay[], dayIndex(noon(date)), answers)!;
      expect(on(gameDaysFor(bookSpelling(w.word, w.gloss)!, TODAY), "wordOfDay", date)).toMatchObject({ game: "wordOfDay", number: null, date });
    }
  });

  it("gives Kobba no number, since the game shows none", () => {
    const w = PUZZLES[4].words[0].word;
    expect(on(gameDaysFor(lower(w), TODAY), "fil", "2026-12-11")?.number).toBeNull();
  });

  it("files a collective under its headword, and words spelt alike by their meaning", () => {
    const later = "2027-04-01";
    const kobba = (n: number) => puzzleFor(n - 1)!;
    const dateOf = (n: number) => addDays("2026-12-11", n - 5);
    expect(kobba(71).words.some((w) => w.word === "ĦUT")).toBe(true);
    expect(on(gameDaysFor("ħuta", later), "fil", dateOf(71))).toBeDefined();
    expect(gameDaysFor("ħut", later)).toEqual([]);
    // SĦAB is a form of both sieħeb and sħaba; Kobba means the clouds
    expect(on(gameDaysFor("sħaba", later), "fil", dateOf(73))).toBeDefined();
    expect(on(gameDaysFor("sieħeb", later), "fil", dateOf(73))).toBeUndefined();
    // NOFSINHAR is "south" in #9 (the winds) and "noon" in #38 (the time)
    expect(on(gameDaysFor("Nofsinhar", later), "fil", dateOf(9))).toBeDefined();
    expect(on(gameDaysFor("nofsinhar", later), "fil", dateOf(38))).toBeDefined();
    expect(on(gameDaysFor("nofsinhar", later), "fil", dateOf(9))).toBeUndefined();
  });

  it("follows a game into its repeats", () => {
    // Kobba's 114 puzzles run out on 30 March 2027; the next day brings puzzle 1's words back as #115
    const first = PUZZLES[0].words[0].word;
    expect(on(gameDaysFor(lower(first), "2027-04-02"), "fil", "2027-03-31")).toBeDefined();
  });

  it("returns days oldest first, all before today, each once", () => {
    for (const w of ["bidwi", "kiteb", "baħar", "ħobż", "nofsinhar", "Nofsinhar"]) {
      const days = gameDaysFor(w, TODAY);
      const keys = days.map((d) => `${d.date} ${d.game}`);
      expect(keys).toEqual([...keys].sort());
      expect(new Set(keys).size).toBe(keys.length);
      expect(days.every((d) => d.date < TODAY)).toBe(true);
    }
    expect(gameDaysFor("nosuchword", TODAY)).toEqual([]);
    expect(() => gameDaysFor("bidwi", "20 Dec")).toThrow();
  });
});

describe("numbered entries", () => {
  it("files a numbered word's days under the entry the game meant", () => {
    const later = "2027-04-01";
    const dateOf = (n: number) => addDays("2026-12-11", n - 5);
    // Nofsinhar is entry 1 ("south", Kobba #9), nofsinhar entry 2 ("noon", Kobba #38)
    expect(on(gameDaysFor("Nofsinhar", later), "fil", dateOf(9))?.hn).toBe(1);
    expect(on(gameDaysFor("nofsinhar", later), "fil", dateOf(38))?.hn).toBe(2);
    // GĦAJN: "eye" in Kobba; KANNELLA "brown" (entry 2), not "cinnamon" (1)
    const kannella = puzzleFor(0)!.words.find((w) => w.word === "KANNELLA")!;
    expect(bookWord(kannella.word, kannella.gloss, filNumbers)).toEqual(["kannella", 2]);
    // a word with one entry keeps 0; a meaning that fits two entries goes to the spelling's page
    expect(gameDaysFor("bidwi", TODAY)[0].hn).toBe(0);
    expect(bookWord("FUTUR", "future", kelmaNumbers)).toEqual(["futur", 0]);
  });
});

describe("game word links", () => {
  it("takes nearly every word in small letters, and the exceptions from the table", () => {
    expect(bookSpelling("BIDWI")).toBe("bidwi");
    expect(bookSpelling("MALTI", "Maltese")).toBe("Malti");
    expect(bookSpelling("GRIEG", "Greek; person or product from Greece")).toBe("Grieg");
    expect(bookSpelling("GRIEG", "Greek; hailing from or pertaining to Greece")).toBe("grieg");
    expect(bookSpelling("ĦUT", "fish")).toBe("ħuta");
    expect(bookWord("GRIEG", "Greek; person or product from Greece", kelmaNumbers)).toEqual(["Grieg", 1]);
    expect(sellumWord("KOTBA", { lemma: "KTIEB", gloss: "book" }, sellumNumbers)).toEqual(["ktieb", 0]);
    expect(sellumWord("TORKA", { lemma: "TORK", gloss: "Turkish; coming from or related to Turkey" }, sellumNumbers)).toEqual(["Tork", 1]);
    expect(sellumWord("BIDWI", "farmer", sellumNumbers)).toEqual(["bidwi", 0]);
  });

  const ix = bookIndex(words as unknown as BookRow[], forms as string[]);
  const none: LinkNumbers = {};
  const check = (word: string, gloss: string, resolve = bookSpelling, own = OWN_SPELLINGS, numbers = none) =>
    validateGameLinks([{ where: "test", word, gloss }], ix, resolve, own, (w, g) => bookWord(w, g, numbers)?.[1] ?? 0);

  it("passes the real table and catches a wrong or missing link", () => {
    expect(check("BIDWI", "farmer")).toEqual([]);
    expect(check("ĦUT", "fish")).toEqual([]);
    const lowerOnly = (w: string) => w.toLocaleLowerCase("mt");
    expect(check("LHUDI", "a Jewish person", lowerOnly, OWN_SPELLINGS, { LHUDI: 1 })[0]).toMatch(/LHUDI: "Lhudi"/);
    expect(check("ĦUT", "fish", lowerOnly)[0]).toMatch(/ĦUT: "ħuta"/);
    // spelt alike, the meaning can't tell: the table must say which
    expect(check("ĊINIŻ", "Chinese; hailing from or related to China", lowerOnly, {})[0]).toMatch(/could be any of/);
    expect(check("ĊINIŻ", "Chinese; hailing from or related to China", bookSpelling, OWN_SPELLINGS, { ĊINIŻ: 2 })).toEqual([]);
    expect(check("ŻŻŻŻ", "")[0]).toMatch(/neither a headword nor a form/);
    // not linking is allowed only when the table says so
    expect(check("BIDWI", "farmer", () => null)[0]).toMatch(/not linked/);
    expect(check("BIDWI", "farmer", () => null, { BIDWI: null })).toEqual([]);
    // a missing or wrong entry number
    expect(check("NOFSINHAR", "south")[0]).toMatch(/entry 0 of Nofsinhar, not 1/);
    expect(check("NOFSINHAR", "south", bookSpelling, OWN_SPELLINGS, { NOFSINHAR: { south: 1 } })).toEqual([]);
  });

  it("numbers by entry: the spelling's own, the one the meaning fits, or 0", () => {
    expect(entryNumber(ix, "Nofsinhar", "")).toBe(1);
    expect(entryNumber(ix, "bidwi", "farmer")).toBe(0);
    expect(entryNumber(ix, "futur", "future")).toBe(0); // both entries mean "future"
    expect(entryNumber(ix, "kannella", "brown")).toBe(2);
  });

  it("has every game's table up to date (scripts/build-game-links.mjs)", () => {
    const all = gameLinkedWords();
    for (const game of LINK_GAMES as string[]) {
      const file = JSON.parse(readFileSync(new URL(`../data/game-links/${game}.json`, import.meta.url), "utf8"));
      expect(file).toEqual(linkNumbers(all[game], ix, bookSpelling));
    }
  });
});

describe("the home page's built word of the day", () => {
  it("is the word of the build date, with its link", () => {
    const at = noon("2026-12-19");
    const built = builtWordOfDay("mt", at);
    const w = pickWordOfDay(wordOfDayList as WordOfDay[], dayIndex(at), allAnswerWords())!;
    expect(built.word).toMatchObject({ word: w.word, gloss: w.gloss, day: dayIndex(at) });
    expect(built.word?.link?.[0]).toBe(bookSpelling(w.word, w.gloss));
    expect(built.date).toBe("Is-Sibt, 19 ta' Diċembru");
  });
});
