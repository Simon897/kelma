// Builds data/dizzjunarju/related.json: for each word with no family (no other word from its root), up to five
// words close to it in meaning, for the home page's pop-up book. They are the word page's "same meaning" and
// "related words", worked out by the same code, because the vectors behind them are far too big for the home page.
//
//   node scripts/build-dizzjunarju-home.mjs      (about a minute; needs embeddings.bin to match words.json)
//
// The numbers are rows of words.json in base 36, so `npm run dictionary` runs this after the vectors, and
// tests/home-book.test.ts fails if the file no longer matches.
import { createJiti } from "jiti";
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";

const TOP = 5;
const root = fileURLToPath(new URL("..", import.meta.url));
const jiti = createJiti(import.meta.url);
const { bookEntries, wordPageData } = await jiti.import(join(root, "lib/word-page.ts"));
const { ents } = bookEntries();
/** the words that need them: no other word shares their root */
const size = new Map();
for (const e of ents) if (e.root) size.set(e.root, (size.get(e.root) ?? 0) + 1);
const alone = ents.filter((e) => !e.root || size.get(e.root) === 1);

if (!isMainThread) {
  const { from, of } = workerData;
  const row = new Map(ents.map((e) => [`${e.w}\t${e.hn}`, e.ri]));
  const out = [];
  for (let i = from; i < alone.length; i += of) {
    const { w, hn, ri } = alone[i];
    const p = wordPageData(w, hn);
    const words = [...p.sameMeaning, ...p.near].slice(0, TOP);
    if (words.length) out.push([ri, words.map(([w, hn]) => row.get(`${w}\t${hn}`).toString(36)).join(" ")]);
  }
  parentPort.postMessage(out);
} else {
  const { wordsCheck } = await jiti.import(join(root, "lib/dizzjunarju-related.ts"));
  const words = await jiti.import(join(root, "data/dizzjunarju/words.json"), { default: true });
  if (!wordPageData("qattus")?.near.length) {
    console.error("No related words: run scripts/build-dizzjunarju-embeddings.mjs first.");
    process.exit(1);
  }
  const of = Math.max(1, Math.min(8, availableParallelism() - 2));
  const parts = await Promise.all(
    Array.from({ length: of }, (_, from) =>
      new Promise((done, fail) => new Worker(new URL(import.meta.url), { workerData: { from, of } }).once("message", done).once("error", fail)),
    ),
  );
  const rows = words.map(() => "");
  for (const [ri, list] of parts.flat()) rows[ri] = list;
  writeFileSync(join(root, "data/dizzjunarju/related.json"), JSON.stringify({ check: wordsCheck(words), rows }) + "\n");
  console.log(`Wrote data/dizzjunarju/related.json: ${rows.filter(Boolean).length} words with related words.`);
}
