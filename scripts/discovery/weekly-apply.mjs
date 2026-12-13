// Weekly discovery, step 4: apply the user's answers from the batch sheet.
//
//   node scripts/discovery/weekly-apply.mjs <run-dir> [--dry]
//
// <run-dir>/answers.csv is the batch sheet as CSV (gviz, fetched from the open sheet). For every row of a
// saved batch (data/discovery/batches/<Week>.json) whose word isn't in the ledger yet, the Answer says:
//   Add             the word goes into data/source/dizzjunarju-added.json
//   Skip            it doesn't, and never comes back
//   Form of <word>  it becomes a search form of that headword (data/source/dizzjunarju-forms.json)
//   (empty)         not answered yet: it waits for next week
// A meaning he wrote in "Your meaning" is held: rewrite it in our own words in the batch file (meaning,
// and "rewritten": true), then run this again. Every decision goes into data/discovery/ledger.json.
// Afterwards: rebuild (see the guide) and run the tests. --dry shows what would happen and writes nothing.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ADDED, BATCH_COLUMNS, BATCHES, csvObjects, HAND_FORMS, lc, loadDictionary, readLedger, today, writeLedger } from "./weekly-lib.mjs";

const [dir, flag] = process.argv.slice(2);
const dry = flag === "--dry";
if (!dir || !existsSync(join(dir, "answers.csv"))) {
  console.error("Usage: node scripts/discovery/weekly-apply.mjs <run-dir> [--dry]   (with <run-dir>/answers.csv)");
  process.exit(1);
}
const answers = csvObjects(readFileSync(join(dir, "answers.csv"), "utf8"), BATCH_COLUMNS.slice(0, 3), "answers.csv");
const batches = new Map();
for (const f of existsSync(BATCHES) ? readdirSync(BATCHES).filter((f) => f.endsWith(".json")) : [])
  batches.set(f.replace(/\.json$/, ""), JSON.parse(readFileSync(new URL(f, BATCHES), "utf8")));

const { isHeadword, inDict } = loadDictionary();
const ledger = readLedger();
const decided = new Set(ledger.map((r) => lc(r.word)));
const addedLines = [];
const formLines = [];
const report = { added: [], forms: [], skipped: [], held: [], waiting: [], unclear: [] };
const date = today();

for (const a of answers) {
  // Sheets turns 2026-12-13 into a date, which gviz may write as 12/13/2026
  const mdy = String(a.Week).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  const week = mdy ? `${mdy[3]}-${mdy[1].padStart(2, "0")}-${mdy[2].padStart(2, "0")}` : String(a.Week).trim().replace(/^(\d{4}-\d\d-\d\d)T.*$/, "$1");
  const word = lc(a.Word);
  const b = batches.get(week)?.find((x) => x.word === word);
  if (!b || decided.has(word)) continue;
  const answer = lc(a.Answer);
  const theirs = String(a["Your meaning"] ?? "").trim();
  const source = `batch ${week}`;
  // what the research step learns from: the word as it was put to him, and what he said
  const facts = {
    answer: String(a.Answer).trim(),
    ...(theirs ? { theirs } : {}),
    pos: b.pos,
    gabra: /^verified/.test(b.gabra) ? "verified" : /^pending/.test(b.gabra) ? "pending" : "none",
    articles: b.articles ?? 0,
    why: b.why,
    draft: b.meaning,
  };
  if (!answer) {
    report.waiting.push(word);
    continue;
  }
  if (/^(add|żid|iva|yes)\b/.test(answer)) {
    if (inDict(word)) {
      ledger.push({ word, decision: "exists", date, source, note: "Approved, but already in the dictionary by then." });
      continue;
    }
    if (theirs && !b.rewritten) {
      report.held.push(`${word}: his meaning "${theirs}" needs rewriting in our own words (batch file: meaning, "rewritten": true)`);
      continue;
    }
    const entry = { word, pos: b.pos, ...(b.gender ? { gender: b.gender } : {}), tier: b.tier, from: b.rewritten ? "editor" : b.from };
    if (entry.from === "editor" || b.override) entry.meaning = b.meaning;
    entry.note = `Weekly discovery, batch ${week} (${b.why}); approved by the user ${date}.` + (b.from === "editor" || b.rewritten ? " Meaning written by the editor." : " Meaning from the verified Ġabra entry.") + (b.articles ? ` In ${b.articles} Maltese Wikipedia articles.` : "");
    addedLines.push(entry);
    ledger.push({ word, decision: "added", date, source, note: entry.from === "editor" ? "editor's meaning" : "Ġabra's meaning", ...facts, meaning: b.meaning });
    report.added.push(word);
  } else if (/^(skip|aqbeż|le|no)\b/.test(answer)) {
    ledger.push({ word, decision: "skipped", date, source, note: "skipped by the user", ...facts });
    report.skipped.push(word);
  } else {
    const m = answer.match(/^(?:is )?(?:a )?form of\s+(\S+)/) || answer.match(/^forma ta'?\s*(\S+)/);
    if (!m) {
      report.unclear.push(`${word}: "${a.Answer}"`);
      continue;
    }
    const of = m[1].replace(/[.,;]+$/, "");
    if (!isHeadword(of)) {
      report.unclear.push(`${word}: a form of "${of}", which isn't a headword in the dictionary`);
      continue;
    }
    formLines.push({ word: of.toUpperCase(), kind: "search", form: word, note: `weekly discovery, batch ${week}: the user answered "${a.Answer}" (${date})` });
    ledger.push({ word, decision: "form", of, date, source, ...facts });
    report.forms.push(`${word} → ${of}`);
  }
}

/** Appends objects to a JSON array file written one object per line, keeping its layout. */
const append = (url, items) => {
  if (!items.length) return;
  const text = readFileSync(url, "utf8").replace(/\s*\]\s*$/, "");
  const fmt = (o) => "  { " + Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(", ") + " }";
  writeFileSync(url, text + ",\n" + items.map(fmt).join(",\n") + "\n]\n");
};
if (!dry) {
  append(ADDED, addedLines);
  append(HAND_FORMS, formLines);
  writeLedger(ledger.map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== ""))));
}
for (const [k, v] of Object.entries(report)) if (v.length) console.log(`${k} (${v.length}):\n  ${v.join("\n  ")}`);
if (!Object.values(report).some((v) => v.length)) console.log("Nothing to apply.");
else if (!dry && (addedLines.length || formLines.length)) console.log("\nNow rebuild: build-dizzjunarju.mjs, build-dizzjunarju-embeddings.mjs, build-fil.mjs, then npm test.");
