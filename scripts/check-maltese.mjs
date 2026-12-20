// Checks the spelling of Maltese text against Ġabra: lists every word that isn't a Ġabra form, with
// the nearest Ġabra spellings (a missing dot or bar on ċ ġ ħ ż, gh for għ, a typo). A list of words to
// look at, not a verdict: Ġabra lacks some common words and many inflected forms, and the check can't
// judge grammar, agreement or whether a phrase sounds natural. See docs/claude/maltese.md.
//
//   node scripts/check-maltese.mjs "Il-kelb tiegħi jħobb il-baħar"     check a sentence
//   node scripts/check-maltese.mjs lib/i18n/mt.ts                       check a file (in a .ts or .tsx
//                                                                       file, only its quoted strings)
//   echo "test" | node scripts/check-maltese.mjs -                      check stdin
//   node scripts/check-maltese.mjs --word ħobż                          what Ġabra says about a word
//   node scripts/check-maltese.mjs --build-index path/to/gabra         build the index (once; the folder
//                                                                       with lexemes.bson and wordforms.bson)
//
// The index (every Ġabra word form: 3.1 million spellings) is kept outside the project, in ~/.kelma/,
// so Google Drive doesn't sync it. Without it the check falls back to the Dizzjunarju's own words, which
// covers headwords and their main forms only, and says so. Loading the index takes about 15 seconds.
// Words Ġabra lacks that are right (common function words, the dictionary's labels) are listed in
// scripts/lib/maltese-allow.txt.
import { createWriteStream, existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const INDEX = join(homedir(), ".kelma", "gabra-forms.tsv");
const ALLOW = new URL("./lib/maltese-allow.txt", import.meta.url);
const lower = (s) => s.toLocaleLowerCase("mt");
/** In the index each form lists its entries as lemma|POS, with |unverified when Ġabra marks it pending. */
const unverifiedOnly = (ls) => ls.split(";").every((l) => l.endsWith("|unverified"));

/* ---------------- building the index ---------------- */

async function buildIndex(dir) {
  const { bsonDocs } = await import("./lib/bson.mjs");
  if (!existsSync(join(dir, "lexemes.bson")) || !existsSync(join(dir, "wordforms.bson"))) {
    console.error("Give the folder with lexemes.bson and wordforms.bson (the unpacked Ġabra dump).");
    process.exit(1);
  }
  const lex = new Map();
  for (const d of bsonDocs(join(dir, "lexemes.bson"))) {
    if (!d.lemma) continue;
    // Ġabra gives many function words (jekk, biex, dan) no part of speech: "-"
    lex.set(String(d._id), { lemma: d.lemma.trim(), pos: d.pos || "-", pending: !!d.pending, freq: d.norm_freq || 0 });
  }
  /** form -> Map(lemma|pos -> verified?) and the best frequency */
  const forms = new Map();
  const add = (form, l, verified) => {
    form = lower(form.trim());
    if (!/^[a-zàèìòùċġħż'-]+$/.test(form)) return;
    let e = forms.get(form);
    if (!e) forms.set(form, (e = { lemmas: new Map(), freq: 0 }));
    const k = `${l.lemma}|${l.pos}`;
    e.lemmas.set(k, e.lemmas.get(k) || verified);
    e.freq = Math.max(e.freq, l.freq);
  };
  for (const l of lex.values()) add(l.lemma, l, !l.pending);
  let n = 0;
  for (const w of bsonDocs(join(dir, "wordforms.bson"))) {
    const l = lex.get(String(w.lexeme_id));
    if (!l || !w.surface_form) continue;
    add(w.surface_form, l, !l.pending && !w.pending);
    if (++n % 1000000 === 0) console.error(`${n / 1e6}M word forms read`);
  }
  mkdirSync(join(homedir(), ".kelma"), { recursive: true });
  const out = createWriteStream(INDEX);
  out.write(`# Ġabra word forms, built ${new Date().toISOString().slice(0, 10)} from ${dir}\n`);
  for (const [form, e] of forms) {
    const ls = [...e.lemmas].slice(0, 4).map(([k, v]) => (v ? k : `${k}|unverified`));
    out.write(`${form}\t${ls.join(";")}\t${e.freq}\n`);
  }
  await new Promise((r) => out.end(r));
  console.log(`Index: ${forms.size} forms from ${n} Ġabra word forms -> ${INDEX}`);
}

/* ---------------- loading ---------------- */

function loadIndex() {
  const forms = new Map();
  if (existsSync(INDEX)) {
    for (const line of readFileSync(INDEX, "utf8").split("\n")) {
      if (!line || line[0] === "#") continue;
      const [form, ls, freq] = line.split("\t");
      forms.set(form, { ls, freq: +freq || 0 });
    }
    return { forms, full: true };
  }
  // fallback: the Dizzjunarju's headwords, their listed forms and its search forms
  const words = JSON.parse(readFileSync(new URL("../data/dizzjunarju/words.json", import.meta.url), "utf8"));
  for (const [w, pos, , , , , fs] of words) {
    forms.set(lower(w), { ls: `${w}|${pos}`, freq: 1 });
    for (const [, f] of fs || []) if (f && !forms.has(lower(f))) forms.set(lower(f), { ls: `${w}|${pos}`, freq: 1 });
  }
  const first = JSON.parse(readFileSync(new URL("../data/dizzjunarju/form-first.json", import.meta.url), "utf8"));
  for (const [f, w] of Object.entries(first)) if (!forms.has(lower(f))) forms.set(lower(f), { ls: `${w}|-`, freq: 1 });
  return { forms, full: false };
}

const allow = new Set(
  existsSync(ALLOW)
    ? readFileSync(ALLOW, "utf8")
        .split("\n")
        .map((l) => l.replace(/#.*/, "").trim())
        .filter(Boolean)
        .map(lower)
    : [],
);

/**
 * A form, allowing for what Ġabra leaves out: a verb Ġabra lists with j that is written with i (ikun,
 * irid: Ġabra has jkun, jrid) or the other way round, and the i written before two consonants at the
 * start of a word (istess, inqas, iskrin: Ġabra has stess, nqas, skrin), or dropped after a vowel.
 */
function find(w, forms) {
  const tries = [w, w.replace(/'$/, "")];
  if (/^i[^aeiouàèìòù]/.test(w)) tries.push("j" + w.slice(1), w.slice(1));
  if (/^j[^aeiouàèìòù]/.test(w)) tries.push("i" + w.slice(1));
  // and the other way: after a vowel the i is dropped (u mbagħad), where Ġabra lists imbagħad
  if (/^[^aeiouàèìòù][^aeiouàèìòù]/.test(w)) tries.push("i" + w);
  for (const t of tries) {
    const e = forms.get(t);
    if (e) return e;
  }
  return null;
}

/* ---------------- tokenising ---------------- */

const LETTER = "A-Za-zÀÈÌÒÙàèìòùĊċĠġĦħŻż";
/** the article and the prepositions joined to it: il-kelb, tal-kelb, għall-kelb, mill-kelb, bl-ilma */
const ARTICLE = /^(?:i?[lċdnrstxżz]|ta[lċdnrstxżz]|bi[lċdnrstxżz]|fi[lċdnrstxżz]|ma[lċdnrstxżz]|sa[lċdnrstxżz]|mi[lċdnrstxżz]{1,2}|għa[lċdnrstxżz]{1,2}|li[lċdnrstxżz]{1,2}|bl|fl|ġo[lċdnrstxżz])-/i;
/** a short word cut before a vowel and joined by an apostrophe: b'mod, f'dan, m'hemmx, x'inhu, t'isfel */
const PARTICLE = /^([bfmxstk])'(.+)$/i;

function words(text) {
  // template placeholders, URLs and markup are not words
  text = text
    .replace(/\$\{[^}]*\}/g, " ")
    .replace(/\{[^}]*\}/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[’‘]/g, "'");
  const re = new RegExp(`[${LETTER}]+(?:['-][${LETTER}]+)*'?`, "g");
  return [...text.matchAll(re)].map((m) => m[0]);
}

/**
 * The words in a token to look up: "tal-kelb" -> kelb, "b'mod" -> mod, "ta'" -> ta', and
 * "darb'oħra" -> darb' (a word that lost its last vowel: checked with each vowel put back) and oħra.
 */
function parts(tok) {
  let t = tok;
  const a = t.match(ARTICLE);
  if (a && t.length > a[0].length) t = t.slice(a[0].length);
  const p = t.match(PARTICLE);
  if (p && p[2].length > 1) t = p[2];
  const res = [];
  for (const piece of t.split("-")) {
    if (!piece) continue;
    const cut = piece.match(/^([^']+)'(.+)$/);
    if (cut) res.push({ elided: cut[1] }, cut[2]);
    else res.push(piece);
  }
  return res;
}

/* ---------------- suggestions ---------------- */

const plain = (s) =>
  lower(s)
    .replace(/għ/g, "gh")
    .replace(/ċ/g, "c")
    .replace(/ġ/g, "g")
    .replace(/ħ/g, "h")
    .replace(/ż/g, "z")
    .replace(/[àèìòù]/g, (c) => "aeiou"["àèìòù".indexOf(c)]);

let byPlain = null;
const suggested = new Map(); // word -> suggestions: checking many texts asks about the same words again
function suggest(word, forms) {
  if (!suggested.has(word)) suggested.set(word, suggestFresh(word, forms));
  return suggested.get(word);
}
function suggestFresh(word, forms) {
  if (!byPlain) {
    byPlain = new Map();
    // prefer a verified spelling, then the commoner one
    for (const [f, e] of forms) {
      const k = plain(f);
      const ok = !unverifiedOnly(e.ls);
      const cur = byPlain.get(k);
      if (!cur || (ok && !cur.ok) || (ok === cur.ok && e.freq > cur.freq)) byPlain.set(k, { f, freq: e.freq, ok });
    }
  }
  const out = new Set();
  // same letters, different dots, bars and għ: the most common slip
  const same = byPlain.get(plain(word));
  if (same && same.f !== lower(word)) out.add(same.f);
  // one letter off (a typo, a doubled letter), among forms of a similar length
  if (out.size === 0) {
    const w = plain(word);
    const cands = [];
    for (const [k, v] of byPlain) {
      if (Math.abs(k.length - w.length) > 1 || k[0] !== w[0]) continue;
      if (lev1(k, w)) cands.push(v);
    }
    cands.sort((a, b) => b.ok - a.ok || b.freq - a.freq);
    for (const c of cands.slice(0, 3)) out.add(c.f);
  }
  return [...out];
}
/** edit distance of at most 1 */
function lev1(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length)
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/* ---------------- checking ---------------- */

function textOf(arg) {
  if (arg === "-") return readFileSync(0, "utf8");
  if (existsSync(arg)) {
    const src = readFileSync(arg, "utf8");
    if (!/\.(tsx?|jsx?|mjs)$/.test(arg)) return src;
    // only what is inside double quotes or backticks, and not object keys or imports
    const strs = [];
    for (const m of src.matchAll(/(["`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
      const before = src.slice(Math.max(0, m.index - 12), m.index);
      if (/(import|from|require\()\s*$/.test(before)) continue;
      if (src[m.index + m[0].length] === ":") continue;
      strs.push(m[2].replace(/\\n/g, " ").replace(/\\(.)/g, "$1"));
    }
    return strs.join("\n");
  }
  return arg;
}

function check(text, forms, full) {
  const unknown = new Map();
  const unverified = new Map();
  const names = new Map();
  const count = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  let total = 0;
  for (const tok of words(text)) {
    for (const p of parts(tok)) {
      if (typeof p === "object") {
        // a word that lost its final vowel before an apostrophe: fine if any vowel restores a Ġabra word
        const w = lower(p.elided);
        if (/^[bfmxstk]$/.test(w) || allow.has(w + "'")) continue;
        total++;
        if (!["a", "i", "u", "e", "o"].some((v) => find(w + v, forms))) count(unknown, w + "'");
        continue;
      }
      if (p.length < 2 && !/^[uaie]$/i.test(p)) continue;
      total++;
      const w = lower(p);
      if (allow.has(w) || allow.has(w.replace(/'$/, ""))) continue;
      const e = find(w, forms);
      if (e) {
        if (full && unverifiedOnly(e.ls)) {
          // an unverified Ġabra spelling with a verified twin (same letters, other dots): a misspelling
          const twin = suggest(w, forms).filter((f) => !unverifiedOnly(forms.get(f).ls));
          if (twin.length && plain(twin[0]) === plain(w)) count(unknown, w);
          else unverified.set(w, e.ls);
        }
        continue;
      }
      if (/^[A-ZĊĠĦŻ]/.test(p)) count(names, p);
      else count(unknown, w);
    }
  }
  return { unknown, unverified, names, total };
}

/* ---------------- for other scripts ---------------- */

// scripts/build-word-pages.mjs checks Ġabra's example sentences with these. Loading the index once and
// passing its forms to check() is the way to check many texts.
export { INDEX, allow, check, find, loadIndex, lower, parts, plain, suggest, unverifiedOnly, words };

/* ---------------- the command line ---------------- */

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--build-index") {
    await buildIndex(args[1] || "");
    process.exit(0);
  }
  if (!args.length) {
    console.error('Usage: node scripts/check-maltese.mjs "text" | file | - | --word WORD | --build-index DIR');
    process.exit(1);
  }
  const { forms, full } = loadIndex();
  if (!full) console.log(`(No Ġabra index at ${INDEX}: checking against the Dizzjunarju only, which misses many forms.)\n`);

  if (args[0] === "--word") {
    for (const w of args.slice(1)) {
      const e = find(lower(w), forms);
      if (e)
        console.log(
          `${w}: ${e.ls
            .split(";")
            .map((l) => {
              const [lemma, pos, q] = l.split("|");
              return `form of ${lemma} (${pos === "-" ? "no part of speech" : pos})${q ? ", unverified in Ġabra" : ""}`;
            })
            .join("; ")}`,
        );
      else if (allow.has(lower(w))) console.log(`${w}: not in Ġabra, accepted by scripts/lib/maltese-allow.txt`);
      else {
        const s = suggest(w, forms);
        console.log(`${w}: not in Ġabra${s.length ? `. Did you mean: ${s.join(", ")}?` : "."}`);
      }
    }
    process.exit(0);
  }

  let bad = 0;
  for (const arg of args) {
    const { unknown, unverified, names, total } = check(textOf(arg), forms, full);
    const label = existsSync(arg) ? arg : arg === "-" ? "stdin" : "text";
    console.log(`${label}: ${total} words checked`);
    if (unknown.size) {
      console.log(`\nMisspelt or not in Ġabra (${unknown.size}):`);
      for (const [w, n] of [...unknown].sort()) {
        const s = w.endsWith("'") ? [] : suggest(w, forms);
        console.log(`  ${w}${n > 1 ? ` ×${n}` : ""}${s.length ? `  -> ${s.join(", ")}?` : ""}`);
      }
    }
    if (unverified.size) {
      console.log(`\nIn Ġabra but unverified there (${unverified.size}):`);
      console.log(`  ${[...unverified.keys()].sort().join(", ")}`);
    }
    if (names.size) console.log(`\nCapitalised, not in Ġabra (names or English?): ${[...names.keys()].sort().join(", ")}`);
    if (!unknown.size && !unverified.size) console.log("Every word is a verified Ġabra form.");
    bad += unknown.size;
    console.log("");
  }
  process.exit(bad ? 1 : 0);
}

// Run as a command (node scripts/check-maltese.mjs ...), not when imported.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
