// Weekly discovery, step 2: look each signal up, and research around the themes it shows.
//
//   node scripts/discovery/weekly-research.mjs <run-dir> [--days 28] [--per-seed 12] [--seed "a theme in English"]…
//
// Reads <run-dir>/signals.json (step 1). Needs the work folder (weekly-lib.mjs: WORK): the unpacked Ġabra
// dump and Wikipedia's word counts. Writes <run-dir>/research.json and a readable research.md:
//  - each new signal word with what Ġabra has (lemma or form, verified or pending, its meanings) and its
//    Wikipedia use;
//  - themes: one per signal with a meaning, and one per word added in the last --days days (from the
//    ledger), each with the Ġabra entries closest in meaning that the dictionary doesn't have yet.
//    Verified entries can be added with Ġabra's meaning; pending ones are leads only (their meanings
//    come from Ġabra's public suggestion form and are never used as a source). Found with the same
//    model as the dictionary's "related words" search (all-MiniLM-L6-v2); the vectors are cached in the
//    work folder.
// Choosing the batch from this is a judgement, made by Claude in the weekly run (see the guide).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bsonDocs } from "../lib/bson.mjs";
import { otherISpelling } from "./maltese-text.mjs";
import { ADDED, GABRA_DIR, lc, ledgerWords, loadDictionary, loadWiki, readLedger, WORK } from "./weekly-lib.mjs";

const args = process.argv.slice(2);
const dir = args[0];
const opt = (name, d) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : d);
const DAYS = opt("--days", 28);
const PER_SEED = opt("--per-seed", 12);
if (!dir || !existsSync(join(dir, "signals.json"))) {
  console.error("Usage: node scripts/discovery/weekly-research.mjs <run-dir>   (after weekly-signals.mjs)");
  process.exit(1);
}
if (!existsSync(join(GABRA_DIR, "lexemes.bson"))) {
  console.error(`No Ġabra dump in ${GABRA_DIR}. Unpack ~/Downloads/gabra_data_2026-06-01.tar.gz into ${join(WORK, "gabra")}.`);
  process.exit(1);
}

const signals = JSON.parse(readFileSync(join(dir, "signals.json"), "utf8")).filter((s) => !s.dropped);
const { inDict } = loadDictionary();
const ledger = readLedger();
const decided = ledgerWords(ledger);
const wiki = loadWiki();
const usage = (w) => {
  const r = wiki.get(w) ?? (otherISpelling(w) && wiki.get(otherISpelling(w)));
  return r ? { articles: r.articles, freq: r.freq, example: r.example, title: r.title } : { articles: 0, freq: 0 };
};

