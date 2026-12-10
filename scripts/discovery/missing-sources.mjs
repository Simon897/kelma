// Missing words, step 3 and 4: Maltese candidates for the English words the Dizzjunarju has no word for.
//
//   node scripts/discovery/missing-sources.mjs <out folder> <gabra folder> <wiki-counts.tsv> <leipzig folder> [list=english-5000.tsv] [from rank=1]
//
// Reads the English list (missing-english.mjs) from <out folder>, from the given rank on, and, for each English word that is
// "missing" or only "inside" a longer meaning, gathers Maltese words from:
//   gabra:     Ġabra entries (verified or pending, never hypothetical) whose meaning is the English word
//   wikt:      English Wiktionary's translation tables (Maltese lines), read through its API
//   wikidata:  the Maltese label / Maltese Wikipedia article of the English Wikipedia article (nouns only)
// and checks each Maltese word is used: Maltese Wikipedia (articles) and the Leipzig Maltese corpora.
// API answers are kept in <out folder>/cache so a rerun doesn't ask again.
//
// Writes candidates.tsv: one row per English word and Maltese candidate, with the sources, the use counts,
// whether the Maltese word is already a headword, and a verdict:
//   two sources   at least two independent sources agree, and the word is used
//   one source    only one source, or not used enough: needs a check by hand
//   phrase        more than one word (a headword is one word)
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { bsonDocs } from "../lib/bson.mjs";

const [outDir, gabraDir, wikiCounts, leipzigDir, listName = "english-5000.tsv", fromRank = "1"] = process.argv.slice(2);
if (!leipzigDir) {
  console.error("Usage: node scripts/discovery/missing-sources.mjs <out folder> <gabra folder> <wiki-counts.tsv> <leipzig folder> [list=english-5000.tsv] [from rank=1]");
  process.exit(1);
}
const root = new URL("../../", import.meta.url);
const UA = { "User-Agent": "KelmaDictionaryResearch/0.1 (personal research; batch of a few dozen requests)" };
const cacheDir = join(outDir, "cache");
mkdirSync(cacheDir, { recursive: true });

/* ---------- the English words to look up ---------- */
const english = readFileSync(join(outDir, listName), "utf8").trim().split("\n").slice(1).map((l) => l.split("\t"))
  .filter((r) => r[4] !== "covered" && +r[1] >= +fromRank).map(([word, rank, uses, pos, coverage]) => ({ word, rank: +rank, pos, coverage }));
console.log(english.length, "English words to look up");

/* ---------- Maltese: what's in the dictionary, and what's used ---------- */
const low = (s) => s.toLowerCase().normalize("NFC");
const words = JSON.parse(readFileSync(new URL("data/dizzjunarju/words.json", root), "utf8"));
const forms = JSON.parse(readFileSync(new URL("data/dizzjunarju/forms.json", root), "utf8"));
const inDict = new Map(); // a Maltese word or form -> the headword
words.forEach(([w], i) => {
  inDict.set(low(w), w);
  for (const f of String(forms[i] ?? "").split(" ").filter(Boolean)) if (!inDict.has(low(f))) inDict.set(low(f), w);
});
const wiki = new Map();
for (const line of readFileSync(wikiCounts, "utf8").split("\n").slice(1)) {
  const [w, , articles] = line.split("\t");
  if (w) wiki.set(low(w), +articles);
}
const leipzig = new Map();
for (const f of readdirSync(leipzigDir, { recursive: true }).filter((f) => String(f).endsWith("-words.txt"))) {
  for (const line of readFileSync(join(leipzigDir, String(f)), "utf8").split("\n")) {
    const [, w, c] = line.split("\t");
    if (w) leipzig.set(low(w), (leipzig.get(low(w)) ?? 0) + +c);
  }
}
const used = (mt) => ({ wiki: wiki.get(low(mt)) ?? 0, leipzig: leipzig.get(low(mt)) ?? 0 });

/* ---------- source 1: Ġabra ---------- */
const norm = (s) => low(s).replace(/\([^)]*\)?/g, " ").replace(/[“”"!?.:]+/g, " ").replace(/\s+/g, " ").trim().replace(/^(to|a|an|the|be)\s+/, "").replace(/^(a|an|the)\s+/, "");
const gabra = new Map(); // English meaning -> Ġabra entries
for (const d of bsonDocs(join(gabraDir, "lexemes.bson"))) {
  if (!d.lemma || d.hypothetical) continue;
  for (const g of d.glosses ?? []) {
    for (const part of String(g.gloss ?? "").split(/;|,/)) {
      const m = norm(part);
      if (!m || m.split(" ").length > 2) continue;
      const e = { mt: d.lemma.trim(), pos: d.pos ?? "", status: d.pending ? "pending" : d.archaic ? "archaic" : "verified", gloss: String(g.gloss).slice(0, 80) };
      gabra.set(m, [...(gabra.get(m) ?? []), e]);
    }
  }
}

/* ---------- the APIs, in batches of 50, cached ---------- */
async function cached(name, url) {
  const file = join(cacheDir, name + ".json");
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, { headers: UA });
    if (r.ok) {
      const j = await r.json();
      writeFileSync(file, JSON.stringify(j));
      await new Promise((res) => setTimeout(res, 3000)); // be gentle: Wiktionary answers 429 to faster batches
      return j;
    }
    if (attempt >= 5) throw new Error(`${r.status} for ${url}`);
    await new Promise((res) => setTimeout(res, 1000 * (+(r.headers.get("retry-after") ?? 0) || 15 * (attempt + 1))));
  }
}
const batches = (xs) => Array.from({ length: Math.ceil(xs.length / 50) }, (_, i) => xs.slice(i * 50, i * 50 + 50));

