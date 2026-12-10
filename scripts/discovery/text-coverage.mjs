// Text coverage: how much of real Maltese text the Dizzjunarju can look up, and the commonest words it can't.
//
//   node scripts/discovery/text-coverage.mjs <out.csv> <english word list> <gabra folder> <source> [<source> ...]
//
// A source is either a Leipzig word list (*-words.txt: id, word, count) or the Maltese Wikipedia counts
// (wiki-counts.tsv: word, freq, articles, non_initial, lower, ...). The English list is one word per line
// (en_50k.txt: "word count"), used only to tell English words apart.
//
// Every running word (token) is counted once per occurrence. Tokens that aren't words (numbers, symbols)
// are left out. A word is found if it, or the word after the article (il-, tal-, mill- ...), is a headword or
// a form in words.json / forms.json, with the same rules as the book's search (case, the i in front of a
// doubled consonant, a final apostrophe). The rest is sorted into: names (mostly written with a capital),
// spelt without the Maltese letters (ghal for għal), English, a known word with a suffix (qalli, għidlu),
// and missing: the list to check. Each missing word is then looked up in the Ġabra dump: a Ġabra headword
// the dictionary hasn't got, or a form Ġabra lists under a headword (and whether that headword is in).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bsonDocs } from "../lib/bson.mjs";

