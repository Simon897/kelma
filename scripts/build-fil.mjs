// Builds Fil's puzzles: data/fil/puzzles.json, one per day (weekly for puzzles 1–4), from data/source/fil-themes.json.
//
//   node scripts/build-fil.mjs [--from N] [--fresh]   (then: node scripts/validate-fil.mjs)
//
// --fresh lays out every puzzle from N on again, picking its words anew (for a change to how words are picked).
//
// Puzzles with an index below N (default: tomorrow's, filPuzzleIndex() + 1) are copied as they are,
// meanings and bonus words included: today's may be half played, and past ones are in players' history.
// A puzzle already in data/fil/puzzles.json that passes every grid rule keeps its layout, so a
// published puzzle never changes. One that fails is laid out again with exactly the same words.
// A new puzzle picks 6–9 of its theme's `words` adding up to 48 letters: the most common ones that lay out
// (lowest average dictionary tier; since 2026-12-10, when the user found the puzzles too hard).
// A theme's `include` words (the user's picks, since 2026-12-13) go in when they can: a puzzle not yet out
// whose grid lacks one is laid out again, from the word sets with the most `include` words, easiest first.
// Collective nouns where there is one (2026-12-17, the user: "ŻEBBUĠ not ŻEBBUĠA"): a theme's `collectives`
// maps a collective (TUFFIEĦ) to the headword it is a form of (TUFFIEĦA, which must list it in
// data/dizzjunarju/forms.json); the puzzle shows the headword's meaning and is ranked by its tier.
// Other words must be Dizzjunarju headwords (data/dizzjunarju/words.json), which give their English meanings.
// Each puzzle also gets its bonus words, for the hints: every Dizzjunarju headword of 4+ letters
// that can be traced in its grid (since 2026-12-08: every word in every game is a dictionary word).
import { readFileSync, writeFileSync } from "node:fs";
import { checkPuzzle, layOut, rng, traceableWords, wordSetsByEase } from "./lib/fil-grid.mjs";
import { filPuzzleIndex } from "../lib/day-index.ts";
import { sensitive } from "../lib/sensitive-words.ts";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const OUT = new URL("../data/fil/puzzles.json", import.meta.url);
const themes = read("../data/source/fil-themes.json");
let existing = [];
try {
  existing = read("../data/fil/puzzles.json");
} catch {
  /* first build */
}

const up = (s) => s.toLocaleUpperCase("mt");
const meaning = new Map(); // word -> every meaning the dictionary gives it, in its order
for (const r of read("../data/dizzjunarju/words.json")) (meaning.get(up(r[0])) ?? meaning.set(up(r[0]), []).get(up(r[0]))).push(r[2]);
// The meaning shown: the first one, unless the theme names the sense it means in `senses`
// ({ "GĦAJN": "eye" }: GĦAJN's first meaning is "spring"; since 2026-12-08).
const meaningFor = (word, th) => {
  const hint = th.senses?.[word];
  const all = meaning.get(th.collectives?.[word] ?? word);
  if (!hint) return all[0];
  const m = all.find((g) => g.toLowerCase().includes(hint.toLowerCase()));
  if (!m) throw new Error(`${th.id}: no meaning of ${word} mentions "${hint}"`);
  return m;
};
const short = (m) => m.replace(/\([^)]*\)/g, "").split(";").map((s) => s.trim()).filter(Boolean).slice(0, 2).join("; ");

// Valid words for the hints: dictionary headwords, letters only.
const LETTERS = /^[A-ZĊĠĦŻ]+$/u;
const valid = new Set([...meaning.keys()].filter((w) => LETTERS.test(w)));

// How common a word is: the dictionary's tier, 1 = everyday to 5 = rare (the lowest of its entries).
const tier = new Map();
for (const r of read("../data/dizzjunarju/words.json")) {
  const w = up(r[0]);
  if (!tier.has(w) || r[4] < tier.get(w)) tier.set(w, r[4]);
}
const tierOf = (w) => tier.get(w) ?? 5;

// Every form the dictionary lists for each headword (forms.json runs parallel to words.json).
const formsOf = new Map();
const rows = read("../data/dizzjunarju/words.json");
read("../data/dizzjunarju/forms.json").forEach((line, i) => {
  const w = up(rows[i][0]);
  for (const x of (line || "").split(" ").filter(Boolean)) (formsOf.get(w) ?? formsOf.set(w, new Set()).get(w)).add(up(x));
});
for (const th of themes)
  for (const [coll, head] of Object.entries(th.collectives ?? {})) {
    if (!th.words.includes(coll)) throw new Error(`${th.id}: collective ${coll} isn't in its words`);
    if (!formsOf.get(head)?.has(coll)) throw new Error(`${th.id}: ${coll} isn't a form of ${head} in forms.json`);
  }

