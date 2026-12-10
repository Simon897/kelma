// Missing words, step 1 and 2: the commonest English words, and which ones the Dizzjunarju has no word for.
//
//   node scripts/discovery/missing-english.mjs <en_50k.txt> <oewn wndb folder> <WordNet-3.0 index.sense> <out folder> [N=5000]
//
// <en_50k.txt>: English word frequencies from film and TV subtitles (OpenSubtitles 2018,
//   github.com/hermitdave/FrequencyWords, CC BY-SA 4.0): "word count" per line.
// <oewn wndb folder>: Open English WordNet 2025 in WordNet's old file format (data.noun, noun.exc …,
//   from english-wordnet-2025-index.sense-fixed.zip, CC BY 4.0).
// <index.sense>: Princeton WordNet 3.0's sense counts (how often each sense was seen in tagged text), to
//   tell "discuss" (common) from "discus", and names from words.
//
// An English word counts when WordNet has it in lower case as a noun, verb or adjective that isn't a
// named thing (a place, a person). Inflected forms count towards their word (cats -> cat, went -> go).
// The N commonest are checked against data/dizzjunarju/words.json:
//   covered: some entry's meaning is the word ("cat", "to run", "a cat", "cat (animal)")
//   inside:  the word only appears inside a longer meaning ("tom cat", "to run away")
//   missing: no entry mentions it
// Writes english-<N>.tsv (word, rank, uses, parts of speech, coverage, the entries) into the out folder.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const [freqFile, wn, senseFile, outDir, nArg] = process.argv.slice(2);
if (!outDir) {
  console.error("Usage: node scripts/discovery/missing-english.mjs <en_50k.txt> <oewn wndb folder> <out folder> [N]");
  process.exit(1);
}
const N = +(nArg ?? 5000);
const root = new URL("../../", import.meta.url);

/* ---------- WordNet: common words and their parts of speech ---------- */
const common = new Map(); // word -> Set of "n" | "v" | "a"
const named = new Set(); // words WordNet also has with a capital: John, Frank, Victor
const tagged = new Map(); // word -> uses in tagged text, all senses
for (const line of readFileSync(senseFile, "utf8").split("\n")) {
  const [key, , , c] = line.split(" ");
  if (key) { const w = key.split("%")[0]; tagged.set(w, (tagged.get(w) ?? 0) + +c); }
}
for (const [file, pos] of [["data.noun", "n"], ["data.verb", "v"], ["data.adj", "a"]]) {
  for (const line of readFileSync(join(wn, file), "utf8").split("\n")) {
    if (!line || line.startsWith(" ")) continue;
    const f = line.split(" ");
    const wcnt = parseInt(f[3], 16);
    const words = [];
    for (let i = 0; i < wcnt; i++) words.push(f[4 + i * 2].replace(/\(.*\)$/, ""));
    const ptrAt = 4 + wcnt * 2;
    const ptrs = f.slice(ptrAt + 1, ptrAt + 1 + +f[ptrAt] * 4);
    if (pos === "n" && ptrs.includes("@i")) continue; // an instance: a named thing
    for (const w of words) {
      if (w !== w.toLowerCase()) named.add(w.toLowerCase());
      if (w !== w.toLowerCase() || w.includes("_")) continue; // capitals: a name; phrases: later, maybe
      if (!common.has(w)) common.set(w, new Set());
      common.get(w).add(pos);
    }
  }
}
const exc = new Map(); // form -> lemmas
for (const file of ["noun.exc", "verb.exc", "adj.exc"]) {
  for (const line of readFileSync(join(wn, file), "utf8").split("\n")) {
    const [form, ...lemmas] = line.trim().split(" ");
    if (form) exc.set(form, [...(exc.get(form) ?? []), ...lemmas]);
  }
}
/** The WordNet words a form belongs to: irregular forms, regular endings, else the form itself ("years"
 *  is "year", though WordNet also lists "years" for old age). */
function lemmasOf(form) {
  const out = new Set();
  for (const l of exc.get(form) ?? []) if (common.has(l)) out.add(l);
  if (out.size) return [...out];
  const tries = [];
  if (form.endsWith("ies")) tries.push(form.slice(0, -3) + "y");
  if (form.endsWith("es")) tries.push(form.slice(0, -2));
  if (form.endsWith("s")) tries.push(form.slice(0, -1));
  if (form.endsWith("ied")) tries.push(form.slice(0, -3) + "y");
  if (form.endsWith("ed")) tries.push(form.slice(0, -2), form.slice(0, -1), form.slice(0, -3));
  if (form.endsWith("ing")) tries.push(form.slice(0, -3), form.slice(0, -3) + "e", form.slice(0, -4));
  if (form.endsWith("er")) tries.push(form.slice(0, -2), form.slice(0, -1));
  if (form.endsWith("est")) tries.push(form.slice(0, -3), form.slice(0, -2));
  const self = common.has(form) ? (tagged.get(form) ?? 0) : -1;
  for (const t of tries) if (t.length > 1 && common.has(t) && (tagged.get(t) ?? 0) >= self) return [t];
  return common.has(form) ? [form] : [];
}

