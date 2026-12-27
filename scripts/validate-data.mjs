// Build-time content check. Runs before `next build` and fails it on any broken contract.
import { readFileSync } from "node:fs";
import { validateData, validateInDictionary, validateWordOfDay } from "../lib/validate-data.ts";
import { bookIndex, validateGameLinks } from "../lib/game-link-check.ts";
import { OWN_SPELLINGS, bookSpelling, bookWord } from "../lib/game-links.ts";
import { LINK_GAMES, bookRows, gameLinkedWords } from "./lib/game-linked-words.mjs";
import { sensitive, validateSensitive } from "../lib/sensitive-words.ts";
import { gherqDayIndex, sellumDayIndex } from "../lib/day-index.ts";
import { validateSellum } from "../lib/sellum/validate.ts";
import { validateGherq } from "../lib/gherq/validate.ts";
import { validateFil } from "./validate-fil.mjs";
import { FILES as GLOSS_FILES, TYPOS as GLOSS_TYPOS } from "./fix-gloss-typos.mjs";

const read = (f, dir = "kelma") => JSON.parse(readFileSync(new URL(`../data/${dir}/${f}`, import.meta.url), "utf8"));

// Every word the games link to a word page (lib/game-links.ts) must lead to the right entry, with the
// number its game's table (data/game-links/<game>.json, scripts/build-game-links.mjs) gives it.
const linkIndex = bookIndex(...bookRows());
const linkWords = gameLinkedWords();
const linkErrors = LINK_GAMES.flatMap((game) => {
  const numbers = read(`${game}.json`, "game-links");
  const number = (w, g) => bookWord(w, g, numbers)?.[1] ?? 0;
  return validateGameLinks(linkWords[game], linkIndex, bookSpelling, OWN_SPELLINGS, number);
});

// A published puzzle keeps the spelling it had when its word was respelt (QIRDA, now qerda), or made one with an entry
// spelt another way (FTEHEM, now ftiehem: a "remove" with `to`).
const oldSpellings = read("dizzjunarju-review.json", "source").filter((r) => r.do === "respell" || (r.do === "remove" && r.to)).map((r) => r.of);

const errors = [
  ...validateData({ answers: read("answers.json") }, read("valid-guesses.json")),
  ...validateWordOfDay(read("word-of-day.json")),
  ...validateSellum(read("puzzles.json", "sellum"), read("valid-guesses.json")),
  ...validateGherq(read("puzzles.json", "gherq"), read("lexicon.json", "gherq")),
  ...validateFil(read("puzzles.json", "fil")),
  ...validateInDictionary(
    {
      kelma: read("answers.json").map((e) => e.word),
      "word-of-day": read("word-of-day.json").map((e) => e.word),
      sellum: read("puzzles.json", "sellum").flatMap((p) => [p.start, p.target, ...p.example]),
      gherq: read("puzzles.json", "gherq").flatMap((p) => p.words.flatMap((w) => [w.word, ...w.alts])),
      "fil bonus": read("puzzles.json", "fil").flatMap((p) => p.bonus),
    },
    [...read("words.json", "dizzjunarju").map((r) => r[0]), ...oldSpellings],
  ),
  // … and only there: a puzzle still to come uses the new one
  ...validateInDictionary(
    {
      sellum: read("puzzles.json", "sellum").filter((p) => p.day > sellumDayIndex()).flatMap((p) => [p.start, p.target, ...p.example]),
      gherq: read("puzzles.json", "gherq").filter((p) => p.day > gherqDayIndex()).flatMap((p) => p.words.flatMap((w) => [w.word, ...w.alts])),
    },
    read("words.json", "dizzjunarju").map((r) => r[0]),
  ),
  // Guesses (Kelma and Sellum) may also be a form the dictionary lists under a headword (KOTBA), and so may
  // Kobba's theme words: collectives like ŻEBBUĠ are forms of their headword (2026-12-17).
  ...validateInDictionary(
    { "valid-guesses": read("valid-guesses.json"), fil: read("puzzles.json", "fil").flatMap((p) => p.words.map((w) => w.word)) },
    [...read("words.json", "dizzjunarju").map((r) => r[0]), ...read("forms.json", "dizzjunarju").flatMap((f) => (f ? f.split(" ") : []))],
  ),
  ...linkErrors,
  ...validateSensitive(sensitive(read("sensitive-words.json", "source")), {
    wordOfDay: read("word-of-day.json"),
    kelma: read("answers.json"),
    sellum: read("puzzles.json", "sellum"),
    gherq: read("puzzles.json", "gherq"),
    kobba: read("puzzles.json", "fil"),
  }),
];

// Typos fixed in Ġabra's meanings must not come back with a rebuild: run node scripts/fix-gloss-typos.mjs.
for (const f of GLOSS_FILES) {
  const text = readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8");
  for (const { wrong } of GLOSS_TYPOS) if (text.includes(wrong)) errors.push(`${f}: the typo ${wrong} is back (run node scripts/fix-gloss-typos.mjs)`);
}

if (errors.length) {
  console.error(`Kelma data check failed (${errors.length}):\n  ` + errors.join("\n  "));
  process.exit(1);
}
console.log("Kelma data check passed.");
