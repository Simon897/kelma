import { track } from "../analytics";
import { gherqDate, loadHistory, recordResult } from "../history";
import { KEYS, readJSON, writeJSON } from "../storage";
import {
  normaliseGherqState,
  normaliseGherqStats,
  recordStars,
  type GherqState,
  type GherqStats,
} from "./game";

export function loadGherqState(day: number): GherqState {
  return normaliseGherqState(readJSON<Partial<GherqState>>(KEYS.gherqState), day);
}

export function saveGherqState(state: GherqState): void {
  writeJSON(KEYS.gherqState, state);
  recordGherq(state);
}

/** The day's Għerq in the history, once a word is found (or the answers shown). Stars come from saveGherqStars. */
function recordGherq(state: GherqState, stars?: number): void {
  if (!state.found.length && !state.revealed) return;
  const date = gherqDate(state.day);
  const before = loadHistory()[date]?.gherq?.stars ?? 0;
  recordResult(date, "gherq", { found: state.found, stars: stars ?? before, revealed: state.revealed });
}

export function loadGherqStats(): GherqStats {
  return normaliseGherqStats(readJSON<Partial<GherqStats>>(KEYS.gherqStats));
}

/** Updates today's stars in the stats (idempotent: stars only ever go up within a day). */
export function saveGherqStars(day: number, stars: number): GherqStats {
  const before = loadGherqStats();
  const after = recordStars(before, day, stars);
  if (after !== before) writeJSON(KEYS.gherqStats, after);
  recordGherq(loadGherqState(day), stars);
  return after;
}

/**
 * Sends the day's game_end event: once when the day is first counted (give up, five stars, or leaving with
 * progress), and once more if the player finishes (five stars or gave up) after that. True if it was sent.
 */
export function trackGherqOnce(props: { day: number; stars: number; found: number; total: number; hints: number; revealed: boolean }): boolean {
  const first = readJSON<number>(KEYS.gherqTracked) !== props.day;
  const finished = (props.revealed || props.stars === 5) && readJSON<number>(KEYS.gherqFinishSent) !== props.day;
  if (!first && !finished) return false;
  if (first) writeJSON(KEYS.gherqTracked, props.day);
  if (finished) writeJSON(KEYS.gherqFinishSent, props.day);
  track("game_end", { game: "gherq", ...props, first, finished });
  return true;
}

/** Home page ticks: finished = gave up or five stars; partial = at least one star. */
/** Today's progress for the home carousel; `coreWords` (the words the stars need) decides "done". */
export function gherqProgressToday(day: number, coreWords: string[] | null): "none" | "partial" | "done" {
  const s = readJSON<Partial<GherqState>>(KEYS.gherqState);
  if (!s || s.day !== day || !Array.isArray(s.found) || s.found.length === 0) return s?.day === day && s.revealed ? "done" : "none";
  if (s.revealed || (coreWords !== null && coreWords.every((w) => s.found!.includes(w)))) return "done";
  return "partial";
}
