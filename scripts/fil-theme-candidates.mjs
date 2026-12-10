// Suggests words for Kobba (code name Fil) themes from the Dizzjunarju, to curate by hand.
//
//   node scripts/fil-theme-candidates.mjs <specs.json> [out.md]
//
// specs.json: [{ "id", "mt", "en", "match": ["regex", ...], "not": ["regex", ...] }, ...]
// Each `match` is a case-insensitive regex tried on a headword's English meaning (word boundaries are
// up to you, e.g. "\\bfish\\b"); `not` drops meanings that also match. Words are listed most common
// first (the dictionary's tier, 1 = everyday to 5 = rare), with their tile count (GĦ and IE are two).
// The output is a starting list, not a theme: a person or a chat still picks the words, writes them
// into a draft file and runs scripts/fil-theme-check.mjs on it.
import { readFileSync, writeFileSync } from "node:fs";

const [specPath, outPath] = process.argv.slice(2);
if (!specPath) throw new Error("usage: node scripts/fil-theme-candidates.mjs <specs.json> [out.md]");
const specs = JSON.parse(readFileSync(specPath, "utf8"));
const dict = JSON.parse(readFileSync(new URL("../data/dizzjunarju/words.json", import.meta.url), "utf8"));

const up = (s) => s.toLocaleUpperCase("mt");
const LETTERS = /^[A-ZĊĠĦŻ]+$/u;
const tiles = (w) => [...w].length;

const lines = [];
for (const s of specs) {
  const yes = s.match.map((r) => new RegExp(r, "i"));
  const no = (s.not ?? []).map((r) => new RegExp(r, "i"));
  const hits = new Map();
  for (const [word, pos, gloss, , tier, archaic] of dict) {
    const w = up(word);
    if (!LETTERS.test(w) || archaic || tiles(w) < 3 || tiles(w) > 10) continue;
    if (!yes.some((r) => r.test(gloss)) || no.some((r) => r.test(gloss))) continue;
    const old = hits.get(w);
    if (!old || tier < old.tier) hits.set(w, { w, pos, gloss, tier });
  }
  const list = [...hits.values()].sort((a, b) => a.tier - b.tier || a.w.localeCompare(b.w, "mt"));
  lines.push(`## ${s.id}: ${s.mt} (${s.en}), ${list.length} words`, "");
  for (const h of list.slice(0, 60)) lines.push(`- ${h.w} [${tiles(h.w)}] t${h.tier} ${h.pos}: ${h.gloss.slice(0, 90)}`);
  lines.push("");
}
const text = lines.join("\n");
if (outPath) writeFileSync(outPath, text);
else console.log(text);
