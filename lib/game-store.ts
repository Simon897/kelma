import { track } from "./analytics";
import type { GameStatus } from "./game";
import { kelmaDate, recordResult } from "./history";
import { normaliseStats, recordGame, type Stats } from "./stats";
import { KEYS, readJSON, writeJSON } from "./storage";

export interface SavedState {
  day: number;
  guesses: string[];
  status: GameStatus;
}

export function loadState(day: number): SavedState {
  const saved = readJSON<SavedState>(KEYS.state);
  if (saved && saved.day === day && Array.isArray(saved.guesses)) {
    return { day, guesses: saved.guesses.filter((g) => typeof g === "string"), status: saved.status ?? "playing" };
  }
  return { day, guesses: [], status: "playing" };
}

export function saveState(state: SavedState): void {
  writeJSON(KEYS.state, state);
  if (state.status === "won" || state.status === "lost") {
    recordResult(kelmaDate(state.day), "kelma", { won: state.status === "won", tries: state.guesses.length });
  }
}

export function loadStats(): Stats {
  return normaliseStats(readJSON<Partial<Stats>>(KEYS.stats));
}

/**
 * Called whenever a game is (or is found to be) finished, including on reload.
 * Stats and the analytics event are written at most once per day.
 */
export function completeGame(day: number, word: string, won: boolean, guesses: number): Stats {
  const { stats, recorded } = recordGame(loadStats(), day, won, guesses);
  if (recorded) {
    writeJSON(KEYS.stats, stats);
    track("game_end", { game: "kelma", day, word, won, guesses });
  }
  return stats;
}

/** Whether today's game is finished (for the home-page done mark). */
export function isDoneToday(day: number): boolean {
  const saved = readJSON<SavedState>(KEYS.state);
  return !!saved && saved.day === day && (saved.status === "won" || saved.status === "lost");
}
