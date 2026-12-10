import answers from "../data/kelma/answers.json";
import { byDay } from "./repeat";
import type { AnswerEntry } from "./validate-data";

// Kelma has one daily word for everyone (one mode since 2026-12-08; Normali and Diffiċli merged).
const ANSWERS = answers as AnswerEntry[];

/** Today's entry, or null before the epoch. Once the days run out the words repeat (lib/repeat.ts). */
export function getEntry(day: number): AnswerEntry | null {
  return byDay(ANSWERS, day);
}

/** How many days of answers there are. */
export const ANSWER_DAYS = ANSWERS.length;

/** Every answer word, across all days. */
export function allAnswerWords(): Set<string> {
  return new Set(ANSWERS.map((e) => e.word));
}