/** Wiktionary wikitext -> Maltese translations, with the sense (trans-top) and part of speech. */
function maltese(text) {
  const out = [];
  let pos = "", sense = "", inTrans = false;
  for (const line of text.split("\n")) {
    const h = line.match(/^(=+)\s*([^=]+?)\s*\1\s*$/);
    if (h) {
      if (/^(Noun|Verb|Adjective|Adverb)$/.test(h[2])) pos = h[2];
      inTrans = h[2] === "Translations";
      continue;
    }
    const top = line.match(/\{\{trans-top(?:-also)?\|([^}|]*)/);
    if (top) sense = top[1];
    if (!inTrans || !/^\*:?\s*Maltese:/.test(line)) continue;
    for (const t of line.matchAll(/\{\{tt?\+?\|mt\|([^|}]+)/g)) out.push({ mt: t[1].replace(/\[\[|\]\]/g, "").trim(), pos, sense });
  }
  return out;
}
const wikt = new Map(); // English word -> translations
const subpages = [];
for (const [i, b] of batches(english.map((e) => e.word)).entries()) {
  const j = await cached(`wikt-${i}`, `https://en.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(b.join("|"))}`);
  for (const p of j.query?.pages ?? []) {
    const text = p.revisions?.[0]?.slots?.main?.content ?? "";
    wikt.set(p.title, maltese(text));
    if (/\{\{see translation subpage/.test(text)) subpages.push(p.title);
  }
}
for (const [i, b] of batches(subpages.map((w) => w + "/translations")).entries()) {
  const j = await cached(`wiktsub-${i}`, `https://en.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(b.join("|"))}`);
  for (const p of j.query?.pages ?? []) {
    const w = p.title.replace(/\/translations$/, "");
    wikt.set(w, [...(wikt.get(w) ?? []), ...maltese(p.revisions?.[0]?.slots?.main?.content ?? "")]);
  }
}

// Wikidata: the item of the English Wikipedia article with the word's name, nouns only. Items that are
// names, places, works or disambiguation pages are skipped.
const NOT_A_THING = /\b(city|commune|town|village|municipality|film|album|song|band|single|novel|television|series|episode|given name|surname|family name|disambiguation|company|magazine|newspaper|video game|character|record label|river|mountain|island)\b/i;
const wikidata = new Map(); // English word -> { mt, description }
const nouns = english.filter((e) => e.pos.includes("n")).map((e) => e.word);
const title = (w) => w[0].toUpperCase() + w.slice(1);
for (const [i, b] of batches(nouns).entries()) {
  const j = await cached(`wd-${i}`, `https://www.wikidata.org/w/api.php?action=wbgetentities&sites=enwiki&titles=${encodeURIComponent(b.map(title).join("|"))}&props=labels|sitelinks|descriptions&languages=mt|en&format=json&redirects=yes&normalize=yes`);
  const back = new Map(b.map((w) => [title(w), w]));
  for (const e of Object.values(j.entities ?? {})) {
    const enTitle = e.sitelinks?.enwiki?.title;
    const w = back.get(enTitle) ?? b.find((x) => low(x) === low(e.labels?.en?.value ?? ""));
    const desc = e.descriptions?.en?.value ?? "";
    const mt = e.sitelinks?.mtwiki?.title ?? e.labels?.mt?.value;
    if (w && mt && !NOT_A_THING.test(desc)) wikidata.set(w, { mt, desc });
  }
}

/* ---------- putting it together ---------- */
const rows = [["english", "rank", "coverage", "maltese", "sources", "gabra", "wiktionary", "wikidata", "wiki_articles", "leipzig", "in_dictionary", "verdict"].join("\t")];
const tally = {};
let withAny = 0;
for (const e of english) {
  const cands = new Map(); // Maltese word (lower case) -> { mt, gabra, wikt, wd }
  const add = (mt, src, note) => {
    const k = low(mt);
    if (!cands.has(k)) cands.set(k, { mt, gabra: "", wikt: "", wd: "" });
    const c = cands.get(k);
    c[src] = c[src] ? c[src] + "; " + note : note;
  };
  for (const g of gabra.get(e.word) ?? []) add(g.mt, "gabra", `${g.status} ${g.pos}: ${g.gloss}`);
  for (const t of wikt.get(e.word) ?? []) add(t.mt, "wikt", `${t.pos}${t.sense ? ": " + t.sense : ""}`);
  const wd = wikidata.get(e.word);
  if (wd) add(wd.mt, "wd", wd.desc.slice(0, 60));
  if (cands.size) withAny++;
  for (const c of cands.values()) {
    const n = ["gabra", "wikt", "wd"].filter((s) => c[s]).length;
    const u = used(c.mt);
    const isUsed = u.wiki >= 3 || u.leipzig >= 3;
    const verdict = /\s/.test(c.mt.trim()) ? "phrase" : n >= 2 && isUsed ? "two sources" : "one source";
    tally[verdict] = (tally[verdict] ?? 0) + 1;
    rows.push([e.word, e.rank, e.coverage, c.mt, n, c.gabra, c.wikt, c.wd, u.wiki, u.leipzig, inDict.get(low(c.mt)) ?? "", verdict].join("\t"));
  }
}
writeFileSync(join(outDir, "candidates.tsv"), rows.join("\n") + "\n");
console.log({ englishWithACandidate: withAny, ...tally });
