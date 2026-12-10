import puzzles from "../../data/sellum/puzzles.json";
import { byDay } from "../repeat";
import type { SellumPuzzle } from "./validate";

const LIST = puzzles as SellumPuzzle[];

/** Today's puzzle, or null before Sellum's epoch. Once the days run out the puzzles repeat (lib/repeat.ts). */
export function getSellumPuzzle(day: number): SellumPuzzle | null {
  return byDay(LIST, day);
}
