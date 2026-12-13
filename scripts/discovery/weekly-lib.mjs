// Shared parts of the weekly discovery run (docs/claude/word-discovery.md, "The weekly discovery system").
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { otherISpelling } from "./maltese-text.mjs";

export const ROOT = new URL("../../", import.meta.url);
export const projectPath = (p) => new URL(p, ROOT);

/**
 * The work folder, outside the project (which syncs to Google Drive): the unpacked Ġabra dump in
 * gabra/tmp/gabra, Wikipedia's word counts in wiki/wiki-counts.tsv, a cache of meaning vectors, and one
 * folder per run (runs/<date>) with the sheets' CSVs and what each step wrote.
 */
export const WORK = process.env.KELMA_DISCOVERY || join(process.env.LOCALAPPDATA || join(homedir(), ".local", "share"), "kelma-discovery");
export const GABRA_DIR = join(WORK, "gabra", "tmp", "gabra");
export const WIKI_COUNTS = join(WORK, "wiki", "wiki-counts.tsv");
export const runDir = (date) => join(WORK, "runs", date);

/** Where his answers are kept: one spreadsheet, a row per candidate, every week below the last. */
export const BATCH_SHEET_ID_FILE = projectPath("data/discovery/batch-sheet.json");
export const LEDGER = projectPath("data/discovery/ledger.json");
export const BATCHES = projectPath("data/discovery/batches/");
export const ADDED = projectPath("data/source/dizzjunarju-added.json");
export const HAND_FORMS = projectPath("data/source/dizzjunarju-forms.json");

/** The columns of the batch sheet, in order. The apply step reads them by name. */
export const BATCH_COLUMNS = ["Week", "Word", "Answer", "Draft meaning", "Your meaning", "Part of speech", "Why it's here", "Ġabra", "Wikipedia articles", "Example", "Notes"];

/** Lower case, NFC, typographic apostrophes as ', trimmed. */
export const lc = (s) => String(s ?? "").normalize("NFC").replace(/[’‘]/g, "'").trim().toLowerCase();

export const today = () => new Date().toISOString().slice(0, 10);

/** Headwords and every form in the dictionary, and a test that also tries the other i-spelling and il-. */
export function loadDictionary() {
  const words = JSON.parse(readFileSync(projectPath("data/dizzjunarju/words.json"), "utf8"));
  const forms = JSON.parse(readFileSync(projectPath("data/dizzjunarju/forms.json"), "utf8"));
  const heads = new Set(words.map((r) => lc(r[0])));
  const all = new Set(heads);
  for (const fs of forms) for (const f of String(fs).split(" ")) if (f) all.add(lc(f));
  const has = (set, w) => set.has(w) || set.has(w + "-") || (otherISpelling(w) && set.has(otherISpelling(w)));
  return { words, heads, inDict: (w) => has(all, lc(w)), isHeadword: (w) => has(heads, lc(w)) };
}

/** Every decision ever made on a word: [{ word, decision, date, source, note, of? }]. */
export function readLedger() {
  return existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, "utf8")) : [];
}
export function writeLedger(rows) {
  writeFileSync(LEDGER, "[\n" + rows.map((r) => "  " + JSON.stringify(r)).join(",\n") + "\n]\n");
}
export const ledgerWords = (rows) => new Set(rows.map((r) => lc(r.word)));

/** RFC 4180 CSV, as Google's gviz export writes it. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++;
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") row.push(cell), (cell = "");
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell), rows.push(row), (row = []), (cell = "");
    } else cell += c;
  }
  if (cell || row.length) row.push(cell), rows.push(row);
  return rows.filter((r) => r.some((c) => c !== ""));
}

/** CSV rows as objects by header, after checking the header starts as expected. */
export function csvObjects(text, expect, what) {
  const [head, ...rows] = parseCsv(text);
  if (!head || expect.some((h, i) => head[i] !== h)) {
    throw new Error(`${what}: the header is ${JSON.stringify(head)}, expected it to start ${JSON.stringify(expect)}. (gviz returns the first tab when a tab name doesn't exist.)`);
  }
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

/** Tier from the number of Wikipedia articles using a word. */
// Cut-offs fitted to Ġabra's own tiers on the dictionary's 10,500 entries with both (2026-12-13): 150/20/4 matches
// Ġabra exactly for 55% of words (300/80/20, used before, 46%). Wikipedia is formal writing, so everyday
// spoken words get their level from the user (the note in dizzjunarju-added.json says "Level ... set by the user").
export const tierOf = (articles) => (articles >= 150 ? 1 : articles >= 20 ? 2 : articles >= 4 ? 3 : 4);

/** Wikipedia's word counts (count-wikipedia.mjs): word -> { freq, articles, example, title }. */
export function loadWiki(path = WIKI_COUNTS) {
  const wiki = new Map();
  if (!existsSync(path)) return wiki;
  for (const line of readFileSync(path, "utf8").split("\n").slice(1)) {
    if (!line) continue;
    const [w, freq, articles, , , , example, title] = line.split("\t");
    wiki.set(w, { freq: +freq, articles: +articles, example, title });
  }
  return wiki;
}
