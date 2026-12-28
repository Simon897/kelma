/** Home-page carousel rules, kept pure so they can be tested. */

export type GameKey = "gherq" | "kelma" | "sellum" | "fil";
/**
 * The games the site offers, in the order of the home page and after a game: Għerq · Kelma · Sellum.
 * Kobba ("fil") is left out of the launch (the user, 2026-12-28: consistently harder than the others). Its page still
 * plays at /kobba, unlinked and out of search, and its puzzles and saved games go on. To bring it back, add "fil" here;
 * tests/games-offered.test.ts and tests/sellum.test.ts then fail on what to change. By hand: the share picture
 * (scripts/share-images), PRODUCT.md, AGENTS.md and docs/claude/games.md.
 */
export const GAMES: GameKey[] = ["gherq", "kelma", "sellum"];
export const isOffered = (game: string) => (GAMES as string[]).includes(game);
export const HOME_SLIDE = GAMES.indexOf("kelma");

/**
 * Where the carousel opens: on Kelma (the middle) unless it's finished today; then the first
 * game not finished today; if everything is finished, back on Kelma.
 */
export function defaultSlide(doneToday: boolean[], home = HOME_SLIDE): number {
  if (!doneToday[home]) return home;
  const i = doneToday.findIndex((done) => !done);
  return i < 0 ? home : i;
}
