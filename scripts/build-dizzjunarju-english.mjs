// Builds the table behind one-word English "related words" searches in the Dizzjunarju, so they need
// no language model in the browser.
//
//   npm install --no-save @huggingface/transformers     (once; it is not a dependency of the site)
//   node scripts/build-dizzjunarju-english.mjs [<en_50k.txt> <english-wordnet-2026.xml or .xml.gz>]
//
// With no arguments it reads both from ~/.cache/kelma-english/ (en_50k.txt and oewn.xml.gz), where
// they are kept outside the project. If they are gone, fetch them again from the addresses below.
//
// Always after words.json changes (with build-dizzjunarju-embeddings.mjs): the table holds rows of
// words.json, and the tests fail if it was built from another words.json.
//
// The words: the 20,000 commonest English words in FrequencyWords' en_50k.txt (Hermit Dave, from
// OpenSubtitles, CC BY-SA 4.0: https://github.com/hermitdave/FrequencyWords, content/2018/en/en_50k.txt),
// kept to small-letter words that Open English WordNet lists (CC BY 4.0: https://en-word.net/), so names,
// slang and typos drop out. Both are credited on the about page. Neither is shipped as such: only the
// words, each with its related entries.
//
// For each word, the 12 entries whose meanings are closest, worked out with bge-base-en-v1.5 (MIT,
// 768 numbers per meaning: too big to run in the browser, better than the browser's all-MiniLM-L6-v2),
// ranked as the browser ranks them: each entry by its closest meaning, minus 0.015 per tier, so between
// near-equal ones the more common word comes first. Tested on data/source/related-search-test.json on
// 2026-12-14 (see docs/claude/history/2026-12-22-dizzjunarju.md).
//
// Writes public/dizzjunarju-search/english.txt. First line: "en <entries> <check>", the number of rows
// in words.json and a check number of their words and meanings (fnv1a below). Then one line per word,
// commonest first: the word, then its entries' rows of words.json in base 36, closest first, separated
// by spaces. The browser (lib/dizzjunarju-related.ts) refuses a table whose count doesn't match.
//
// The model (about 110 MB) is cached outside the project, in KELMA_MODEL_CACHE or ~/.cache/kelma-models.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { gunzipSync, gzipSync, brotliCompressSync } from "node:zlib";

export const MODEL = "Xenova/bge-base-en-v1.5";
export const WORDS = 20000;
export const TOP = 12;
const MAX_SENSES = 6; // as build-dizzjunarju-embeddings.mjs

/** FNV-1a over every row's word and meaning: the same function is in lib/dizzjunarju-related.ts. */
export function fnv1a(rows) {
  let h = 0x811c9dc5;
  for (const r of rows) {
    const s = `${r[0]}\t${r[2]}\n`;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  }
  return h.toString(36);
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop());
if (isMain) await main();

async function main() {
  const inputs = join(homedir(), ".cache", "kelma-english");
  const [freqFile = join(inputs, "en_50k.txt"), wordnetFile = join(inputs, "oewn.xml.gz")] = process.argv.slice(2);
  for (const f of [freqFile, wordnetFile]) {
    if (!existsSync(f)) {
      console.error(`Missing ${f}.\nUsage: node scripts/build-dizzjunarju-english.mjs [<en_50k.txt> <english-wordnet-2026.xml[.gz]>]`);
      process.exit(1);
    }
  }
  let T;
  try {
    T = await import("@huggingface/transformers");
  } catch {
    console.error("Missing @huggingface/transformers. Run: npm install --no-save @huggingface/transformers");
    process.exit(1);
  }
  T.env.cacheDir = process.env.KELMA_MODEL_CACHE || join(homedir(), ".cache", "kelma-models");

  // WordNet's lemmas: one-word ones in small letters.
  const raw = readFileSync(wordnetFile);
  const xml = (wordnetFile.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8");
  const lemmas = new Set();
  for (const m of xml.matchAll(/<Lemma writtenForm="([a-z]+)"/g)) lemmas.add(m[1]);
  if (lemmas.size < 50000) throw new Error(`Only ${lemmas.size} lemmas in ${wordnetFile}: is it Open English WordNet's XML?`);

  const list = [];
  for (const line of readFileSync(freqFile, "utf8").split("\n")) {
    const w = line.split(" ")[0].trim();
    if (/^[a-z]+$/.test(w) && lemmas.has(w) && !list.includes(w)) list.push(w);
    if (list.length >= WORDS) break;
  }
  if (list.length < WORDS) throw new Error(`Only ${list.length} words from ${freqFile}`);

  const words = JSON.parse(readFileSync(new URL("../data/dizzjunarju/words.json", import.meta.url), "utf8"));
  const senses = [];
  const owner = [];
  words.forEach((e, i) => {
    for (const s of e[2].split(";").map((x) => x.trim()).filter(Boolean).slice(0, MAX_SENSES)) {
      senses.push(s);
      owner.push(i);
    }
  });

  const embed = await T.pipeline("feature-extraction", MODEL, { dtype: "q8" });
  const run = async (texts, label) => {
    let out = null;
    let dim = 0;
    for (let i = 0; i < texts.length; i += 64) {
      const r = await embed(texts.slice(i, i + 64), { pooling: "cls", normalize: true });
      if (!out) {
        dim = r.dims.at(-1);
        out = new Float32Array(texts.length * dim);
      }
      out.set(r.data, i * dim);
      if (i % 3200 === 0) console.log(`${label}: ${i} / ${texts.length}`);
    }
    return { v: out, dim };
  };
  const { v: sv, dim } = await run(senses, "meanings");
  const { v: qv } = await run(list, "words");

  const lines = [`en ${words.length} ${fnv1a(words)}`];
  const best = new Float32Array(words.length);
  for (let k = 0; k < list.length; k++) {
    best.fill(-9);
    const q = k * dim;
    for (let i = 0; i < senses.length; i++) {
      const o = i * dim;
      let x = 0;
      for (let j = 0; j < dim; j++) x += qv[q + j] * sv[o + j];
      if (x > best[owner[i]]) best[owner[i]] = x;
    }
    const rank = (r) => best[r] - 0.015 * words[r][4];
    const top = [];
    for (let r = 0; r < words.length; r++) {
      if (best[r] === -9) continue;
      if (top.length < TOP || rank(r) > rank(top[TOP - 1])) {
        top.push(r);
        top.sort((a, b) => rank(b) - rank(a));
        if (top.length > TOP) top.pop();
      }
    }
    lines.push(`${list[k]} ${top.map((r) => r.toString(36)).join(" ")}`);
  }

  const text = lines.join("\n") + "\n";
  mkdirSync(new URL("../public/dizzjunarju-search/", import.meta.url), { recursive: true });
  writeFileSync(new URL("../public/dizzjunarju-search/english.txt", import.meta.url), text);
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  console.log(
    `Wrote public/dizzjunarju-search/english.txt: ${list.length} words, ${kb(text.length)} (gzip ${kb(gzipSync(text).length)}, brotli ${kb(brotliCompressSync(text).length)}).`,
  );
}
