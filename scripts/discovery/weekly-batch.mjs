// Weekly discovery, step 3: check the week's chosen candidates and lay them out for the batch sheet.
//
//   node scripts/discovery/weekly-batch.mjs <run-dir> [<date>]
//
// <run-dir>/batch.json is the batch, chosen by Claude from research.md (about 15 words):
//   [{ word, pos, gender?, from: "gabra" | "editor", meaning, override?, why, gabra, note }]
//   from "gabra": a verified Ġabra entry with this part of speech; meaning is Ġabra's, word for word
//     (override: true when only one of Ġabra's meanings is meant, as for taħbiż "baking").
//   from "editor": anything else; meaning is a draft in our own words (British English), never
//     copied from another dictionary or from Ġabra's unchecked suggestions.
// Checks each word isn't in the dictionary or the ledger, and that a "gabra" word has a verified entry.
// Adds Wikipedia use, an example and a tier, saves the batch as data/discovery/batches/<date>.json (the
// apply step reads it), and writes <run-dir>/batch.tsv: rows for the batch sheet, to paste below the
// rows already there (columns as BATCH_COLUMNS in weekly-lib.mjs).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bsonDocs } from "../lib/bson.mjs";
import { otherISpelling } from "./maltese-text.mjs";
import { BATCH_COLUMNS, BATCHES, GABRA_DIR, lc, ledgerWords, loadDictionary, loadWiki, readLedger, tierOf, today } from "./weekly-lib.mjs";

const [dir, date = today()] = process.argv.slice(2);
if (!dir || !existsSync(join(dir, "batch.json"))) {
  console.error("Usage: node scripts/discovery/weekly-batch.mjs <run-dir> [<date>]   (with <run-dir>/batch.json)");
  process.exit(1);
}
const batch = JSON.parse(readFileSync(join(dir, "batch.json"), "utf8"));
const { inDict } = loadDictionary();
const decided = ledgerWords(readLedger());
const wiki = loadWiki();
const verified = new Set();
for (const d of bsonDocs(join(GABRA_DIR, "lexemes.bson")))
  if (d.lemma && !d.pending && !d.hypothetical && d.glosses?.length) verified.add(`${lc(d.lemma)}|${d.pos ?? ""}`);

const LABEL = { NOUN: "n.", VERB: "v.", ADJ: "aġġ.", ADV: "avv.", NUM: "num.", PRON: "pron.", ADP: "prep.", CONJ: "konġ.", INTJ: "interj." };
const errors = [];
const seen = new Set();
for (const b of batch) {
  b.word = lc(b.word);
  const bad = (why) => errors.push(`${b.word}: ${why}`);
  if (seen.has(b.word)) bad("twice in the batch");
  seen.add(b.word);
  if (inDict(b.word)) bad("already in the dictionary (a headword or a form)");
  if (decided.has(b.word)) bad("already decided (in the ledger)");
  if (!b.meaning?.trim()) bad("needs a meaning");
  if (!["gabra", "editor"].includes(b.from)) bad('from must be "gabra" or "editor"');
  if (b.from === "gabra" && !verified.has(`${b.word}|${b.pos}`)) bad(`no verified Ġabra entry with part of speech ${b.pos}`);
  if (/\b(color|flavor|favor|honor|center|organiz|realiz|catalog)\w*/i.test(b.meaning ?? "")) bad("meanings are in British English");
  const u = wiki.get(b.word) ?? (otherISpelling(b.word) && wiki.get(otherISpelling(b.word)));
  b.articles = u?.articles ?? 0;
  b.example = u?.example ? `${u.example} (Wikipedija: ${u.title})` : "";
  b.tier ??= tierOf(b.articles); // a level set by hand in batch.json wins
  b.label = b.pos === "NOUN" ? ({ m: "n.m.", f: "n.f.", pl: "n.pl." }[b.gender] ?? "n.") : (LABEL[b.pos] ?? "");
}
if (errors.length) {
  console.error("The batch has problems:\n  " + errors.join("\n  "));
  process.exit(1);
}

mkdirSync(BATCHES, { recursive: true });
const out = new URL(`${date}.json`, BATCHES);
writeFileSync(out, "[\n" + batch.map((b) => "  " + JSON.stringify(b)).join(",\n") + "\n]\n");

// A cell must not start like a formula, and can't hold a tab or a line break.
const cell = (s) => String(s ?? "").replace(/[\t\r\n]+/g, " ").replace(/^([=+\-@])/, "'$1");
const rows = batch.map((b) => {
  const v = { Week: date, Word: b.word, Answer: "", "Draft meaning": b.meaning, "Your meaning": "", "Part of speech": b.label, "Why it's here": b.why, Ġabra: b.gabra, "Wikipedia articles": b.articles, Example: b.example, Notes: b.note };
  return BATCH_COLUMNS.map((c) => cell(v[c])).join("\t");
});
writeFileSync(join(dir, "batch.tsv"), rows.join("\n") + "\n");
console.log(`${batch.length} words → ${out.pathname}\nRows to paste: ${join(dir, "batch.tsv")}`);
