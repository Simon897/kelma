import type { Entry } from "./dizzjunarju-book";
import { asset } from "./site";

/**
 * "Related words": finds entries whose meaning is close to what the reader typed, even with no
 * word in common ("physician" finds tabib, whose meaning says "doctor").
 *
 * It runs in the browser. The first search downloads a small language model (about 24 MB, cached
 * by the browser afterwards), the library that runs it, and the site's vectors
 * (public/dizzjunarju-search/embeddings.bin, built by scripts/build-dizzjunarju-embeddings.mjs with
 * the same model). All of it is on our own site, so that Hugging Face doesn't receive readers' IP
 * addresses. If any of that fails, the search simply has no related words.
 *
 * A Maltese word typed in full needs no model: its related words are the entries whose meanings are
 * closest to its own meanings, read straight from the same vectors file (`loadNear`).
 *
 * Nor does one English word among the 20,000 commonest: its related words were worked out in advance
 * (public/dizzjunarju-search/english.txt, built by scripts/build-dizzjunarju-english.mjs with a larger
 * model), so the first search fetches about 0.5 MB instead of the model (`fromTable`). Phrases and
 * rarer words still use the model.
 */
/**
 * What runs the model: transformers.js 4.3.2 and the engine it uses (onnxruntime-web 1.31.0-dev.20260914-8d85527a0),
 * copied unchanged from npm into public/dizzjunarju-search/model/, so that no other company's server can change code
 * that runs on our pages. LICENCES.txt there says where each file is from. The engine's binary is gzipped (14 MB, 3.7 as kept).
 */
const LIBRARY = "/dizzjunarju-search/model/transformers-4.3.2.js";
const ENGINE_CODE = "/dizzjunarju-search/model/ort-1.31.0.js";
const ENGINE = "/dizzjunarju-search/model/ort-1.31.0.bin";
/** The folder of the models, and the model: Xenova/all-MiniLM-L6-v2 from Hugging Face, unchanged (LICENCES.txt has the commit). */
const MODELS = "/dizzjunarju-search/model/";
const MODEL = "all-MiniLM-L6-v2";
const DIM = 384;
/** Below this similarity a meaning isn't related enough to show. Maltese words typed in score under it. */
const MIN_SIMILARITY = 0.55;

export interface Related {
  /** Entry indexes, closest meaning first. */
  search(query: string): Promise<number[]>;
  /**
   * A theme typed by the reader: a few English words, separated by commas ("beach, sand, swimming").
   * Every entry with a meaning close to any of them, closest first (up to 150). Single words work far
   * better than a sentence, since the meanings are short.
   */
  theme(words: string): Promise<number[]>;
}

/** The vectors file, read: one vector per meaning, and the row of words.json each meaning belongs to. */
export interface Vectors {
  entries: number;
  senses: number;
  owner: Uint16Array;
  vectors: Int8Array;
}

/** Reads embeddings.bin (layout in scripts/build-dizzjunarju-embeddings.mjs); null if it doesn't match the word list. */
export function parseVectors(buf: ArrayBuffer, entries: number): Vectors | null {
  const view = new DataView(buf);
  const senses = view.getUint32(4, true);
  if (view.getUint32(0, true) !== entries || buf.byteLength !== 8 + senses * 2 + senses * DIM) return null;
  return { entries, senses, owner: new Uint16Array(buf.slice(8, 8 + senses * 2)), vectors: new Int8Array(buf, 8 + senses * 2) };
}

/** Below this a meaning isn't close enough to a Maltese word's own (qattus "cat" reaches katastrofiku at 0.61). */
export const NEAR_MIN = 0.62;
/** A word's later meanings count for less than its first (dar is "house" before "to dwell"). */
const NEAR_SENSE_STEP = 0.05;

/** Rows whose meanings are closest to one row's meanings, closest first. */
function nearOne(v: Vectors, source: number, exclude: Set<number>, tier: (row: number) => number): number[] {
  const own: number[] = [];
  for (let i = 0; i < v.senses; i++) if (v.owner[i] === source) own.push(i);
  const best = new Map<number, number>();
  for (let i = 0; i < v.senses; i++) {
    const row = v.owner[i];
    if (exclude.has(row)) continue;
    const o = i * DIM;
    own.forEach((s, k) => {
      const a = s * DIM;
      let x = 0;
      for (let j = 0; j < DIM; j++) x += v.vectors[a + j] * v.vectors[o + j];
      x = x / (127 * 127) - NEAR_SENSE_STEP * k;
      if (x >= NEAR_MIN && (best.get(row) ?? 0) < x) best.set(row, x);
    });
  }
  const rank = (row: number) => best.get(row)! - 0.015 * tier(row);
  return [...best.keys()].sort((a, b) => rank(b) - rank(a));
}