const [outCsv, englishFile, gabraDir, ...sources] = process.argv.slice(2);
if (!sources.length) {
  console.error("Usage: node scripts/discovery/text-coverage.mjs <out.csv> <english word list> <gabra folder> <source> [<source> ...]");
  process.exit(1);
}
const root = new URL("../../", import.meta.url);
const low = (s) => s.toLocaleLowerCase("mt").normalize("NFC");
const bare = (s) => low(s).replace(/['’‘]+$/, "");

/* ---------- what the dictionary can look up ---------- */
const words = JSON.parse(readFileSync(new URL("data/dizzjunarju/words.json", root), "utf8"));
const forms = JSON.parse(readFileSync(new URL("data/dizzjunarju/forms.json", root), "utf8"));
const known = new Map(); // a form -> its headword
const add = (f, w) => { const k = bare(f); if (k && !known.has(k)) known.set(k, w); };
words.forEach(([w, , , , , , shown], i) => {
  add(w, w);
  for (const f of String(shown ?? "").split(/[ ,;]+/)) add(f, w);
  for (const f of String(forms[i] ?? "").split(" ")) add(f, w);
});
const startsDouble = (w) => { const c = [...w]; return c.length > 2 && c[0] === c[1] && !"aeiou".includes(c[0]); };
function lookup(w) {
  if (known.has(w)) return known.get(w);
  if (w.startsWith("i") && startsDouble(w.slice(1)) && known.has(w.slice(1))) return known.get(w.slice(1));
  if (startsDouble(w) && known.has("i" + w)) return known.get("i" + w);
  return null;
}
// the article, alone or joined to a preposition: il-, l-, iċ-, tal-, mill-, fit-, għall-, bl-, mat- ...
const CONS = ["l", "ċ", "d", "n", "r", "s", "t", "x", "ż", "z"];
const ARTICLE = new Set(["bl", "fl", "mill", "lill", "għall", ...CONS, ...CONS.map((c) => "i" + c)]);
for (const p of ["ta", "mi", "fi", "bi", "ma", "sa", "li", "għa", "ġo", "ka"]) for (const c of CONS) ARTICLE.add(p + c);
const stripArticle = (w) => { const i = w.indexOf("-"); return i > 0 && ARTICLE.has(w.slice(0, i)) ? w.slice(i + 1) : w; };

/* ---------- English ---------- */
const english = new Set(readFileSync(englishFile, "utf8").split("\n").slice(0, 30000).map((l) => l.split(" ")[0].trim()).filter(Boolean));

/* ---------- sorting a word ---------- */
const FOLD = [["għ", "gh"], ["ġ", "g"], ["ħ", "h"], ["ż", "z"], ["ċ", "c"], ["ie", "ie"]];
const folded = new Map(); // the word written without Maltese letters -> a headword
for (const k of known.keys()) {
  let f = k;
  for (const [a, b] of FOLD) f = f.split(a).join(b);
  if (f !== k && !folded.has(f)) folded.set(f, known.get(k));
}
const SUFFIX = /(?:hielhom|hielha|hielu|ilhom|ilha|ilna|ilkom|ilu|ili|ilek|lhom|lha|lna|lkom|lu|li|lek|lek|hom|kom|ha|na|ni|ek|k|u|h|x)$/;
// Spellings the book's search doesn't handle yet (2026-12-05):
//   a short word joined with an apostrophe: b'mod, f'dan, m'għandux, s'issa, x'se -> mod, dan, għandux ...
//   the i in front of two different consonants, which Ġabra mostly leaves out: istess, l-iskola, irġiel,
//   and in verbs written with j: irid, isir, ifisser (Ġabra: jrid, jsir, jfisser); and the other way: nstab
const APOS = /^(?:b|f|m|s|x|t|l|ġ|k|ma|sa|ta|bi|fi|ġo)['’]/;
function respell(w) {
  const out = [];
  const s = w.replace(APOS, "");
  if (s !== w) out.push(s, stripArticle(s));
  for (const x of [w, s]) {
    if (/^i[^aeiouj]/.test(x)) out.push(x.slice(1), "j" + x.slice(1));
    if (/^[^aeiou][^aeiou]/.test(x)) out.push("i" + x, "i" + x.slice(1));
  }
  for (const x of out) { const h = lookup(x) ?? lookup(stripArticle(x)); if (h) return h; }
  return null;
}
function sort(w) {
  const head = lookup(w) ?? lookup(stripArticle(w));
  if (head) return { kind: "found", head };
  const re = respell(w) ?? respell(stripArticle(w));
  if (re) return { kind: "search misses", head: re };
  if (ARTICLE.has(w) || /^(ta|il|l)$/.test(w)) return { kind: "found", head: "il-" };
  const s = stripArticle(w).replace(APOS, "");
  if (!/^[a-zàèìòùċġħżA-Z'’-]+$/i.test(s) || !/[aeiou]/.test(s)) return { kind: "not a word" };
  if (folded.has(s)) return { kind: "no Maltese letters", head: folded.get(s) };
  for (let cut = s.replace(SUFFIX, ""), n = 0; cut.length >= 2 && cut !== s && n < 2; n++) {
    const h = lookup(cut) ?? lookup(cut + "a") ?? lookup(cut.replace(/i$/, "a")) ?? lookup(cut.replace(/ie(?=[^aeiou]$)/, "e"));
    if (h) return { kind: "with a suffix", head: h };
    cut = cut.replace(SUFFIX, "");
  }
  if (english.has(s)) return { kind: "English" };
  return { kind: "missing" };
}

/* ---------- reading the sources ---------- */
function read(file) {
  const counts = new Map(); // lower-case word -> { n, lower }
  const lines = readFileSync(file, "utf8").split("\n");
  const wiki = lines[0].startsWith("word\tfreq");
  for (const line of lines.slice(wiki ? 1 : 0)) {
    const c = line.split("\t");
    const [w, n, lowerN] = wiki ? [c[0], +c[1], +c[4]] : [c[1], +c[2], null];
    if (!w || !n) continue;
    const k = bare(w);
    const e = counts.get(k) ?? { n: 0, lower: 0 };
    e.n += n;
    e.lower += lowerN ?? (w === low(w) ? n : 0);
    counts.set(k, e);
  }
  return counts;
}

const missing = new Map(); // word -> { kind, head, per source counts }
const report = [];
for (const file of sources) {
  const name = file.split(/[\\/]/).pop().replace(/(-words)?\.(txt|tsv)$/, "");
  const tally = {};
  let words = 0;
  for (const [w, { n, lower }] of read(file)) {
    let r = sort(w);
    if (r.kind === "not a word") continue;
    if (r.kind !== "found" && lower < n * 0.5) r = { kind: "name" };
    words += n;
    tally[r.kind] = (tally[r.kind] ?? 0) + n;
    if (r.kind === "found") continue;
    const m = missing.get(w) ?? { kind: r.kind, head: r.head ?? "", n: {} };
    m.n[name] = n;
    missing.set(w, m);
  }
  const pct = (k) => ((100 * (tally[k] ?? 0)) / words).toFixed(1) + "%";
  report.push({ source: name, words, found: pct("found"), "search misses": pct("search misses"), names: pct("name"), "no Maltese letters": pct("no Maltese letters"), "with a suffix": pct("with a suffix"), English: pct("English"), missing: pct("missing") });
}
console.table(report);

/* ---------- the list: by share of each source, so a big source doesn't drown the small ones ---------- */
const names = report.map((r) => r.source);
const total = Object.fromEntries(report.map((r) => [r.source, r.words]));
const rows = [...missing].map(([w, m]) => ({ w, ...m, score: names.reduce((s, k) => s + (m.n[k] ?? 0) / total[k], 0) / names.length * 1e6 }))
  .filter((r) => r.kind !== "name").sort((a, b) => b.score - a.score);
/* ---------- the missing words in Ġabra ---------- */
const top = rows.slice(0, 3000);
const want = new Map(top.filter((r) => r.kind === "missing").map((r) => [stripArticle(r.w).replace(APOS, ""), r]));
const lexemes = new Map();
for (const d of bsonDocs(join(gabraDir, "lexemes.bson"))) {
  if (!d.lemma) continue;
  lexemes.set(String(d._id), d);
  const r = want.get(bare(d.lemma.trim()));
  if (r && !d.hypothetical && !r.gabra) r.gabra = `Ġabra headword (${d.pending ? "pending" : "verified"} ${d.pos ?? ""})`;
}
for (const f of bsonDocs(join(gabraDir, "wordforms.bson"))) {
  const r = f.surface_form && want.get(bare(f.surface_form.trim()));
  if (!r || r.gabra) continue;
  const d = lexemes.get(String(f.lexeme_id));
  if (d?.lemma) r.gabra = `form of ${d.lemma.trim()}${lookup(bare(d.lemma.trim())) ? " (in the dictionary)" : " (not in the dictionary)"}`;
}
const q = (s) => (/[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : s);
writeFileSync(outCsv, "﻿" + ["word,kind,known_as,gabra,per_million," + names.join(","), ...top.map((r) => [r.w, r.kind, r.head, r.gabra ?? "", r.score.toFixed(1), ...names.map((k) => r.n[k] ?? 0)].map(q).join(","))].join("\n") + "\n");
const g = top.filter((r) => r.kind === "missing");
console.log("\nThe commonest", g.length, "missing words in Ġabra:", { formOfAHeadwordWeHave: g.filter((r) => /\(in the dictionary\)/.test(r.gabra ?? "")).length, formOfAnotherWord: g.filter((r) => /not in the/.test(r.gabra ?? "")).length, gabraHeadword: g.filter((r) => /headword/.test(r.gabra ?? "")).length, notInGabra: g.filter((r) => !r.gabra).length });
for (const k of ["missing", "search misses", "with a suffix", "no Maltese letters", "English"]) {
  const top = rows.filter((r) => r.kind === k);
  console.log(`\n${k} (${top.length} different words), commonest:\n` + top.slice(0, k === "missing" ? 120 : 25).map((r) => `${r.w}${r.head ? "=" + r.head : ""} ${r.score.toFixed(0)}`).join(", "));
}
