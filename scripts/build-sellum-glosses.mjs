// Builds data/sellum/glosses.json: every valid 5-tile word -> its Dizzjunarju meaning.
//
//   node scripts/build-sellum-glosses.mjs
//
// Since 2026-12-08 every guess is a dictionary word (the user's rule), so the meanings come from the
// dictionary too (data/dizzjunarju/words.json and forms.json), no longer from the word-tiers sheet.
// A headword maps to its main entry's meaning (lowest tier; on a tie, the one listed first), a string.
// A form of another headword (KOTBA) maps to { lemma, gloss } from that headword, shown as "forma ta' X".
import { readFileSync, writeFileSync } from "node:fs";
import { sensitive } from "../lib/sensitive-words.ts";
import { makeFormFirst } from "./lib/form-first.mjs";

const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const valid = new Set(read("data/kelma/valid-guesses.json"));
const rows = read("data/dizzjunarju/words.json");
const forms = read("data/dizzjunarju/forms.json");
const upper = (w) => w.trim().toLocaleUpperCase("mt");

// main entry per spelling: lowest tier, then dictionary order
const main = new Map();
for (const r of rows) {
  const w = upper(r[0]);
  const prev = main.get(w);
  if (!prev || r[4] < prev[4]) main.set(w, r);
}

const out = new Map();
for (const [w, r] of main) if (valid.has(w) && r[2]) out.set(w, r[2]);

let formCount = 0;
forms.forEach((list, i) => {
  const lemma = upper(rows[i][0]);
  for (const f of (list ?? "").split(" ")) {
    const w = upper(f);
    if (!f || !valid.has(w) || out.has(w) || !rows[i][2]) continue;
    out.set(w, { lemma, gloss: rows[i][2] });
    formCount++;
  }
});

// Everyday reading first: ĦADRA is "green (feminine of aħdar); a wedding party" (scripts/lib/form-first.mjs).
const formFirst = makeFormFirst(read("data/dizzjunarju/form-first.json"), rows);
for (const [w, g] of out) if (typeof g === "string") out.set(w, formFirst(w, g));

// Without the sensitive sense of a word that has one (lib/sensitive-words.ts).
const rule = sensitive(read("data/source/sensitive-words.json"));
for (const [w, g] of out) out.set(w, typeof g === "string" ? rule.clean(w, g) : { ...g, gloss: rule.clean(g.lemma, g.gloss) });

const missing = [...valid].filter((w) => !out.has(w));
const sorted = Object.fromEntries([...out].sort(([a], [b]) => a.localeCompare(b, "mt")));
writeFileSync(new URL("../data/sellum/glosses.json", import.meta.url), JSON.stringify(sorted) + "\n");
console.log(`Wrote ${out.size} of ${valid.size} words to data/sellum/glosses.json (${formCount} as "form of" entries).`);
if (missing.length) console.log(`No meaning: ${missing.join(" ")}`);