/**
 * Related words for a Maltese word: rows of words.json whose meanings are closest to the meanings of
 * `sources` (rows too, in the order the dropdown shows them), leaving out `exclude`. A word spelt like
 * two headwords (ħmar "donkey" and "to blush") takes each one's closest in turn, so neither crowds the
 * other out. Up to `top`; between near-equal ones, the more common word (`tier` of a row).
 */
export function nearRows(v: Vectors, sources: number[], exclude: Set<number>, tier: (row: number) => number, top = 12): number[] {
  const lists = sources.map((s) => nearOne(v, s, exclude, tier));
  const out: number[] = [];
  for (let k = 0; out.length < top && lists.some((l) => k < l.length); k++) for (const l of lists) if (k < l.length && !out.includes(l[k]) && out.length < top) out.push(l[k]);
  return out;
}

let vectorsPromise: Promise<Vectors> | null = null;

/** The vectors file, fetched once (7–8 MB). */
function loadVectors(entries: number): Promise<Vectors> {
  vectorsPromise ??= fetch(asset("/dizzjunarju-search/embeddings.bin"))
    .then((r) => {
      if (!r.ok) throw new Error("no vectors file");
      return r.arrayBuffer();
    })
    .then((buf) => {
      const v = parseVectors(buf, entries);
      if (!v) throw new Error("the vectors don't match the word list");
      return v;
    })
    .catch((e) => {
      vectorsPromise = null;
      throw e;
    });
  return vectorsPromise;
}

export interface Near {
  /**
   * Related words for a Maltese word: `sources` are the entries it is (indexes into the entries given
   * to loadNear, the one shown first first). Leaves out those entries and any entry that is one of their
   * forms. Entry indexes, closest first.
   */
  near(sources: number[]): number[];
}

/** Related words for Maltese words over the vectors `v` (see Near). Separate from loading, for the tests. */
export function makeNear(v: Vectors, ents: Entry[]): Near {
  const byRow = new Int32Array(ents.length);
  ents.forEach((e, i) => (byRow[e.ri] = i));
  return {
    near(sources) {
      const own = sources.map((i) => ents[i]);
      const forms = new Set(own.flatMap((e) => [e.n, ...e.fn]));
      const exclude = new Set<number>();
      ents.forEach((e) => {
        if (forms.has(e.n) || own.some((o) => e.fn.includes(o.n))) exclude.add(e.ri);
      });
      return nearRows(v, own.map((e) => e.ri), exclude, (row) => ents[byRow[row]].tier).map((row) => byRow[row]);
    },
  };
}

/** Related words for Maltese words: only the vectors file, no language model. */
export async function loadNear(ents: Entry[]): Promise<Near> {
  return makeNear(await loadVectors(ents.length), ents);
}

/** One-word English searches answered in advance: the word, and its related entries as rows of words.json, closest first. */
export type EnglishTable = Map<string, number[]>;

