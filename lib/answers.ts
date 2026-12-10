import answers from "../data/kelma/answers.json";
import type { AnswerEntry } from "./validate-data";

// Kelma has one daily word for everyone (one mode since 2026-12-08; Normali and Diffiċli merged).
const ANSWERS = answers as AnswerEntry[];

/** Today's entry, or null before the epoch / after the data runs out. Never wraps. */
export function getEntry(day: number): AnswerEntry | null {
  if (!Number.isInteger(day) || day < 0) return null;
  return ANSWERS.find((e) => e.day === day) ?? null;
}

/** How many days of answers there are. */
export const ANSWER_DAYS = ANSWERS.length;

/** Every answer word, across all days. */
export function allAnswerWords(): Set<string> {
  return new Set(ANSWERS.map((e) => e.word));
}
