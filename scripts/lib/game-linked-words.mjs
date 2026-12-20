// Every word each game links to a word page (lib/game-links.ts), with the meaning shown beside it, on every
// day of its data: for scripts/build-game-links.mjs (which writes data/game-links/<game>.json) and
// scripts/validate-data.mjs (which checks them). Sellum can show any guess (a player's own ladder), so all of
// them; a form (KOTBA) stands for the headword its meaning names.
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), "utf8"));

/** The games' link tables, by file name in data/game-links/. */
export const LINK_GAMES = ["kelma", "word-of-day", "sellum", "gherq", "fil"];

/** game → [{ where, word, gloss }] */
export function gameLinkedWords() {
  const glosses = read("sellum/glosses.json");
  return {
    kelma: read("kelma/answers.json").map((e) => ({ where: `kelma day ${e.day}`, word: e.word, gloss: e.gloss })),
    "word-of-day": read("kelma/word-of-day.json").map((e, i) => ({ where: `word-of-day[${i}]`, word: e.word, gloss: e.gloss })),
    sellum: read("kelma/valid-guesses.json").map((w) => {
      const g = glosses[w];
      return typeof g === "object" ? { where: `sellum ${w}`, word: g.lemma, gloss: g.gloss } : { where: `sellum ${w}`, word: w, gloss: g ?? "" };
    }),
    gherq: read("gherq/puzzles.json").flatMap((p) => p.words.map((w) => ({ where: `gherq day ${p.day}`, word: w.word, gloss: w.gloss }))),
    fil: read("fil/puzzles.json").flatMap((p) => p.words.map((w) => ({ where: `kobba #${p.number}`, word: w.word, gloss: w.gloss }))),
  };
}

/** The book, indexed (lib/game-link-check.ts's bookIndex). */
export const bookRows = () => [read("dizzjunarju/words.json"), read("dizzjunarju/forms.json")];