/** The check number of words.json in english.txt's first line (the build script has the same function). */
export function wordsCheck(rows: readonly (readonly unknown[])[]): string {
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

/** Reads english.txt (layout in scripts/build-dizzjunarju-english.mjs); null if it doesn't match the word list. */
export function parseEnglish(text: string, entries: number): EnglishTable | null {
  const lines = text.split("\n");
  const head = lines[0].split(" ");
  if (head[0] !== "en" || Number(head[1]) !== entries) return null;
  const table: EnglishTable = new Map();
  for (let k = 1; k < lines.length; k++) {
    const parts = lines[k].split(" ");
    if (parts.length < 2) continue;
    table.set(
      parts[0],
      parts.slice(1).map((x) => parseInt(x, 36)),
    );
  }
  return table;
}

/**
 * The rows the table gives for what the reader typed, or null if it isn't one word in the table. A plural
 * not in the table takes its singular's (doctors as doctor, boxes as box, cities as city).
 */
export function tableRows(table: EnglishTable, query: string): number[] | null {
  const w = query.trim().toLowerCase();
  if (!/^[a-z]+$/.test(w)) return null;
  const hit = table.get(w);
  if (hit) return hit;
  if (w.length < 4 || !w.endsWith("s") || w.endsWith("ss")) return null;
  for (const stem of w.endsWith("ies") ? [w.slice(0, -3) + "y", w.slice(0, -1)] : w.endsWith("es") ? [w.slice(0, -1), w.slice(0, -2)] : [w.slice(0, -1)]) {
    const rows = table.get(stem);
    if (rows) return rows;
  }
  return null;
}

let englishPromise: Promise<EnglishTable> | null = null;

/** The table, fetched once (about 0.5 MB compressed). */
function loadEnglish(entries: number): Promise<EnglishTable> {
  englishPromise ??= fetch(asset("/dizzjunarju-search/english.txt"))
    .then((r) => {
      if (!r.ok) throw new Error("no English table");
      return r.text();
    })
    .then((text) => {
      const t = parseEnglish(text, entries);
      if (!t) throw new Error("the English table doesn't match the word list");
      return t;
    })
    .catch((e) => {
      englishPromise = null;
      throw e;
    });
  return englishPromise;
}

/** Could the table answer this query? (One word of English letters: the rest go to the model at once.) */
export function mayBeInTable(query: string): boolean {
  return /^[a-z]+$/i.test(query.trim());
}

/**
 * Related words for one English word, from the table: entry indexes into `ents`, closest first. Null if
 * the query isn't a word in the table, or the table can't be loaded: then the model answers.
 */
export async function fromTable(query: string, ents: Entry[]): Promise<number[] | null> {
  if (!mayBeInTable(query)) return null;
  let table: EnglishTable;
  try {
    table = await loadEnglish(ents.length);
  } catch (e) {
    console.warn("[dizzjunarju] the English table is off:", e);
    return null;
  }
  const rows = tableRows(table, query);
  if (!rows) return null;
  const byRow = new Int32Array(ents.length);
  ents.forEach((e, i) => (byRow[e.ri] = i));
  return rows.map((r) => byRow[r]);
}

interface Library {
  env: {
    allowLocalModels: boolean;
    allowRemoteModels: boolean;
    localModelPath: string;
    backends: { onnx: { wasm: { wasmPaths: object; wasmBinary?: ArrayBuffer } } };
  };
  pipeline(task: string, model: string, options: { dtype: string }): Promise<Embedder>;
}

/** The engine's binary, unzipped. */
async function loadEngine(): Promise<ArrayBuffer> {
  const r = await fetch(asset(ENGINE));
  if (!r.ok || !r.body) throw new Error("no engine for the language model");
  return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

type Embedder =(text: string, options: { pooling: "mean"; normalize: boolean }) => Promise<{ data: Float32Array }>;

let promise: Promise<Related> | null = null;

export function loadRelated(ents: Entry[]): Promise<Related> {
  promise ??= load(ents).catch((e) => {
    promise = null;
    throw e;
  });
  return promise;
}

async function load(ents: Entry[]): Promise<Related> {
  const library = asset(LIBRARY);
  const [mod, engine, { entries, senses, owner, vectors }] = await Promise.all([
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ library) as Promise<Library>,
    loadEngine(),
    loadVectors(ents.length),
  ]);
  // The vectors are indexed by row of words.json; the book works in sorted order.
  const sorted = new Int32Array(entries);
  ents.forEach((e, i) => (sorted[e.ri] = i));
  mod.env.backends.onnx.wasm.wasmPaths = { mjs: new URL(asset(ENGINE_CODE), window.location.href).href };
  mod.env.backends.onnx.wasm.wasmBinary = engine;
  // "Local" is our own site here: the library never asks Hugging Face.
  mod.env.allowLocalModels = true;
  mod.env.allowRemoteModels = false;
  mod.env.localModelPath = asset(MODELS);
  const embed = await mod.pipeline("feature-extraction", MODEL, { dtype: "q8" });

  const THEME_MIN = 0.5;
  return {
    async theme(words) {
      const parts = words.split(/[,;]/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
      if (!parts.length) return [];
      const vecs = await Promise.all(parts.map((p) => embed(p, { pooling: "mean", normalize: true }).then((r) => r.data)));
      const best = new Map<number, number>();
      for (let i = 0; i < senses; i++) {
        const o = i * DIM;
        for (const v of vecs) {
          let s = 0;
          for (let j = 0; j < DIM; j++) s += v[j] * vectors[o + j];
          s /= 127;
          if (s < THEME_MIN) continue;
          const id = sorted[owner[i]];
          if ((best.get(id) ?? 0) < s) best.set(id, s);
        }
      }
      return [...best.keys()].sort((a, b) => best.get(b)! - best.get(a)!).slice(0, 150);
    },
    async search(query) {
      const q = (await embed(query, { pooling: "mean", normalize: true })).data;
      const best = new Map<number, number>();
      for (let i = 0; i < senses; i++) {
        let s = 0;
        const o = i * DIM;
        for (let j = 0; j < DIM; j++) s += q[j] * vectors[o + j];
        s /= 127;
        if (s < MIN_SIMILARITY) continue;
        const id = sorted[owner[i]];
        if ((best.get(id) ?? 0) < s) best.set(id, s);
      }
      // Closest meaning first; between near-equal ones, the more common word.
      const rank = (id: number) => best.get(id)! - 0.015 * ents[id].tier;
      return [...best.keys()].sort((a, b) => rank(b) - rank(a)).slice(0, 12);
    },
  };
}
