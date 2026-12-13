import { beforeEach, describe, expect, it } from "vitest";
import { addDays, cleanHistory, filDate, kelmaDate, loadHistory, makeBackup, mergeHistory, parseBackup, recordResult, todayDate } from "../lib/history";
import { outcome, puzzlesOn, streak, withSavedGames, wordsMet } from "../lib/history-days";
import { KEYS } from "../lib/storage";

// a tiny localStorage for node
const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  };
});

describe("history dates", () => {
  it("maps day indexes and Kobba numbers to their dates", () => {
    expect(kelmaDate(0)).toBe("2026-09-29");
    expect(filDate(1)).toBe("2026-11-15");
    expect(filDate(4)).toBe("2026-12-06");
    expect(filDate(5)).toBe("2026-12-11");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("puts a weekly Kobba on its Sunday only", () => {
    expect(puzzlesOn("2026-11-15").fil?.number).toBe(1);
    expect(puzzlesOn("2026-11-16").fil).toBeNull();
    expect(puzzlesOn("2026-12-12").fil?.number).toBe(6);
  });
});

describe("recording", () => {
  it("keeps each game's latest result for the day", () => {
    recordResult("2026-12-12", "kelma", { won: false, tries: 6 });
    recordResult("2026-12-12", "sellum", { won: true, lives: 2 });
    recordResult("2026-12-12", "kelma", { won: true, tries: 3 });
    expect(loadHistory()["2026-12-12"]).toEqual({ kelma: { won: true, tries: 3 }, sellum: { won: true, lives: 2 } });
  });
  it("drops anything malformed", () => {
    expect(cleanHistory({ "2026-12-01": { kelma: { won: "yes", tries: 3 } }, nope: { kelma: { won: true, tries: 2 } }, "2026-12-02": { fil: { found: 3, total: 7, solved: false } } })).toEqual({
      "2026-12-02": { fil: { found: 3, total: 7, solved: false } },
    });
  });
  it("records from the game stores", async () => {
    const { saveState } = await import("../lib/game-store");
    saveState({ day: 10, guesses: ["AAAAA"], status: "playing" });
    expect(loadHistory()).toEqual({});
    saveState({ day: 10, guesses: ["AAAAA", "BBBBB"], status: "won" });
    expect(loadHistory()[kelmaDate(10)]).toEqual({ kelma: { won: true, tries: 2 } });
  });
});

describe("the page's view", () => {
  it("counts streaks back from today, or yesterday while today isn't played", () => {
    const today = "2026-12-13";
    const h = { "2026-12-10": { kelma: { won: true, tries: 2 } }, "2026-12-11": { kelma: { won: false, tries: 6 } }, "2026-12-12": { kelma: { won: true, tries: 4 } } };
    expect(streak(h, "kelma", today)).toBe(3);
    expect(streak(h, "sellum", today)).toBe(0);
    expect(streak({ ...h, "2026-12-13": { kelma: { won: true, tries: 1 } } }, "kelma", today)).toBe(4);
  });
  it("calls Għerq finished only with every core word", () => {
    const p = puzzlesOn("2026-12-01");
    const core = p.gherq!.words.map((w) => w.word);
    expect(outcome({ gherq: { found: core, stars: 5, revealed: false } }, "gherq", p)).toBe("won");
    expect(outcome({ gherq: { found: core.slice(1), stars: 3, revealed: false } }, "gherq", p)).toBe("tried");
    expect(outcome({}, "gherq", p)).toBe("none");
  });
  it("counts distinct words met", () => {
    const p = puzzlesOn("2026-12-01");
    expect(wordsMet({ "2026-12-01": { kelma: { won: true, tries: 3 } } })).toBe(1);
    expect(wordsMet({ "2026-12-01": { kelma: { won: true, tries: 3 }, gherq: { found: [p.kelma!.word, "xyz"], stars: 1, revealed: false } } })).toBe(2);
  });
  it("fills in games saved before the history existed, without replacing results", () => {
    store.set(KEYS.state, JSON.stringify({ day: 70, guesses: ["A", "B", "C"], status: "won" }));
    store.set(KEYS.filState(5), JSON.stringify({ found: [], bonus: [], credit: 0, hint: null, hintsUsed: 0 }));
    const h = withSavedGames({ [kelmaDate(70)]: { sellum: { won: true, lives: 3 } } }, new Date("2026-12-13T12:00:00Z"));
    expect(h[kelmaDate(70)]).toEqual({ sellum: { won: true, lives: 3 }, kelma: { won: true, tries: 3 } });
    expect(h["2026-12-11"]).toBeUndefined(); // Kobba 5 opened but nothing found
    expect(todayDate(new Date("2026-12-13T23:30:00Z"))).toBe("2026-12-14"); // Malta is ahead of UTC
  });
});

describe("backup", () => {
  it("round-trips, and joining keeps this device's results", () => {
    const mine = { "2026-12-12": { kelma: { won: true, tries: 2 } } };
    const theirs = { "2026-12-12": { kelma: { won: false, tries: 6 }, sellum: { won: true, lives: 1 } }, "2026-12-01": { kelma: { won: true, tries: 5 } } };
    const read = parseBackup(JSON.stringify(makeBackup(theirs)));
    expect(read).toEqual(theirs);
    const { history, added } = mergeHistory(mine, read!);
    expect(added).toBe(1);
    expect(history["2026-12-12"]).toEqual({ kelma: { won: true, tries: 2 }, sellum: { won: true, lives: 1 } });
    expect(parseBackup("{}")).toBeNull();
    expect(parseBackup("not json")).toBeNull();
  });
});
