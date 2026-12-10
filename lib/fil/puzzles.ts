import { repeatedIndex } from "../repeat";
import data from "../../data/fil/puzzles.json";

/** One word on the board: its tiles in order (0–47, row by row) and its English meaning. */
export interface FilWord {
  word: string;
  gloss: string;
  path: number[];
}

/** One Kobba puzzle, as written by scripts/build-fil.mjs and checked by scripts/validate-fil.mjs. */
export interface FilPuzzle {
  /** Puzzle number, from 1. Saved games are keyed by it. */
  number: number;
  id: string;
  theme: { mt: string; en: string };
  /** 48 tiles, row by row, 6 to a row. GĦ and IE take two tiles, as in Kelma. */
  grid: string[];
  words: FilWord[];
  /** Every other clean word-sheet word of 4+ letters that can be traced in the grid: each one counts towards a hint. */
  bonus: string[];
}

export const COLS = 6;
export const ROWS = 8;
export const PUZZLES = data as FilPuzzle[];

/** The puzzle for an index from filPuzzleIndex: none before launch. Once the list runs out the puzzles repeat
 * from puzzle 1 under their new number, so a repeat has its own saved game (lib/repeat.ts). */
export function puzzleFor(index: number): FilPuzzle | null {
  if (index < 0) return null;
  if (index < PUZZLES.length) return PUZZLES[index];
  return { ...PUZZLES[repeatedIndex(index, PUZZLES.length)], number: index + 1 };
}
