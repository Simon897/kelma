// Word discovery: is a word new to the dictionary, and is it really used? For the research agents and the
// main run, so everyone checks the same way. Reads only; writes nothing but its own index.
//
//   node --max-old-space-size=6000 scripts/discovery/check-words.mjs --build    (about a minute; after words.json changes)
//   node scripts/discovery/check-words.mjs word word ...                        or  --file <words.txt>
//   node scripts/discovery/check-words.mjs --en "bran, pillowcase"              dictionary entries with that English meaning
//
// One line per word: status | uses in news/web texts, EU texts, Wikipedia articles, share in small letters |
// Ġabra's entries | dictionary words spelt nearly the same. Status: NEW, IN (a headword), FORM of …, DECIDED (ledger).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { bsonDocs } from "../lib/bson.mjs";
import { GABRA_DIR, WORK, lc, loadDictionary, loadWiki, projectPath, readLedger } from "./weekly-lib.mjs";

const INDEX = join(WORK, "cache", "check-words.json");
const args = process.argv.slice(2);
const fold = (s) => s.replace(/ċ/g, "c").replace(/ġ/g, "g").replace(/ħ/g, "h").replace(/ż/g, "z").replace(/à/g, "a").replace(/è/g, "e").replace(/ì/g, "i").replace(/ò/g, "o").replace(/ù/g, "u").replace(/'/g, "").replace(/(.)\1/g, "$1").replace(/ie/g, "i");
const ARTICLE = /^(?:[a-zġħ]{0,4}[ilrnstdxzċż]-)(?=.{2})/;

if (args[0] === "--build") build();
else check();

function build() {
  const F = join(WORK, "freq");
  const use = new Map(); // word -> [web+news, eu, small-letter tokens, cased tokens]
  for (const [file, eu, cased] of [
    ["leipzig/mlt_news_2020_30K/mlt_news_2020_30K-words.txt", 0, 1], ["leipzig/mlt_newscrawl_2012_100K-words.txt", 0, 1],
    ["opus/MaCoCu_v2.freq.gz", 0, 1], ["opus/HPLT_v1.1.freq.gz", 0, 1], ["opus/ParaCrawl_v9.freq.gz", 0, 0],
    ["opus/QED_v2.0a.freq.gz", 0, 0], ["opus/DGT_v2019.freq.gz", 1, 0], ["opus/TildeMODEL_v2018.freq.gz", 1, 0],
  ]) {
    const raw = readFileSync(join(F, file));
    const opus = file.endsWith(".gz");
    for (const line of (opus ? gunzipSync(raw) : raw).toString("utf8").split("\n")) {
      const m = opus ? line.match(/^\s*(\d+)\s+(\S+)\s*$/) : line.match(/^\d+\t(\S+)\t(\d+)/);
      if (!m) continue;
      const w = (opus ? m[2] : m[1]).replace(ARTICLE, "");
      const n = +(opus ? m[1] : m[2]);
      const k = lc(w);
      if (!/^[abdefgġhħijklmnopqrstuvwxzżċàèìòù']{2,30}$/.test(k)) continue;
      const u = use.get(k) ?? [0, 0, 0, 0];
      u[eu] += n;
      if (cased) (u[3] += n), w[0] === w[0].toLowerCase() && (u[2] += n);
      use.set(k, u);
    }
  }
  for (const [w, u] of use) if (u[0] + u[1] < 2) use.delete(w);
  const wiki = {};
  for (const [w, r] of loadWiki()) if (/^[abdefgġhħijklmnopqrstuvwxzżċàèìòù']{2,30}$/.test(w)) wiki[w] = r.articles;
  const D = loadDictionary();
  const lem = {}, byId = new Map();
  for (const d of bsonDocs(join(GABRA_DIR, "lexemes.bson"))) {
    if (!d.lemma) continue;
    const l = lc(d.lemma);
    const st = d.hypothetical ? "hypothetical" : d.pending ? "pending" : "verified";
    (lem[l] ??= []).push(`${d.pos ?? "?"}${d.gender ? " " + d.gender : ""} ${st}: ${(d.glosses ?? []).map((g) => g.gloss).filter(Boolean).join("; ").slice(0, 90) || "(no meaning)"}`);
    if (!d.hypothetical) byId.set(String(d._id), [l, D.isHeadword(l), !!d.pending]);
  }
  const forms = {}; // spelling -> lemmas it is a Ġabra form of (dictionary words marked *)
  for (const f of bsonDocs(join(GABRA_DIR, "wordforms.bson"))) {
    const x = byId.get(String(f.lexeme_id));
    if (!x || !f.surface_form) continue;
    const s = lc(f.surface_form);
    if (s === x[0] || (!use.has(s) && !(s in wiki))) continue;
    const v = x[0] + (x[1] ? "*" : "") + (x[2] || f.pending ? "?" : "");
    const a = (forms[s] ??= []);
    if (a.length < 4 && !a.includes(v)) a.push(v);
  }
  mkdirSync(join(WORK, "cache"), { recursive: true });
  writeFileSync(INDEX, JSON.stringify({ use: Object.fromEntries(use), wiki, lem, forms }));
  console.log("index:", use.size, "words in use,", Object.keys(lem).length, "Ġabra lemmas,", Object.keys(forms).length, "forms");
}

function check() {
  const D = loadDictionary();
  if (args[0] === "--en") {
    for (const q of args.slice(1).join(" ").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)) {
      const re = new RegExp(`(^|[^a-z])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?([^a-z]|$)`, "i");
      const hits = D.words.filter((r) => re.test(r[2]));
      console.log(`${q}: ${hits.slice(0, 12).map((r) => `${r[0]} (${r[1]} ${r[2].slice(0, 50)})`).join(" / ") || "NOTHING"}${hits.length > 12 ? ` … ${hits.length} in all` : ""}`);
    }
    return;
  }
  if (!existsSync(INDEX)) throw new Error("No index yet: run with --build");
  const X = JSON.parse(readFileSync(INDEX, "utf8"));
  const led = new Map(readLedger().map((r) => [lc(r.word), r]));
  const list = args[0] === "--file" ? readFileSync(args[1], "utf8").split(/[\s,]+/) : args;
  const formRows = JSON.parse(readFileSync(projectPath("data/dizzjunarju/forms.json"), "utf8"));
  const formOf = new Map();
  D.words.forEach((r, i) => { for (const f of String(formRows[i]).split(" ")) if (f) (formOf.get(lc(f)) ?? formOf.set(lc(f), []).get(lc(f))).push(`${r[0]} "${r[2].slice(0, 30)}"`); });
  const heads = D.words.map((r) => [fold(lc(r[0])), r[0], r[2]]);
  const lev = (a, b, m) => {
    if (Math.abs(a.length - b.length) > m) return 9;
    let p = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const q = [i];
      for (let j = 1; j <= b.length; j++) q[j] = Math.min(q[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
      p = q;
    }
    return p[b.length];
  };
  for (const w of new Set(list.map(lc).filter(Boolean))) {
    const st = [];
    if (D.isHeadword(w)) st.push(`IN: ${D.words.filter((r) => lc(r[0]) === w).map((r) => `${r[1]} ${r[2].slice(0, 60)}`).join(" / ")}`);
    else if (D.inDict(w)) st.push(`FORM of ${(formOf.get(w) ?? ["?"]).slice(0, 3).join(", ")}`);
    if (led.has(w) && !st.length) st.push(`DECIDED: ${led.get(w).decision} ${led.get(w).note ?? ""}`);
    if (!st.length) st.push("NEW");
    const g = X.forms[w]?.filter((x) => x.includes("*"));
    if (g?.length && st[0] === "NEW") st.push(`Ġabra form of ${g.join(", ")}`);
    const u = X.use[w] ?? [0, 0, 0, 0];
    const m = w.length >= 7 ? 2 : 1;
    const f = fold(w);
    const near = heads.filter(([h, o]) => lc(o) !== w && lev(h, f, m) <= m).slice(0, 6).map(([, o, g]) => `${o}=${g.slice(0, 24)}`);
    console.log(`${w} | ${st.join("; ")} | web ${u[0]}, EU ${u[1]}, wiki ${X.wiki[w] ?? 0}, small ${u[3] ? Math.round((100 * u[2]) / u[3]) + "%" : "?"} | Ġabra: ${X.lem[w]?.slice(0, 3).join(" // ") ?? "-"} | near: ${near.join(", ") || "-"}`);
  }
}
