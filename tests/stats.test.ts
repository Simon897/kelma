import { beforeEach, describe, expect, it, vi } from "vitest";
import * as analytics from "../lib/analytics";
import { completeGame, isDoneToday, loadState, loadStats, saveState } from "../lib/game-store";
import { displayStreak, emptyStats, recordGame } from "../lib/stats";

class MemoryStorage {
  private m = new Map<string, string>();
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  keys() {
    return [...this.m.keys()];
  }
}

let storage: MemoryStorage;
beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal("window", { localStorage: storage });
});

describe("recordGame", () => {
  it("builds streaks from consecutive wins and resets on a loss", () => {
    let s = emptyStats();
    s = recordGame(s, 0, true, 3).stats;
    s = recordGame(s, 1, true, 4).stats;
    expect(s.currentStreak).toBe(2);
    s = recordGame(s, 2, false, 6).stats;
    expect(s.currentStreak).toBe(0);
    expect(s.maxStreak).toBe(2);
    s = recordGame(s, 4, true, 1).stats;
    expect(s.currentStreak).toBe(1);
    expect(s.distribution).toEqual([1, 0, 1, 1, 0, 0]);
    expect(s.played).toBe(4);
    expect(s.won).toBe(3);
  });

  it("is idempotent per day", () => {
    const a = recordGame(emptyStats(), 5, true, 2);
    const b = recordGame(a.stats, 5, true, 2);
    expect(b.recorded).toBe(false);
    expect(b.stats.played).toBe(1);
  });

  it("shows the streak as broken after a missed day", () => {
    const s = recordGame(emptyStats(), 3, true, 2).stats;
    expect(displayStreak(s, 4)).toBe(1);
    expect(displayStreak(s, 5)).toBe(0);
  });
});

describe("saved game and stats", () => {
  it("keeps Kelma's game and stats under the keys from when it had a Normali mode", () => {
    saveState({ day: 1, guesses: ["SKOLA", "KAMRA"], status: "won" });
    completeGame(1, "KAMRA", true, 2);
    expect(loadStats().played).toBe(1);
    expect(loadStats().currentStreak).toBe(1);
    expect(loadState(1)).toEqual({ day: 1, guesses: ["SKOLA", "KAMRA"], status: "won" });
    expect(isDoneToday(1)).toBe(true);
    expect(isDoneToday(2)).toBe(false);
    // and the finished game goes into the history (added 2026-12-13)
    expect(storage.keys().sort()).toEqual(["kelma:history", "kelma:normali:state", "kelma:normali:stats"]);
  });

  it("fires game_end exactly once per game, even after a reload", () => {
    const spy = vi.spyOn(analytics, "track");
    completeGame(2, "MEJDA", false, 6);
    completeGame(2, "MEJDA", false, 6); // the page reloads after finishing
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith("game_end", { game: "kelma", day: 2, word: "MEJDA", won: false, guesses: 6 });
    spy.mockRestore();
  });

  it("does not restore a saved game from another day", () => {
    saveState({ day: 1, guesses: ["SKOLA"], status: "playing" });
    expect(loadState(2).guesses).toEqual([]);
  });

  it("survives storage that throws", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("window", { localStorage: { getItem: blocked, setItem: blocked } });
    expect(loadStats().played).toBe(0);
    expect(() => completeGame(0, "SKOLA", true, 1)).not.toThrow();
  });
});