/* ---------- the commonest English words ---------- */
// Words WordNet lists that aren't content words in everyday use ("will" the document, "can" the tin
// are real, but "will" and "can" here are almost always the helping verbs), and interjections.
// Also swearing (from the subtitles), and first names WordNet happens to list in lower case.
const SKIP = new Set(["fuck", "fucking", "fucked", "shit", "bitch", "ass", "asshole", "damn", "goddamn", "crap", "dick", "bullshit", "john", "tom", "jack", "frank", "mike", "nick", "bob", "harry", "henry", "jimmy", "bobby", "max", "ben", "martin", "lee", "anna", "maria", "liv", "la", "pe", "ho", "mm", "mil", "ma", "aah", "ooh", "will", "can", "may", "might", "must", "shall", "should", "would", "could", "yes", "no", "oh", "ok", "okay", "hey", "hi", "uh", "um", "huh", "yeah", "ah", "eh", "wow", "hello", "goodbye", "bye", "gonna", "wanna", "gotta", "ain", "don", "won", "isn", "aren", "doesn", "didn", "haven", "hasn", "wasn", "weren", "ll", "ve", "re", "em", "mr", "mrs", "ms", "dr", "st"]);
const uses = new Map();
for (const line of readFileSync(freqFile, "utf8").split("\n")) {
  const [form, c] = line.trim().split(" ");
  if (!form || !/^[a-z]+$/.test(form) || form.length < 2 || SKIP.has(form)) continue;
  for (const l of lemmasOf(form)) {
    if (SKIP.has(l) || (named.has(l) && !tagged.get(l))) continue; // "jenny", "victor": names here
    uses.set(l, (uses.get(l) ?? 0) + +c);
  }
}
const top = [...uses].sort((a, b) => b[1] - a[1]).slice(0, N);

/* ---------- the Dizzjunarju's meanings ---------- */
const words = JSON.parse(readFileSync(new URL("data/dizzjunarju/words.json", root), "utf8"));
const exact = new Map(); // a meaning, cut down to a word -> entries
const inside = new Map(); // every word inside a meaning -> entries
const norm = (s) =>
  s.toLowerCase().replace(/\([^)]*\)?/g, " ").replace(/[“”"!?.:]+/g, " ").replace(/\s+/g, " ").trim().replace(/^(to|a|an|the|be)\s+/, "").replace(/^(a|an|the)\s+/, "");
for (const [w, label, meaning] of words) {
  for (const part of String(meaning).split(/;|,/)) {
    const m = norm(part);
    if (!m) continue;
    const ms = new Set([m, ...lemmasOf(m)]);
    for (const x of ms) exact.set(x, [...(exact.get(x) ?? []), `${w} (${label})`]);
    for (const tok of m.split(/[^a-z']+/)) {
      if (!tok) continue;
      for (const x of new Set([tok, ...lemmasOf(tok)])) inside.set(x, [...(inside.get(x) ?? []), `${w}: ${String(meaning).slice(0, 40)}`]);
    }
  }
}

/** British spellings of an American one: favorite -> favourite, organize -> organise, center -> centre */
const british = (w) => [w.replace(/or$/, "our").replace(/or(s|ite|able|ed|ing)$/, "our$1"), w.replace(/iz(e|ed|ing|ation)$/, "is$1"), w.replace(/er$/, "re"), w.replace(/se$/, "ce"), w.replace(/og$/, "ogue"), w.replace(/^(.*)or(hood)$/, "$1our$2")].filter((x) => x !== w);
const has = (m, w) => m.has(w) || british(w).some((b) => m.has(b));
const get = (m, w) => m.get(w) ?? british(w).map((b) => m.get(b)).find(Boolean);

/* ---------- report ---------- */
mkdirSync(outDir, { recursive: true });
const rows = [["word", "rank", "uses", "pos", "coverage", "entries"].join("\t")];
const tally = { covered: 0, inside: 0, missing: 0 };
top.forEach(([w, c], i) => {
  const cov = has(exact, w) ? "covered" : has(inside, w) ? "inside" : "missing";
  tally[cov]++;
  const ents = (get(exact, w) ?? get(inside, w) ?? []).slice(0, 4).join(" | ");
  rows.push([w, i + 1, c, [...common.get(w)].join(""), cov, ents].join("\t"));
});
writeFileSync(join(outDir, `english-${N}.tsv`), rows.join("\n") + "\n");
console.log(tally);
