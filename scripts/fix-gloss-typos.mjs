// Corrects typos in Ġabra's English meanings (data/source/gloss-typos.json) wherever they were copied:
// the dictionary, the games' meanings and the source lists. Safe to run again; run it after any import
// or rebuild that copies meanings from Ġabra. scripts/validate-data.mjs fails the build if one comes back.
//   node scripts/fix-gloss-typos.mjs
import { readFileSync, writeFileSync } from "node:fs";

export const FILES = [
  "dizzjunarju/words.json",
  "kelma/word-of-day.json",
  "sellum/glosses.json",
  "source/answer-candidates.json",
  "source/lexemes.json",
  "source/word-sheet.json",
  "gherq/puzzles.json", // Għerq copies the meanings into its puzzles
];
export const TYPOS = JSON.parse(readFileSync(new URL("../data/source/gloss-typos.json", import.meta.url), "utf8"));

/** Fixes a meaning, all senses joined with "; " (quotes in the list only anchor a whole meaning in the JSON files). */
export const fixGloss = (g) => TYPOS.reduce((t, { wrong, right }) => t.split(wrong.replace(/"/g, "")).join(right.replace(/"/g, "")), g);
/** Fixes a list of senses as Ġabra gives them (a typo can span two of them). */
export const fixGlosses = (list) => (list.length ? fixGloss(list.join("; ")).split("; ").filter(Boolean) : list);

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("fix-gloss-typos.mjs")) {
  for (const f of FILES) {
    const url = new URL(`../data/${f}`, import.meta.url);
    let s = readFileSync(url, "utf8");
    let n = 0;
    for (const { wrong, right } of TYPOS) n += s.split(wrong).length - 1, (s = s.split(wrong).join(right));
    JSON.parse(s);
    if (n) writeFileSync(url, s);
    console.log(`${f}: ${n} fixed`);
  }
}
