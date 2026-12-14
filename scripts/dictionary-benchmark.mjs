// The dictionary benchmark (docs/dictionary-benchmark.md): scores the Dizzjunarju's own search on the
// fixed searches in data/source/dictionary-benchmark.json, and measures how much of written Maltese it
// covers, from a word-count list of Maltese Wikipedia (made by the word-discovery runs, outside the project).
//
//   node scripts/dictionary-benchmark.mjs [wiki-counts.tsv]
//
// The default counts file is %LOCALAPPDATA%/kelma-discovery/wiki/wiki-counts.tsv. English searches that need
// the related-words model ("physician", phrases) are scored by the model-free search only, so they show
// what a reader gets before the model loads; data/source/related-search-test.json covers the model.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createJiti } from "jiti";

const root = join(import.meta.dirname, "..");
const jiti = createJiti(import.meta.url);
const { buildEntries, attachForms, searchExact } = await jiti.import(join(root, "lib/dizzjunarju-book.ts"));
const rows = JSON.parse(readFileSync(join(root, "data/dizzjunarju/words.json"), "utf8"));
const forms = JSON.parse(readFileSync(join(root, "data/dizzjunarju/forms.json"), "utf8"));
const ents = buildEntries(rows);
attachForms(ents, forms);

// 1. the fixed searches
const { queries } = JSON.parse(readFileSync(join(root, "data/source/dictionary-benchmark.json"), "utf8"));
let passed = 0;
console.log("Fixed searches (expected headword in the first three results):");
for (const { q, expect, kind } of queries) {
  const r = searchExact(ents, q);
  const top = r.hits.slice(0, 3).map((i) => ents[i].w);
  const ok = top.includes(expect);
  if (ok) passed++;
  console.log(`  ${ok ? "pass" : "MISS"}  ${q.padEnd(24)} ${kind.padEnd(30)} -> ${top.join(", ") || "(nothing)"}`);
}
console.log(`  ${passed} of ${queries.length}\n`);

// 2. entries
const glossed = rows.filter((r) => r[2]).length;
console.log(`Entries: ${rows.length} (${glossed} with an English meaning); search forms: ${forms.reduce((n, f) => n + (f ? f.split(" ").length : 0), 0)}\n`);

// 3. coverage of written Maltese: the commonest words of Maltese Wikipedia that are written in lower case
// (so not names), and how many a reader looking them up would find as a Maltese word
const counts = process.argv[2] || join(process.env.LOCALAPPDATA || "", "kelma-discovery/wiki/wiki-counts.tsv");
if (!existsSync(counts)) {
  console.log(`No word counts at ${counts}: coverage skipped.`);
} else {
  const words = [];
  for (const line of readFileSync(counts, "utf8").split("\n").slice(1)) {
    const [word, freq, , , lower] = line.split("\t");
    const f = Number(freq);
    if (!word || !f || Number(lower) / f < 0.9 || /[0-9]/.test(word) || word.length < 2) continue;
    words.push([word.toLowerCase(), f]);
  }
  console.log("Coverage of written Maltese (lower-case words of Maltese Wikipedia, found as a Maltese word):");
  for (const n of [1000, 5000, 20000]) {
    const top = words.slice(0, n);
    let types = 0, tokens = 0, all = 0;
    const missed = [];
    for (const [w, f] of top) {
      all += f;
      if (searchExact(ents, w).isMaltese) {
        types++;
        tokens += f;
      } else if (missed.length < 15) missed.push(w);
    }
    console.log(`  top ${String(n).padEnd(6)} words: ${((100 * types) / top.length).toFixed(1)}% of the words, ${((100 * tokens) / all).toFixed(1)}% of their uses`);
    if (n === 1000) console.log(`    first missed: ${missed.join(", ")}`);
  }
}
