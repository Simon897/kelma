// How many days of puzzles each game has left, and the last day of each.
//
//   node scripts/days-left.mjs [warn days=60]
//
// Exits with code 1 when a game has fewer than [warn days] left, so a scheduled check can alert.
// Once a game runs out it repeats its puzzles from the first one (lib/repeat.ts), so running out
// shows old puzzles again rather than an empty screen.
import { readFileSync } from "node:fs";
import { EPOCH, SELLUM_EPOCH, GHERQ_EPOCH, FIL_DAILY_START, daysSince } from "../lib/day-index.ts";

const warn = Number(process.argv[2] ?? 60);
const read = (p) => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url), "utf8"));
const count = (list) => (Array.isArray(list) ? list : list.puzzles).length;
const FIL_WEEKLY = 4; // puzzles 1-4 came out weekly, before FIL_DAILY_START

const games = [
  { name: "Kelma", start: EPOCH, days: count(read("kelma/answers.json")) },
  { name: "Sellum", start: SELLUM_EPOCH, days: count(read("sellum/puzzles.json")) },
  { name: "Għerq", start: GHERQ_EPOCH, days: count(read("gherq/puzzles.json")) },
  { name: "Kobba", start: FIL_DAILY_START, days: count(read("fil/puzzles.json")) - FIL_WEEKLY },
];
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
let low = false;
for (const g of games) {
  const last = addDays(g.start, g.days - 1);
  const left = g.days - 1 - daysSince(g.start); // after today
  const flag = left < warn ? (left < 0 ? "  REPEATING" : "  LOW") : "";
  if (left < warn) low = true;
  console.log(`${g.name.padEnd(7)} last new puzzle ${last}, ${left} days left${flag}`);
}
process.exit(low ? 1 : 0);
