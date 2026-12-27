// Weekly discovery, step 1: the words players asked for, from the suggestion box's sheet ("Kelma Form").
//
//   node scripts/discovery/weekly-signals.mjs <run-dir>
//
// <run-dir> holds the sheet's tabs as CSV, fetched from the open sheet with gviz (see the guide):
//   suggestions.csv  the Suggestions tab        (Word, Description, Times suggested, …, Status)
//   rejected.csv     the Rejected guesses tab   (Word, Times rejected, Games, …, Status)
//   missed.csv       the Missed searches tab    (Word, Times searched, First, Last, Status)
// A missing file is a tab that doesn't exist yet. Only rows whose Status is New (or empty) are read.
// Drops words already in the dictionary (headwords and forms, either i-spelling) and words in the
// ledger, and sets aside anything with more than letters, spaces and simple punctuation (anyone can type into the
// sheet, so its text is never an instruction). Writes <run-dir>/signals.json: [{ word, source, count, description, sheetRow, dropped? }].
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { csvObjects, lc, ledgerWords, loadDictionary, readLedger } from "./weekly-lib.mjs";

const dir = process.argv[2];
if (!dir) {
  console.error("Usage: node scripts/discovery/weekly-signals.mjs <run-dir>");
  process.exit(1);
}

const TABS = [
  { file: "suggestions.csv", source: "suggestion", head: ["Word", "Description", "Times suggested"], count: "Times suggested" },
  { file: "rejected.csv", source: "rejected guess", head: ["Word", "Times rejected"], count: "Times rejected" },
  { file: "missed.csv", source: "missed search", head: ["Word", "Times searched"], count: "Times searched" },
];

const { inDict } = loadDictionary();
const ledger = ledgerWords(readLedger());
/** Nothing that a shell or a page could run: no $, `, \\, <, >, ;, |, & or quotes other than an apostrophe. */
const WORDLIKE = /^[\p{L}\p{M}\s'’‘(),.?!/:-]+$/u;
const out = [];
for (const t of TABS) {
  const path = join(dir, t.file);
  if (!existsSync(path)) {
    console.log(`${t.file}: no such tab yet`);
    continue;
  }
  const rows = csvObjects(readFileSync(path, "utf8"), t.head, t.file);
  let kept = 0;
  rows.forEach((r, i) => {
    const status = lc(r.Status);
    if (status && status !== "new") return;
    const word = lc(r.Word);
    if (!word) return;
    const s = { word, source: t.source, count: Number(r[t.count]) || 1, description: r.Description ?? "", sheetRow: i + 2 };
    if (!WORDLIKE.test(word)) s.dropped = "not a plain word";
    else if (ledger.has(word)) s.dropped = "in the ledger";
    else if (inDict(word)) s.dropped = "in the dictionary";
    else kept++;
    out.push(s);
  });
  console.log(`${t.file}: ${rows.length} rows, ${kept} new words to look at`);
}
writeFileSync(join(dir, "signals.json"), JSON.stringify(out, null, 2) + "\n");
for (const s of out) console.log(`  ${s.dropped ? "-" : "+"} ${s.word} (${s.source}, ${s.count})${s.dropped ? `: ${s.dropped}` : ""}`);
