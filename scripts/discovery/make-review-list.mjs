// Word discovery, step 3: the candidates as a CSV for the editor to review (import it into Google Sheets).
//
//   node scripts/discovery/make-review-list.mjs <out-dir from find-candidates> <csv to write> [how many per list, default 300]
//
// One row per candidate: the top N known to Ġabra (pending entries, unchecked meanings) and the top N
// unknown to Ġabra, each ranked by the number of Wikipedia articles. The answer columns are empty.
// Example sentences are from Maltese Wikipedia (CC BY-SA 4.0): credit it if one is kept.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [dir, csvPath, nArg] = process.argv.slice(2);
if (!dir || !csvPath) {
  console.error("Usage: node scripts/discovery/make-review-list.mjs <out-dir> <file.csv> [n]");
  process.exit(1);
}
const N = Number(nArg ?? 300);
const read = (f) => readFileSync(join(dir, f), "utf8").trim().split("\n").slice(1).map((l) => l.split("\t"));
const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
const rows = [["Ref", "Word", "Articles", "List", "Ġabra (pending entries: unchecked)", "Looks like a form of", "Example (Wikipedia, CC BY-SA)", "Article", "Answer (add / form of … / no)", "Meaning", "Notes"]];
let ref = 1;
for (const [file, list] of [["gabra-known.tsv", "known to Ġabra"], ["gabra-unknown.tsv", "not in Ġabra"]]) {
  for (const r of read(file).slice(0, N)) rows.push([ref++, r[1], r[3], list, r[6], r[9] ?? "", r[7], r[8], "", "", ""]);
}
writeFileSync(csvPath, "﻿" + rows.map((r) => r.map(q).join(",")).join("\r\n") + "\r\n");
console.log(`${rows.length - 1} candidates → ${csvPath}`);
