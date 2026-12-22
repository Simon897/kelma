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
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { availableParallelism, homedir } from "node:os";
import { join } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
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
if (!isMainThread && workerData?.rank) parentPort.postMessage(rankWords(workerData.rank));
else if (isMain && isMainThread) await main();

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
  // One text at a time: the q8 model scales its numbers over a whole batch, so in a batch a text's vector
  // depends on its neighbours, and one new meaning reshuffled the whole table (found 2026-12-22). Alone, the
  // same text always gives the same vector, so the vectors are kept for the next rebuild, outside the project.
  const dim = 768;
  const store = join(T.env.cacheDir, "english-vectors-v1");
  const madeBy = `${MODEL} q8, transformers ${T.env.version}`;
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const kept = new Map();
  if (existsSync(`${store}.json`) && existsSync(`${store}.bin`)) {
    const { model, texts, sum } = JSON.parse(readFileSync(`${store}.json`, "utf8"));
    const bin = readFileSync(`${store}.bin`);
    // only vectors from this very model and library, in a file that matches its list of texts
    if (model === madeBy && sum === sha(bin) && bin.length === texts.length * dim * 4) {
      const all = new Float32Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
      texts.forEach((s, i) => kept.set(s, all.subarray(i * dim, (i + 1) * dim)));
    }
  }
  const run = async (texts, label) => {
    const out = new Float32Array(texts.length * dim);
    const fresh = new Set(texts.filter((s) => !kept.has(s)));
    console.log(`${label}: ${texts.length}, ${fresh.size} of them new`);
    let done = 0;
    for (const s of fresh) {
      const r = await embed([s], { pooling: "cls", normalize: true });
      if (r.dims.at(-1) !== dim) throw new Error(`The model gave ${r.dims.at(-1)} numbers, not ${dim}`);
      kept.set(s, Float32Array.from(r.data));
      if (++done % 4000 === 0) console.log(`${label}: ${done} / ${fresh.size}`);
    }
    texts.forEach((s, i) => out.set(kept.get(s), i * dim));
    return out;
  };
  const sv = await run(senses, "meanings");
  const qv = await run(list, "words");
  const used = [...new Set([...senses, ...list])];
  const all = new Float32Array(used.length * dim);
  used.forEach((s, i) => all.set(kept.get(s), i * dim));
  const bytes = Buffer.from(all.buffer);
  for (const [ext, data] of [["bin", bytes], ["json", JSON.stringify({ model: madeBy, sum: sha(bytes), texts: used })]]) {
    writeFileSync(`${store}.${ext}.new`, data);
    renameSync(`${store}.${ext}.new`, `${store}.${ext}`);
  }

  const lines = [`en ${words.length} ${fnv1a(words)}`];
  // Every word against every meaning: split over the processor's cores, leaving some free.
  const shared = (v) => {
    const s = new Float32Array(new SharedArrayBuffer(v.byteLength));
    s.set(v);
    return s;
  };
  const [q, m] = [shared(qv), shared(sv)];
  const levels = words.map((r) => r[4]);
  const jobs = Math.max(1, Math.min(8, availableParallelism() - 2));
  const parts = await Promise.all(
    Array.from({ length: jobs }, (_, j) => {
      const [from, to] = [j, j + 1].map((x) => Math.round((x * list.length) / jobs));
      return new Promise((resolve, reject) => {
        const w = new Worker(new URL(import.meta.url), { workerData: { rank: { q, m, dim, owner, levels, from, to } } });
        w.once("message", resolve);
        w.once("error", reject);
      });
    }),
  );
  parts.flat().forEach((top, k) => lines.push(`${list[k]} ${top.map((r) => r.toString(36)).join(" ")}`));

  const text = lines.join("\n") + "\n";
  mkdirSync(new URL("../public/dizzjunarju-search/", import.meta.url), { recursive: true });
  writeFileSync(new URL("../public/dizzjunarju-search/english.txt", import.meta.url), text);
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  console.log(
    `Wrote public/dizzjunarju-search/english.txt: ${list.length} words, ${kb(text.length)} (gzip ${kb(gzipSync(text).length)}, brotli ${kb(brotliCompressSync(text).length)}).`,
  );
}

/** For the words from..to: the rows of the TOP entries, closest first. */
function rankWords({ q: qv, m: sv, dim, owner, levels, from, to }) {
  const best = new Float32Array(levels.length);
  const out = [];
  for (let k = from; k < to; k++) {
    best.fill(-9);
    const q = k * dim;
    for (let i = 0; i < owner.length; i++) {
      const o = i * dim;
      let x = 0;
      for (let j = 0; j < dim; j++) x += qv[q + j] * sv[o + j];
      if (x > best[owner[i]]) best[owner[i]] = x;
    }
    const rank = (r) => best[r] - 0.015 * levels[r];
    const top = [];
    for (let r = 0; r < levels.length; r++) {
      if (best[r] === -9) continue;
      if (top.length < TOP || rank(r) > rank(top[TOP - 1])) {
        top.push(r);
        top.sort((a, b) => rank(b) - rank(a));
        if (top.length > TOP) top.pop();
      }
    }
    out.push(top);
  }
  return out;
}