/* ---------- Ġabra ---------- */
const WORD = /^[a-zàèìòùċġħż][a-zàèìòùċġħż'-]*$/;
const lexemes = new Map();
const byLemma = new Map();
for (const d of bsonDocs(join(GABRA_DIR, "lexemes.bson"))) {
  if (!d.lemma) continue;
  const lex = {
    id: String(d._id),
    lemma: lc(d.lemma),
    pos: d.pos ?? "",
    status: d.pending ? "pending" : "verified",
    hypothetical: !!d.hypothetical,
    archaic: !!d.archaic,
    root: d.root?.radicals ?? "",
    sources: (d.sources ?? []).join(","),
    gloss: (d.glosses ?? []).map((g) => (g.gloss ?? "").trim()).filter(Boolean).join("; "),
  };
  lexemes.set(lex.id, lex);
  for (const k of [lex.lemma, otherISpelling(lex.lemma)].filter(Boolean)) byLemma.set(k, [...(byLemma.get(k) ?? []), lex]);
}
// Signal words that are a form of a Ġabra entry (one pass over 4.5 million forms, ~1 min).
const wanted = new Map();
for (const s of signals) for (const k of [s.word, otherISpelling(s.word)].filter(Boolean)) wanted.set(k, s.word);
const formOf = new Map();
if (wanted.size) {
  for (const f of bsonDocs(join(GABRA_DIR, "wordforms.bson"))) {
    const w = wanted.get(lc(f.surface_form ?? ""));
    if (!w) continue;
    const lex = lexemes.get(String(f.lexeme_id));
    if (lex && !formOf.get(w)?.some((x) => x.lemma === lex.lemma)) formOf.set(w, [...(formOf.get(w) ?? []), { lemma: lex.lemma, pos: lex.pos, status: f.pending ? "pending" : lex.status, inDict: inDict(lex.lemma) }]);
  }
}
const describe = (lex) => ({ lemma: lex.lemma, pos: lex.pos, status: lex.status, gloss: lex.gloss, sources: lex.sources, root: lex.root, archaic: lex.archaic });

const signalRows = signals.map((s) => ({
  ...s,
  gabra: (byLemma.get(s.word) ?? []).filter((l) => !l.hypothetical).map(describe),
  gabraFormOf: formOf.get(s.word) ?? [],
  usage: usage(s.word),
}));

/* ---------- the pool: Ġabra entries with a meaning that the dictionary doesn't have ---------- */
const pool = [...lexemes.values()].filter(
  (l) => l.gloss && !l.hypothetical && !["NOUN_PROP", "PROPN"].includes(l.pos) && WORD.test(l.lemma) && !inDict(l.lemma) && !decided.has(l.lemma),
);

/* ---------- meaning vectors ---------- */
const { pipeline } = await import("@huggingface/transformers").catch(() => {
  console.error("Missing @huggingface/transformers. Run: npm install --no-save @huggingface/transformers");
  process.exit(1);
});
const embed = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8" });
const DIM = 384;
const cachePath = join(WORK, "cache", "gloss-vectors.json");
mkdirSync(join(WORK, "cache"), { recursive: true });
const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};
const textOf = (l) => l.gloss.split(";").slice(0, 3).join(";");
const todo = [...new Set(pool.map(textOf))].filter((t) => !cache[t]);
for (let i = 0; i < todo.length; i += 64) {
  const r = await embed(todo.slice(i, i + 64), { pooling: "mean", normalize: true });
  for (let j = 0; j < Math.min(64, todo.length - i); j++) cache[todo[i + j]] = Array.from(r.data.slice(j * DIM, (j + 1) * DIM), (x) => Math.round(x * 1000));
  if (i % 1280 === 0) console.log(`meaning vectors: ${i} / ${todo.length}`);
}
if (todo.length) writeFileSync(cachePath, JSON.stringify(cache));
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / 1000;

/* ---------- themes ---------- */
const added = JSON.parse(readFileSync(ADDED, "utf8"));
const since = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 10);
const seeds = [];
for (const s of signalRows) {
  const text = s.description || s.gabra.find((g) => g.gloss)?.gloss;
  if (text) seeds.push({ from: `${s.source}: ${s.word}`, text });
}
for (const r of ledger) {
  if (r.decision !== "added" || r.date < since) continue;
  const a = added.find((x) => lc(x.word) === lc(r.word));
  const text = r.meaning ?? a?.meaning;
  if (text) seeds.push({ from: `added ${r.date}: ${r.word}`, text });
}
// themes Claude names for the run (--seed "traditional Maltese food"): wider than one word's meaning
args.forEach((a, i) => a === "--seed" && args[i + 1] && seeds.push({ from: "theme", text: args[i + 1] }));

/* ---------- his answers so far: what he added and what he skipped ---------- */
// Every lead is compared with the meanings of the batch words he added and skipped, and ranked up when
// it's closer to an added one, down when closer to a skipped one. Evidence, not a rule.
const vec = async (t) => Array.from((await embed([t], { pooling: "mean", normalize: true })).data, (x) => Math.round(x * 1000));
const answered = ledger.filter((r) => r.answer && ["added", "skipped", "form"].includes(r.decision));
const liked = [];
const disliked = [];
for (const r of answered) {
  const t = r.decision === "added" ? r.meaning ?? r.draft : r.draft;
  if (t) (r.decision === "skipped" ? disliked : liked).push({ word: r.word, v: await vec(t) });
}
const nearest = (v, list) => list.reduce((best, x) => {
  const s = dot(v, x.v) / 1000;
  return s > best.s ? { s: +s.toFixed(2), word: x.word } : best;
}, { s: 0, word: "" });
const LEARN = 0.25; // how much his past answers move a lead, against its closeness to the theme

