/**
 * Brings the games' accepted guesses in step with the dictionary, then recounts Sellum's routes:
 *
 *   node scripts/update-guesses.mjs            (--dry only says what would change)
 *
 * - data/kelma/valid-guesses.json (Kelma's and Sellum's guesses): every 5-character headword or listed form,
 *   Maltese letters only. No accents (UNITÀ: there is no key for them), hyphens or apostrophes. In Maltese
 *   order, without the words in HELD_OUT.
 * - data/sellum/puzzles.json: only each day's `routes`, the number on the end screen. A ladder that is no longer
 *   exactly 4 steps is reported and nothing is written: it needs another ladder, and that is the user's choice.
 *
 * Run it after a dictionary change, then build-sellum-glosses.mjs and build-game-links.mjs.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { LADDER_STEPS, buildGraph, countShortestRoutes, distancesFrom } from "../lib/sellum/graph.ts";

const dry = process.argv.includes("--dry");
const url = (p) => new URL(`../data/${p}`, import.meta.url);
const text = (p) => readFileSync(url(p), "utf8");
const read = (p) => JSON.parse(text(p));

/** Words kept out on purpose, and why. */
const HELD_OUT = {
  // 2026-12-22: "she arms", a form of arma. It cuts Sellum's day 9, KARMA-TERRA, to 3 steps, and a played ladder
  // can't be replaced. Let it in once that day has another ladder.
  TARMA: "Sellum day 9",
  // 2026-12-25: a mattock, added to the dictionary. MARKA-MARRA-SARRA-SAKRA would cut the played day 15 to 3 steps.
  MARRA: "Sellum day 15",
};

const OK = /^[abdefgħhijklmnopqrstuvwxzċġż]{5}$/;
const spellings = [...read("dizzjunarju/words.json").map((r) => r[0]), ...read("dizzjunarju/forms.json").flatMap((f) => (f ? f.split(" ") : []))];
const wanted = new Set(spellings.map((w) => w.toLocaleLowerCase("mt")).filter((w) => OK.test(w)).map((w) => w.toLocaleUpperCase("mt")));
for (const w of Object.keys(HELD_OUT)) wanted.delete(w);

const before = read("kelma/valid-guesses.json");
const had = new Set(before);
const added = [...wanted].filter((w) => !had.has(w));
const dropped = before.filter((w) => !wanted.has(w));
const guesses = [...wanted].sort(new Intl.Collator("mt").compare);
console.log(`guesses: ${before.length} -> ${guesses.length}\n  added ${added.length}: ${added.join(" ")}\n  dropped ${dropped.length}: ${dropped.join(" ")}`);

const graph = buildGraph(guesses);
let puzzles = text("sellum/puzzles.json");
const broken = [];
for (const p of JSON.parse(puzzles)) {
  const toTarget = distancesFrom(graph, p.target);
  if (toTarget.get(p.start) !== LADDER_STEPS) {
    broken.push(`day ${p.day} ${p.start}-${p.target}: ${toTarget.get(p.start) ?? "no route"}`);
    continue;
  }
  const routes = countShortestRoutes(graph, p.start, toTarget);
  if (routes === p.routes) continue;
  console.log(`  sellum day ${p.day} ${p.start}-${p.target}: routes ${p.routes} -> ${routes}`);
  // in place, so the file keeps its layout of one day a line
  puzzles = puzzles.replace(new RegExp(`("day":${p.day},.*?"routes":)\\d+`), `$1${routes}`);
}
if (broken.length) console.error(`Sellum ladders that are no longer ${LADDER_STEPS} steps:\n  ${broken.join("\n  ")}`);
if (!dry && !broken.length) {
  writeFileSync(url("kelma/valid-guesses.json"), JSON.stringify(guesses) + "\n");
  writeFileSync(url("sellum/puzzles.json"), puzzles);
}
process.exit(broken.length ? 1 : 0);
