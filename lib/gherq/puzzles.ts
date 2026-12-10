import puzzles from "../../data/gherq/puzzles.json";
import { byDay } from "../repeat";
import type { GherqPuzzle } from "./game";

const LIST = puzzles as GherqPuzzle[];

/** Today's root, or null before Għerq's epoch. Once the days run out the roots repeat (lib/repeat.ts). */
export function getGherqPuzzle(day: number): GherqPuzzle | null {
  return byDay(LIST, day);
}
