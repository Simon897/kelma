// Checks a draft file of Kobba (code name Fil) themes and writes its review list.
//
//   node scripts/fil-theme-check.mjs data/source/fil-themes-draft2.json [review.md]
//
// For every theme: each word must be a Dizzjunarju headword (letters only), the theme needs 6–9 of its
// words adding up to exactly 48 tiles, and those must lay out in a 6×8 grid without crossings (the same
// rules as scripts/build-fil.mjs). It also flags ids or titles already used in fil-themes.json or an
// earlier draft. With a second argument it writes a Markdown review list with each word's meaning (the
// one the game would show) and a ° on uncommon words (dictionary tier 4–5). Exits 1 if any theme fails.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { layOut, pickWords, rng } from "./lib/fil-grid.mjs";

const [draftPath, outPath] = process.argv.slice(2);
if (!draftPath) throw new Error("usage: node scripts/fil-theme-check.mjs <draft.json> [review.md]");
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const themes = read(draftPath);
const dict = read(new URL("../data/dizzjunarju/words.json", import.meta.url));

const up = (s) => s.toLocaleUpperCase("mt");
const LETTERS = /^[A-ZĊĠĦŻ]+$/u;
const entries = new Map(); // word -> [{gloss, tier}]
for (const r of dict) (entries.get(up(r[0])) ?? entries.set(up(r[0]), []).get(up(r[0]))).push({ gloss: r[2], tier: r[4] });
const short = (m) => m.replace(/\([^)]*\)/g, "").split(";").map((s) => s.trim()).filter(Boolean).slice(0, 2).join("; ");
const meaningOf = (w, th) => {
  const all = entries.get(w);
  const hint = th.senses?.[w];
  return (hint && all.find((e) => e.gloss.toLowerCase().includes(hint.toLowerCase()))) || all[0];
};

// Themes already live or drafted elsewhere, so a batch doesn't repeat one.
const others = [];
for (const f of ["../data/source/fil-themes.json", "../data/source/fil-themes-draft.json"]) {
  const u = new URL(f, import.meta.url);
  if (existsSync(u) && !draftPath.replace(/\\/g, "/").endsWith(f.slice(3))) others.push(...read(u));
}
const usedIds = new Set(others.map((t) => t.id));
const usedTitles = new Set(others.map((t) => t.theme.mt.toLowerCase()));

let failed = 0;
const md = [];
const seen = new Set();
for (const th of themes) {
  const problems = [];
  if (usedIds.has(th.id) || seen.has(th.id)) problems.push(`id "${th.id}" is already used`);
  if (usedTitles.has(th.theme.mt.toLowerCase())) problems.push(`title "${th.theme.mt}" is already used`);
  seen.add(th.id);
  for (const w of th.words) {
    if (!LETTERS.test(w)) problems.push(`${w}: not letters only`);
    else if (!entries.has(w)) problems.push(`${w}: not a Dizzjunarju headword`);
  }
  if (new Set(th.words).size !== th.words.length) problems.push("a word is listed twice");
  let grid = null;
  if (!problems.length) {
    const r = rng(20261210);
    for (let n = 0; n < 300 && !grid; n++) {
      const p = pickWords(th.words, r);
      if (!p) break;
      if (layOut(r.shuffle([...p]), r, Date.now() + 1500)) grid = p;
    }
    if (!grid) problems.push("no 6–9 of its words fill a 6×8 grid");
  }
  const tilesAll = th.words.reduce((s, w) => s + [...w].length, 0);
  console.log(`${problems.length ? "FAIL" : "ok  "} ${th.id} (${th.words.length} words, ${tilesAll} tiles)${problems.length ? ": " + problems.join("; ") : ""}`);
  if (problems.length) failed++;
  md.push(`## ${th.theme.mt} (${th.theme.en})${problems.length ? " ⚠ " + problems.join("; ") : ""}`, "");
  for (const w of th.words) {
    const e = entries.get(w) ? meaningOf(w, th) : null;
    md.push(`- **${w}**${e && e.tier >= 4 ? " °" : ""}: ${e ? short(e.gloss) : "(not in the dictionary)"}`);
  }
  md.push("");
}
console.log(`${themes.length - failed} of ${themes.length} themes pass.`);
if (outPath) {
  const head = [
    `# Kobba: draft themes for review (${draftPath.split(/[\\/]/).pop()})`,
    "",
    `${themes.length} themes. Every word is a Dizzjunarju headword and every theme fills a 6×8 grid (6–9 of its`,
    "words adding up to 48 tiles, laid out without crossings); a game uses only some of each list. The meaning",
    "is the one the game would show. ° marks an uncommon word (dictionary tier 4–5).",
    "",
    "To review: strike words or whole themes, fix titles, add words (they must be in the dictionary).",
    "Approved themes move into `fil-themes.json` in the order they should run. Nothing here is live.",
    "",
  ];
  writeFileSync(outPath, head.concat(md).join("\n"));
}
process.exit(failed ? 1 : 0);
