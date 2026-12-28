// Says which form each form in data/dizzjunarju/forms.json is, for the text reader (lib/reader.ts): "jiktbu" is "they, present".
// node scripts/build-form-tags.mjs <folder with Ġabra's lexemes.bson and wordforms.bson>
// Run it again whenever forms.json changes: both are indexed by row and by form, and tests/reader.test.ts checks that they agree.
//
// Writes data/dizzjunarju/form-tags.json, one string per row of words.json, in step with the forms of that row: tags joined
// with a dot, "-" for none. P past, I present, M an order, then the person ("P3sm" he, past); pl, f, one (of a collective)...
import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bsonDocs } from "./lib/bson.mjs";

const gabra = process.argv[2];
if (!gabra) throw new Error("Give the folder with Ġabra's lexemes.bson and wordforms.bson");
createReadStream(join(gabra, "wordforms.bson")).on("error", (e) => { throw e; }).destroy();
const data = new URL("../data/dizzjunarju/", import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, data), "utf8"));
const words = read("words.json");
const forms = read("forms.json");
const pages = read("word-pages.json").words;
const lower = (s) => s.trim().toLocaleLowerCase("mt");
const own = forms.map((x) => new Set(x ? x.split(" ") : []));

/* each of Ġabra's words, matched to a row by spelling, part of speech, root and meaning */
const rowsOf = new Map();
words.forEach((w, i) => rowsOf.set(lower(w[0]), [...(rowsOf.get(lower(w[0])) ?? []), i]));
// a word respelt, or now one entry with another (weża, now uża): Ġabra's forms of it belong to the new spelling
for (const { do: what, of, to } of JSON.parse(readFileSync(new URL("../data/source/dizzjunarju-review.json", import.meta.url), "utf8")))
  if (to && (what === "respell" || what === "remove")) rowsOf.set(lower(of), [...new Set([...(rowsOf.get(lower(of)) ?? []), ...(rowsOf.get(lower(to)) ?? [])])]);
const LABEL = { VERB: "v.", ADJ: "aġġ.", ADV: "avv.", NUM: "num.", PRON: "pron.", ADP: "prep.", CONJ: "konġ.", INTJ: "interj.", NOUN: "n." };
const tokens = (g) => new Set(g.toLowerCase().match(/[a-z]{3,}/g) ?? []);
const rowOf = new Map();
for (const d of bsonDocs(join(gabra, "lexemes.bson"))) {
  if (!d.lemma) continue;
  const lemma = lower(d.lemma);
  // Ġabra's "ssikka" is the dictionary's "issikka"
  const rows = [...(rowsOf.get(lemma) ?? []), ...(rowsOf.get("i" + lemma) ?? []).filter((i) => /^i(.)\1/.test(lower(words[i][0])))];
  const label = LABEL[d.pos];
  const gloss = tokens((d.glosses ?? []).map((x) => x.gloss ?? "").join(" "));
  let best = -1;
  let most = 2;
  for (const i of rows) {
    const [, pos, meaning, root] = words[i];
    let score = label && pos ? (pos.startsWith(label) ? 2 : -2) : 0;
    if (d.root?.radicals && d.root.radicals === root) score++;
    const mine = tokens(meaning);
    if (gloss.size) score += (3 * [...gloss].filter((t) => mine.has(t)).length) / gloss.size;
    if (score > most || (score === most && best < 0)) [best, most] = [i, score];
  }
  if (best >= 0) rowOf.set(String(d._id), best);
}

const tags = new Map();
const add = (i, form, tag) => {
  const key = `${i} ${form}`;
  tags.set(key, (tags.get(key) ?? new Set()).add(tag));
};
const ASPECT = { perf: "P", impf: "I", imp: "M" };
const person = (x) => (x ? `${(x.person ?? "").replace("p", "")}${(x.number ?? "")[0] ?? ""}${x.gender ?? ""}` : "");
for (const f of bsonDocs(join(gabra, "wordforms.bson"))) {
  const i = rowOf.get(String(f.lexeme_id));
  if (i === undefined || !f.surface_form || f.dir_obj || f.ind_obj || f.polarity === "neg" || f.possessor) continue;
  const form = lower(f.surface_form);
  if (!own[i].has(form)) continue;
  if (f.aspect) add(i, form, (ASPECT[f.aspect] ?? f.aspect) + person(f.subject));
  else if (f.number === "pl") add(i, form, "pl");
  else if (f.gender === "f") add(i, form, "f");
  else if (f.number === "sgv") add(i, form, "one");
}
// the word pages' own tables, and the forms printed in entries, add what Ġabra leaves out
words.forEach((w, i) => {
  const verb = pages[w[5] ? `${w[0]}-${w[5]}` : w[0]]?.vb;
  for (const a in verb ? ASPECT : {})
    for (const [who, list] of verb[a] ?? [])
      for (const form of list.split(/ ?[/,] ?/)) if (own[i].has(form)) add(i, form, ASPECT[a] + who.replace(/[p ]/g, "").replace("sg", "s").replace("l", "p"));
  for (const [tag, list] of w[6] ?? []) for (const form of list.split(/[ ,]+/)) if (own[i].has(form)) add(i, form, tag);
});
// loan verbs whose forms were worked out, for the search only: the 16 forms in the order of verb-tables-built.json, each written once
const SIXTEEN = ["P1s", "P2s", "P3sm", "P3sf", "P1p", "P2p", "P3p", "I1s", "I2s", "I3sm", "I3sf", "I1p", "I2p", "I3p", "M2s", "M2p"];
const { search } = JSON.parse(readFileSync(new URL("../data/source/verb-tables-built.json", import.meta.url), "utf8"));
for (const [w, list] of Object.entries(search)) {
  const i = words.findIndex((x) => (x[5] ? `${x[0]}-${x[5]}` : x[0]) === w && x[1] === "v.");
  const f = list.split(" ");
  // past: jien and int are the same; present: int and hi are the same; an order is the present without its t
  const all = [f[0], ...f.slice(0, 9), f[7], ...f.slice(9, 12), f[7]?.slice(1), f[10]?.slice(1)];
  if (i < 0 || !f[6].startsWith("n") || !f[7].startsWith("t") || !f[8].startsWith("j")) throw new Error(`${w}: not the forms expected`);
  SIXTEEN.forEach((tag, n) => own[i].has(all[n]) && add(i, all[n], tag));
  // the other spelling with u, where the o loses its stress (jippruvaw beside jipprovaw), is the same person and tense
  for (const u of f.slice(12).filter((x) => own[i].has(x)))
    SIXTEEN.forEach((tag, n) => all[n].length === u.length && [...u].every((c, k) => c === all[n][k] || (c === "u" && all[n][k] === "o")) && add(i, u, tag));
}

const rows = own.map((list, i) => {
  const row = [...list].map((f) => [...(tags.get(`${i} ${f}`) ?? "-")].slice(0, 6).join("."));
  return row.some((t) => t !== "-") ? row.join(" ") : "";
});
writeFileSync(new URL("form-tags.json", data), `[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
console.log(`${tags.size} of ${own.reduce((n, s) => n + s.size, 0)} forms tagged`);
