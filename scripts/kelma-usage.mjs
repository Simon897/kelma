// Counts how often each 5-tile Dizzjunarju headword is used in real Maltese text, for
// scripts/build-kelma.mjs ("natives know it": a word nobody writes is never an answer).
//
//   node scripts/kelma-usage.mjs <wiki-counts.tsv> <leipzig words.txt> [more leipzig words.txt …]
//
// Inputs live outside the project (see docs/claude/history/2026-12-22-word-discovery.md): wiki-counts.tsv from
// scripts/discovery/count-wikipedia.mjs (word, freq, articles …; it splits il-kelb into il and kelb),
// and Leipzig "*-words.txt" files (id, word, count; il-kelb stays one token, so a word after the
// article or a joined preposition, il-kaxxa or fil-kaxxa, counts too).
// Writes data/source/kelma-usage.json: { WORD: uses per million words, all sources together }.
import { readFileSync, writeFileSync } from "node:fs";

const [wikiFile, ...leipzigFiles] = process.argv.slice(2);
if (!wikiFile || leipzigFiles.length === 0) {
  console.error("usage: node scripts/kelma-usage.mjs <wiki-counts.tsv> <leipzig words.txt> …");
  process.exit(1);
}

const read = (p) => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url), "utf8"));
const wanted = new Set(
  read("dizzjunarju/words.json")
    .map((r) => r[0].toLowerCase())
    .filter((w) => Array.from(w).length === 5 && /^[a-zċġħż]+$/.test(w)),
);

const uses = new Map();
let total = 0;
const add = (word, n) => {
  if (wanted.has(word)) uses.set(word, (uses.get(word) ?? 0) + n);
};

for (const line of readFileSync(wikiFile, "utf8").split("\n").slice(1)) {
  const [word, freq] = line.split("\t");
  const n = Number(freq);
  if (!word || !Number.isFinite(n)) continue;
  total += n;
  add(word.toLowerCase(), n);
}
for (const file of leipzigFiles) {
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const [, token, count] = line.split("\t");
    const n = Number(count);
    if (!token || !Number.isFinite(n)) continue;
    total += n;
    const t = token.toLowerCase().replace(/’/g, "'");
    // il-kaxxa, fil-kaxxa, ix-xemx: the word after a short joined article or preposition.
    const m = t.match(/^[a-zċġħż']{1,6}-(.+)$/);
    add(m ? m[1] : t, n);
  }
}

const perMillion = Object.fromEntries(
  [...wanted].sort().map((w) => [w.toUpperCase(), Math.round(((uses.get(w) ?? 0) / total) * 1e6 * 100) / 100]),
);
writeFileSync(new URL("../data/source/kelma-usage.json", import.meta.url), JSON.stringify(perMillion) + "\n");
console.log(`${Object.keys(perMillion).length} words; ${(total / 1e6).toFixed(1)} million running words counted`);