const themes = [];
for (const seed of seeds) {
  const q = await vec(seed.text);
  const near = [];
  for (const l of pool) {
    const v = cache[textOf(l)];
    const score = dot(q, v) / 1000;
    if (score < 0.3) continue;
    const u = usage(l.lemma);
    // a pending entry is only a lead, and only worth one with real use
    if (l.status === "pending" && u.articles < 3) continue;
    const likeAdded = nearest(v, liked);
    const likeSkipped = nearest(v, disliked);
    const rank = score + LEARN * (likeAdded.s - likeSkipped.s);
    near.push({ ...describe(l), score: +score.toFixed(3), rank: +rank.toFixed(3), likeAdded, likeSkipped, ...u });
  }
  near.sort((a, b) => b.rank - a.rank);
  // the closest in meaning, and the closest of those people actually write (3+ Wikipedia articles)
  const closest = near.slice(0, PER_SEED);
  const inUse = near.filter((l) => l.articles >= 3 && !closest.includes(l)).slice(0, PER_SEED);
  themes.push({ ...seed, leads: [...closest, ...inUse] });
}

const result = { date: new Date().toISOString().slice(0, 10), pool: pool.length, signals: signalRows, themes };
writeFileSync(join(dir, "research.json"), JSON.stringify(result, null, 2) + "\n");

/* ---------- research.md, for reading ---------- */
const md = [`# Research ${result.date}`, "", `Pool: ${pool.length} Ġabra entries with a meaning that the dictionary and the ledger don't have.`, ""];

// What his answers so far say, to weigh when choosing the batch.
md.push("## His answers so far", "");
if (!answered.length) md.push("None yet.", "");
else {
  const rate = (rows) => `${rows.filter((r) => r.decision !== "skipped").length} of ${rows.length} kept`;
  const by = (label, key) => {
    const groups = new Map();
    for (const r of answered) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
    md.push(`- ${label}: ` + [...groups].map(([k, rows]) => `${k} ${rate(rows)}`).join("; "));
  };
  md.push(`${rate(answered)} (added or made a form), from ${new Set(answered.map((r) => r.source)).size} batch(es).`, "");
  by("Ġabra", (r) => r.gabra ?? "?");
  by("Wikipedia", (r) => (r.articles > 0 ? "in use" : "no articles"));
  by("Theme", (r) => String(r.why ?? "?").replace(/^Theme: /, "").replace(/ \(.*$/, "").replace(/;.*$/, ""));
  by("Diminutive", (r) => (/diminutive/i.test(r.draft ?? "") ? "diminutive" : "not diminutive"));
  md.push(`- Skipped: ${answered.filter((r) => r.decision === "skipped").map((r) => `${r.word} ("${r.draft}")`).join(", ") || "none"}`);
  const own = answered.filter((r) => r.theirs);
  if (own.length) md.push(`- His own meanings (what he adds that we missed): ${own.map((r) => `${r.word}: "${r.theirs}"`).join("; ")}`);
  md.push("", "Leads below are ranked by closeness to the theme, moved up when they're like a word he added (≈+) and down when like one he skipped (≈−).", "");
}
md.push("## Signals", "");
if (!signalRows.length) md.push("No new words from players this week.", "");
for (const s of signalRows) {
  md.push(`- **${s.word}** (${s.source}, ${s.count}×)${s.description ? `: "${s.description}"` : ""}`);
  for (const g of s.gabra) md.push(`  - Ġabra ${g.status} ${g.pos}: ${g.gloss || "(no meaning)"} [${g.sources}]`);
  for (const f of s.gabraFormOf) md.push(`  - a Ġabra form of ${f.lemma} (${f.pos}, ${f.status})${f.inDict ? ", in the dictionary" : ""}`);
  if (!s.gabra.length && !s.gabraFormOf.length) md.push("  - not in Ġabra");
  md.push(`  - Wikipedia: ${s.usage.articles} articles${s.usage.example ? ` — ${s.usage.example} *(${s.usage.title})*` : ""}`);
}
md.push("", "## Themes", "");
for (const t of themes) {
  md.push(`### ${t.from}: "${t.text}"`, "");
  for (const l of t.leads) {
    const like = [l.likeAdded.s >= 0.45 ? `≈+ ${l.likeAdded.word} ${l.likeAdded.s}` : "", l.likeSkipped.s >= 0.45 ? `≈− ${l.likeSkipped.word} ${l.likeSkipped.s}` : ""].filter(Boolean).join(", ");
    md.push(`- ${l.status === "verified" ? "✓" : "lead"} **${l.lemma}** ${l.pos}: ${l.gloss} — ${l.articles} articles, ${l.score}${like ? ` (${like})` : ""}`);
  }
  md.push("");
}
writeFileSync(join(dir, "research.md"), md.join("\n"));
console.log(`${signalRows.length} signals, ${themes.length} themes, ${themes.reduce((n, t) => n + t.leads.length, 0)} leads → ${join(dir, "research.md")}`);
