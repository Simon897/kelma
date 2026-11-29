// Word discovery, step 2: from the word counts, keep the words the Dizzjunarju doesn't have.
//
//   node scripts/discovery/find-candidates.mjs <wiki-counts.tsv> <Ġabra dump folder> <english-words.txt> <out-dir>
//
// <Ġabra dump folder> is the folder with lexemes.bson and wordforms.bson (unpack the dump into a temp
// folder, not the project). <english-words.txt> is one English word per line (dwyl/english-words
// words_alpha.txt). Writes to <out-dir>:
//   gabra-known.tsv    words Ġabra knows (as a lemma or a form) whose Ġabra entry isn't in the dictionary
//   gabra-unknown.tsv  words Ġabra doesn't know at all, less likely forms
//   likely-forms.tsv   words Ġabra doesn't know that look like a form of a known word, with the guessed base
//   filtered.tsv       every word dropped, and why
//   summary.json       the counts at each step
// Both candidate lists are ranked by the number of articles a word appears in, then frequency.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bsonDocs } from "../lib/bson.mjs";
import { ENGLISH_FUNCTION, fold, otherISpelling } from "./maltese-text.mjs";

const [countsPath, gabraDir, englishPath, outDir] = process.argv.slice(2);
if (!countsPath || !gabraDir || !englishPath || !outDir) {
  console.error("Usage: node scripts/discovery/find-candidates.mjs <wiki-counts.tsv> <gabra-dir> <english.txt> <out-dir>");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const MIN_ARTICLES = 3;
const MIN_LOWER_SHARE = 0.6; // below this, a word is mostly written with a capital: likely a proper noun
const MIN_LOWER_SHARE_GABRA = 0.3; // the same, for words Ġabra knows
// A word on the English list counts as English only if it's an English function word itself, or this
// share of its uses is next to one: the list has obscure words that are also Maltese (li, blat, sew, irid).
const MIN_ENGLISH_NEXT = 0.15;
// Particles of foreign names and titles (de Soldanis, von, et al.). La is also a Maltese word
// ("la … u lanqas"), but on Wikipedia it's mostly French and Italian names.
const FOREIGN_PARTICLES = new Set("de di del della dei des du da von van der den en et al el la le los las dos das".split(" "));
const MALTESE = /^[abdefgġhħijklmnopqrstuvwxzżċàèìòù']+$/;
const SPECIAL = /[ċġħżàèìòù]/;

/* ---------- the word counts ---------- */
const wiki = new Map();
for (const line of readFileSync(countsPath, "utf8").split("\n").slice(1)) {
  if (!line) continue;
  const [w, freq, articles, nonInitial, lower, englishNext, example, title] = line.split("\t");
  wiki.set(w, { w, freq: +freq, articles: +articles, nonInitial: +nonInitial, lower: +lower, englishNext: +englishNext, example, title });
}

/* ---------- the dictionary ---------- */
const lc = (s) => s.normalize("NFC").trim().toLowerCase();
const dict = new Set();
const root = new URL("../../", import.meta.url);
for (const row of JSON.parse(readFileSync(new URL("data/dizzjunarju/words.json", root), "utf8"))) dict.add(lc(row[0]));
for (const fs of JSON.parse(readFileSync(new URL("data/dizzjunarju/forms.json", root), "utf8")))
  for (const f of String(fs).split(" ")) if (f) dict.add(lc(f));
const inDict = (w) => dict.has(w) || dict.has(w + "-") || (otherISpelling(w) && dict.has(otherISpelling(w)));

/* ---------- Ġabra ---------- */
// Look a wiki word up under its own spelling and its other i-spelling.
const lookup = new Map(); // spelling -> wiki words it stands for
const addLookup = (s, w) => lookup.set(s, [...(lookup.get(s) ?? []), w]);
const foldedAscii = new Map(); // folded plain-ASCII wiki word -> wiki word (to catch missing ċ ġ ħ ż)
for (const w of wiki.keys()) {
  addLookup(w, w);
  const alt = otherISpelling(w);
  if (alt) addLookup(alt, w);
  if (!SPECIAL.test(w) && MALTESE.test(w)) foldedAscii.set(fold(w), w);
}
const lexemes = new Map();
const gabraHits = new Map(); // wiki word -> [{ lex, as: "lemma" | form }]
const hit = (s, lex, as) => {
  for (const w of lookup.get(s) ?? []) gabraHits.set(w, [...(gabraHits.get(w) ?? []), { lex, as }]);
};
const diacriticOf = new Map(); // wiki word -> the known spelling with its letters
const known = (s) => {
  if (!SPECIAL.test(s)) return;
  const w = foldedAscii.get(fold(s));
  if (w && !diacriticOf.has(w)) diacriticOf.set(w, s);
};
for (const d of bsonDocs(join(gabraDir, "lexemes.bson"))) {
  if (!d.lemma) continue;
  const lex = {
    lemma: lc(d.lemma),
    pos: d.pos ?? "",
    pending: !!d.pending,
    sources: (d.sources ?? []).join(","),
    gloss: (d.glosses ?? []).map((g) => (g.gloss ?? "").trim()).filter(Boolean).join("; "),
  };
  lex.inDict = inDict(lex.lemma);
  lexemes.set(String(d._id), lex);
  hit(lex.lemma, lex, "lemma");
  known(lex.lemma);
}
let nForms = 0;
for (const f of bsonDocs(join(gabraDir, "wordforms.bson"))) {
  nForms++;
  if (!f.surface_form) continue;
  const s = lc(f.surface_form);
  known(s);
  if (!lookup.has(s)) continue;
  const lex = lexemes.get(String(f.lexeme_id));
  if (lex) hit(s, lex, f.pending ? "pending form" : "form");
}
for (const w of dict) known(w);

/* ---------- sort the words ---------- */
const english = new Set(readFileSync(englishPath, "utf8").split(/\r?\n/).map((s) => s.trim().toLowerCase()).filter(Boolean));
const counts = { wikiWords: wiki.size, gabraWordforms: nForms };
const bump = (k) => (counts[k] = (counts[k] ?? 0) + 1);
const filtered = [];
const drop = (r, why) => {
  bump(why);
  filtered.push([r.w, r.freq, r.articles, why]);
};
const known_ = [];
const unknown = [];
for (const r of wiki.values()) {
  if (inDict(r.w)) {
    bump("in dictionary");
    continue;
  }
  const hits = gabraHits.get(r.w) ?? [];
  if (hits.some((h) => h.lex.inDict)) {
    bump("Ġabra form of a dictionary word");
    continue;
  }
  const share = r.nonInitial ? r.lower / r.nonInitial : 0;
  // Ġabra knowing a word is evidence it's Maltese: the English list (which has li, ma, spiss, blat,
  // sew, irid as obscure English words) isn't applied to it, and it counts as a proper noun only when
  // it's rarely written in lower case (nazzjonali, istitut, battalja are often capitalised in names).
  const gabra = hits.length > 0;
  if (!MALTESE.test(r.w)) drop(r, "non-Maltese letters");
  else if (r.w.replace(/'/g, "").length < 2) drop(r, "single letter");
  else if (r.articles < MIN_ARTICLES) drop(r, `fewer than ${MIN_ARTICLES} articles`);
  else if (share < (gabra ? MIN_LOWER_SHARE_GABRA : MIN_LOWER_SHARE)) drop(r, "mostly capitalised (proper noun)");
  else if (!gabra && !SPECIAL.test(r.w) && english.has(r.w) && (ENGLISH_FUNCTION.has(r.w) || r.englishNext / r.freq >= MIN_ENGLISH_NEXT))
    drop(r, "English word");
  else if (!gabra && FOREIGN_PARTICLES.has(r.w)) drop(r, "particle of a foreign name");
  // short words are left alone: hu and hi are real words, not ħu and ħi without the ħ
  else if (!hits.length && r.w.length >= 4 && diacriticOf.has(r.w)) drop(r, "missing ċ/ġ/ħ/ż");
  else {
    const row = { ...r, share, hits };
    (hits.length ? known_ : unknown).push(row);
  }
}
/* ---------- likely forms, among the words Ġabra doesn't know ---------- */
// A light guess at Maltese inflection: take off a verb prefix (j-, t-, n-, with or without i), an
// ending (pronouns -hom -ha -u …, plurals -i -iet -ijiet, verb endings -u -aw -ew -et, negative -x),
// put back a dictionary-form ending (-a, -u, -i or none), and see whether that's a known word: a
// dictionary headword, a Ġabra lemma, or another candidate. Words that match go to likely-forms.tsv
// with their guessed base, not into the candidate list. It's a guess: studja (a verb) would match
// studju, so the file is worth a glance, but it takes most of the noise out of the list.
const PREFIXES = ["", "j", "t", "n", "ji", "ti", "ni"];
const ENDINGS = ["", "u", "i", "a", "x", "ux", "hom", "ha", "hielu", "kom", "na", "ni", "k", "h", "hu", "aw", "ew", "et", "iet", "ijiet", "jiet", "ja", "ija", "in", "ien"];
const RESTORE = ["", "a", "u", "i"];
const PRONOUN_ENDINGS = new Set(["hom", "ha", "hielu", "kom", "na", "ni", "hu"]);
// Dictionary headwords are tried first, then Ġabra's lemmas and the other candidates (noisier).
const headwords = new Set([...dict].filter((w) => !w.includes(" ")));
const bases = new Set(headwords);
for (const l of lexemes.values()) bases.add(l.lemma);
for (const r of [...known_, ...unknown]) bases.add(r.w);
function guessBase(w) {
  for (const set of [headwords, bases]) {
    for (const p of PREFIXES) {
      if (!w.startsWith(p)) continue;
      const rest = w.slice(p.length);
      for (const e of ENDINGS) {
        if (!rest.endsWith(e) || (!p && !e)) continue;
        const stem = rest.slice(0, rest.length - e.length);
        // two letters are enough before a pronoun ending (fi-hom, il-ha); otherwise three
        if (stem.length < (PRONOUN_ENDINGS.has(e) && !p ? 2 : 3)) continue;
        for (const r of RESTORE) {
          if (e === "a" && r === "i") continue; // midalja isn't a form of midalji: it's the other way round
          for (const b of [stem + r, "i" + stem + r]) if (b !== w && set.has(b)) return b;
        }
      }
    }
  }
  return "";
}
const likelyForms = [];
for (let k = unknown.length - 1; k >= 0; k--) {
  const base = guessBase(unknown[k].w);
  if (!base) continue;
  likelyForms.push({ ...unknown[k], base });
  unknown.splice(k, 1);
}
// Words Ġabra knows stay in their list (Ġabra's entry may be the real word), with the guess beside them.
for (const r of known_) r.base = guessBase(r.w);

const rank = (a, b) => b.articles - a.articles || b.freq - a.freq;
known_.sort(rank);
unknown.sort(rank);
likelyForms.sort(rank);
counts["candidates known to Ġabra"] = known_.length;
counts["likely forms of a known word (unknown to Ġabra)"] = likelyForms.length;
counts["candidates unknown to Ġabra"] = unknown.length;

const gabraNote = (hits) => {
  const seen = new Set();
  return hits
    .filter((h) => {
      const k = h.lex.lemma + h.lex.pos + h.lex.gloss;
      return !seen.has(k) && seen.add(k);
    })
    .map((h) => `${h.as === "lemma" ? "lemma" : `${h.as} of ${h.lex.lemma}`} [${h.lex.pos || "?"}, ${h.lex.pending ? "pending" : "verified"}${h.lex.sources ? ", " + h.lex.sources : ""}]: ${h.lex.gloss || "(no gloss)"}`)
    .join(" | ");
};
const header = "rank\tword\tfreq\tarticles\tlower_share\tenglish_next\tgabra\texample\tarticle\tlooks_like_form_of";
const toTsv = (rows) =>
  [header, ...rows.map((r, i) => [i + 1, r.w, r.freq, r.articles, r.share.toFixed(2), (r.englishNext / r.freq).toFixed(2), gabraNote(r.hits), r.example, r.title, r.base ?? ""].join("\t"))].join("\n") + "\n";
writeFileSync(join(outDir, "gabra-known.tsv"), toTsv(known_));
writeFileSync(join(outDir, "gabra-unknown.tsv"), toTsv(unknown));
writeFileSync(
  join(outDir, "likely-forms.tsv"),
  ["rank\tword\tfreq\tarticles\tguessed_base\texample\tarticle", ...likelyForms.map((r, i) => [i + 1, r.w, r.freq, r.articles, r.base, r.example, r.title].join("\t"))].join("\n") + "\n",
);
const diacriticRows = filtered.map((f) => (f[3] === "missing ċ/ġ/ħ/ż" ? [...f.slice(0, 3), `missing ċ/ġ/ħ/ż (${diacriticOf.get(f[0])})`] : f));
writeFileSync(join(outDir, "filtered.tsv"), ["word\tfreq\tarticles\twhy", ...diacriticRows.sort((a, b) => b[2] - a[2]).map((f) => f.join("\t"))].join("\n") + "\n");
writeFileSync(join(outDir, "summary.json"), JSON.stringify(counts, null, 2) + "\n");
console.log(counts);