const rule = sensitive(read("../data/source/sensitive-words.json"));
const fromAt = process.argv.indexOf("--from");
const FROM = fromAt >= 0 ? Number(process.argv[fromAt + 1]) : filPuzzleIndex() + 1;
if (!Number.isInteger(FROM) || FROM < 0) throw new Error("--from needs a puzzle index (0 or more)");

const FRESH = process.argv.includes("--fresh");
const report = [];
const puzzles = themes.map((th, i) => {
  const number = i + 1;
  const old = i >= FROM && FRESH ? undefined : existing.find((p) => p.id === th.id);
  if (i < FROM) {
    if (existing[i]?.id !== th.id) throw new Error(`puzzle ${number} is already out (${existing[i]?.id}): fil-themes.json can't change it to ${th.id}`);
    return existing[i];
  }
  const include = th.include ?? [];
  const lacks = old && include.some((w) => !old.words.some((x) => x.word === w));
  let layout = old && !lacks && checkPuzzle(old).length === 0 ? { grid: old.grid, words: old.words } : null;
  if (!layout) {
    const r = rng(20261118 + number);
    // A failing published puzzle keeps its words; a new one tries word sets from the easiest down.
    const has = (set) => set.filter((w) => include.includes(w)).length;
    const sets =
      old && !lacks
        ? [old.words.map((w) => w.word)]
        : include.length
          ? wordSetsByEase(th.words, (w) => tierOf(th.collectives?.[w] ?? w), r).sort((a, b) => has(b) - has(a)).slice(0, 120) // stable: easiest first within a count
          : wordSetsByEase(th.words, (w) => tierOf(th.collectives?.[w] ?? w), r).slice(0, 60);
    if (!sets.length) throw new Error(`${th.id}: no 6–9 of its words add up to 48 letters`);
    for (const chosen of sets) {
      for (let t = 0; t < (old && !lacks ? 400 : 8) && !layout; t++) {
        const order = r.shuffle([...chosen]);
        const got = layOut(order, r, Date.now() + 2000);
        if (got) layout = { grid: got.grid, words: order.map((word, j) => ({ word, path: got.paths[j] })) };
      }
      if (layout) break;
    }
    if (!layout) throw new Error(`${th.id}: couldn't lay out a grid`);
    const missing = include.filter((w) => !layout.words.some((x) => x.word === w));
    report.push({ number, id: th.id, why: lacks ? [`new words${missing.length ? `, left out: ${missing.join(" ")}` : ""}`] : old ? checkPuzzle(old) : ["new"] });
  }
  for (const w of layout.words) if (!meaning.has(w.word) && !th.collectives?.[w.word]) throw new Error(`${th.id}: ${w.word} isn't a Dizzjunarju headword`);
  for (const w of layout.words) if (rule.never(w.word)) throw new Error(`${th.id}: ${w.word} is never featured (lib/sensitive-words.ts)`);
  const shown = (word) => short(rule.clean(word, meaningFor(word, th)));
  // A theme's `firstSense` words show only their first meaning (PASTIZZ's second is vulgar; 2026-12-17).
  const glossOf = (word) => (th.firstSense?.includes(word) ? shown(word).split(";")[0].trim().replace(/\.$/, "") : shown(word));
  const words = layout.words.map(({ word, path }) => ({ word, gloss: glossOf(word), path }));
  const own = new Set(words.map((w) => w.word));
  const bonus = [...traceableWords(layout.grid, valid)].filter((w) => !own.has(w)).sort();
  return { number, id: th.id, theme: th.theme, grid: layout.grid, words, bonus };
});

writeFileSync(OUT, "[\n" + puzzles.map((p) => JSON.stringify(p)).join(",\n") + "\n]\n");
console.log(`Wrote ${puzzles.length} puzzles to data/fil/puzzles.json.`);
for (const p of puzzles) console.log(`  #${p.number} ${p.id}: ${p.words.map((w) => w.word).join(", ")} (${p.bonus.length} bonus words)`);
if (report.length) {
  console.log("Laid out again:");
  for (const r of report) console.log(`  #${r.number} ${r.id}: ${r.why.join("; ")}`);
}
