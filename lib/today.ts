import { GAMES, type GameKey } from "./carousel";
import { dayIndex, gherqDayIndex, sellumDayIndex } from "./day-index";
import { filProgressToday } from "./fil/store";
import { isDoneToday } from "./game-store";
import { coreWords } from "./gherq/game";
import { getGherqPuzzle } from "./gherq/puzzles";
import { gherqProgressToday } from "./gherq/store";
import { isSellumDoneToday } from "./sellum/store";

export type Progress = "none" | "partial" | "done";

/** Fired when Malta's midnight passes on the home page, so everything re-reads today's progress. */
export const NEW_DAY_EVENT = "kelma:new-day";

/**
 * Today's progress in each game (browser only: reads localStorage). Kelma is done once today's game
 * is finished; Għerq is "partial" once a word is found and "done" with every core word or a reveal.
 * Kobba (Fil): today's puzzle, "partial" once a word is found and "done" when solved.
 */
export function gamesToday(): Record<GameKey, Progress> {
  const kDay = dayIndex();
  const gDay = gherqDayIndex();
  const gPuzzle = getGherqPuzzle(gDay);
  return {
    gherq: gherqProgressToday(gDay, gPuzzle ? coreWords(gPuzzle).map((w) => w.word) : null),
    kelma: isDoneToday(kDay) ? "done" : "none",
    sellum: isSellumDoneToday(sellumDayIndex()) ? "done" : "none",
    fil: filProgressToday(),
  };
}

/** Every game the site offers is done today. */
export const allDone = (p: Record<GameKey, Progress>) => GAMES.every((g) => p[g] === "done");
