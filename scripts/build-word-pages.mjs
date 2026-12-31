// The extras on the dictionary's word pages that only the Ġabra dump has (docs/claude/dizzjunarju.md,
// "Word pages (live)"): example sentences, the forms Ġabra labels, "verbal noun of", and a verb's
// table. Everything is Ġabra's text (CC BY 4.0), copied, never written by us; this script only decides what
// is safe to show.
//   node scripts/build-word-pages.mjs path/to/gabra        (the folder with lexemes.bson and wordforms.bson)
// Unpack the dump (~/Downloads/gabra_data_2026-06-01.tar.gz) into a temporary folder, not the project. The
// examples are checked with Ġabra's word forms (~/.kelma/gabra-forms.tsv; see docs/claude/maltese.md).
// Writes data/dizzjunarju/word-pages.json:
//   { v: 1, source, words: { <slug>: { ex?, fm?, vn?, vb? } } }
//   ex  [[meaning index, sentence]]   the index counts the book's meanings (split on ";"), from 0
//   fm  [[form, Ġabra's label]]       labels for the search's forms of the word (pl mf, sg f, coll …)
//   vn  slug                          the verb this word is the verbal noun of (that slug has vb)
//   vb  { perf, impf, imp: [[who, form]] }   who: p1 sg, p2 sg, p3 sg m, p3 sg f, p1 pl, p2 pl, p3 pl
// and data/discovery/word-page-examples-review-<date>.csv, the examples left for the user to rule on.
// The user's rulings, and Claude's reading of each sentence, are in data/source/word-page-examples.json.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { bsonDocs } from "./lib/bson.mjs";
import { fixGloss } from "./fix-gloss-typos.mjs";
import { check, loadIndex, lower, parts, plain, unverifiedOnly, words as tokens } from "./check-maltese.mjs";

/* ---------- the site's spellings in quoted sentences ---------- */
// The user, 2026-12-20: Ġabra's example sentences take the site's spellings (docs/claude/maltese.md,
// corrections log of 2026-12-09): the user's preferred spelling over Ġabra's variant (anke → anki,
// ġieb → ġab, turnavit → tornavit, paġama → piġama), and months as ordinary words, in small letters
// (f'Mejju → f'mejju), except where a sentence starts with one. Only these whole words change.
export const SITE_SPELLINGS = { anke: "anki", ġieb: "ġab", turnavit: "tornavit", paġama: "piġama" };
export const MONTHS = ["jannar", "frar", "marzu", "april", "mejju", "ġunju", "lulju", "awwissu", "settembru", "ottubru", "novembru", "diċembru"];
const capital = (w) => w[0].toLocaleUpperCase("mt") + w.slice(1);
/** A sentence with the site's spellings. */
export function siteSpelling(text) {
  return text.replace(/\p{L}+/gu, (w, at) => {
    const before = text.slice(0, at), after = text[at + w.length] ?? "";
    // part of a longer word (an apostrophe or hyphen ties it: ma'Settembru is not split here)
    if (/[\p{L}\p{M}]$/u.test(before) || /\p{L}/u.test(after)) return w;
    const low = w.toLocaleLowerCase("mt");
    if (SITE_SPELLINGS[low] !== undefined && (w === low || w === capital(low))) return w === low ? SITE_SPELLINGS[low] : capital(SITE_SPELLINGS[low]);
    const starts = !/\S/.test(before.replace(/[\s"“‘'(]+$/u, "")) || /[.!?:]\s*[\s"“‘'(]*$/u.test(before);
    if (MONTHS.includes(low) && w === capital(low) && !starts) return low;
    return w;
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain && process.argv[2] === "--site-spelling") {
  // node scripts/build-word-pages.mjs --site-spelling: the same, applied to the file already built (no dump needed)
  const url = new URL("../data/dizzjunarju/word-pages.json", import.meta.url);
  const file = JSON.parse(readFileSync(url, "utf8"));
  let n = 0;
  for (const [slug, x] of Object.entries(file.words))
    for (const ex of x.ex ?? []) {
      const after = siteSpelling(ex[1]);
      if (after !== ex[1]) console.log(`${slug}\t${ex[1]}\t${after}`), (ex[1] = after), n++;
    }
  writeFileSync(url, JSON.stringify(file) + "\n");
  console.error(`${n} sentences changed`);
} else if (isMain) await main();

async function main() {
  const dir = process.argv[2];
  if (!dir || !existsSync(join(dir, "lexemes.bson")) || !existsSync(join(dir, "wordforms.bson")))
    throw new Error("Usage: node scripts/build-word-pages.mjs path/to/gabra (the folder with lexemes.bson and wordforms.bson)");

  const data = (p) => new URL(`../data/${p}`, import.meta.url);
  const readJson = (p) => JSON.parse(readFileSync(data(p), "utf8"));
  const tidy = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
  const glossKey = (s) => tidy(s).toLowerCase();
  /** Ġabra's senses with the typo list applied to them joined, as the dictionary's build does (a fix can span two). */
  const fixedSenses = (list) => {
    const joined = fixGloss(list.join("; ")).split("; ");
    return joined.length === list.length ? joined : list.map(fixGloss);
  };
  const stats = {};
  const count = (k, n = 1) => (stats[k] = (stats[k] ?? 0) + n);
  /** --unchecked-verbs FILE: write to FILE instead, with the vowel-final verbs' tables Wiktionary hasn't confirmed
   *  kept, for comparing them with Wiktionary. Never the site's file. */
  const uncheckedFile = process.argv.includes("--unchecked-verbs") ? process.argv[process.argv.indexOf("--unchecked-verbs") + 1] : null;
  /** --report FILE: every decision, one per line (what, entry, detail), for checking by hand. */
  const reportFile = process.argv.includes("--report") ? process.argv[process.argv.indexOf("--report") + 1] : null;
  const report = [];
  const note = (what, e, detail = "") => reportFile && report.push([what, e?.slug ?? e ?? "", detail].join("\t"));

  /* ---------- Ġabra's sentences as text ---------- */

  /** Ġabra's examples are tokenised ("tal- ktieb ."): put them back as written (ta’ keeps its space). */
  function detokenise(s) {
    return s
      .replace(/([A-Za-zĠġĦħŻżĊċ]+-) /g, "$1") // il- kantant → il-kantant
      .replace(/\b([bfms]|[BFMS])['’] /g, "$1’") // b’ kitba → b’kitba
      .replace(/ ([.,;:!?])/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }
  /** Every word of a text as the checker reads it, lower case, with and without the article (tal-kelb: kelb). */
  function lookups(text) {
    return tokens(text).flatMap((t) => [lower(t), ...parts(t).filter((p) => typeof p === "string").map(lower)]);
  }

  /* ---------- the book ---------- */

  const bookRows = readJson("dizzjunarju/words.json");
  const searchForms = readJson("dizzjunarju/forms.json");
  /** Entries written by hand (no verified Ġabra entry behind them): never matched to Ġabra by elimination. */
  const byHand = new Set([
    ...readJson("source/dizzjunarju-added.json").filter((a) => a.from !== "gabra").map((a) => lower(a.word)),
    ...readJson("source/dizzjunarju-review.json").filter((r) => r.do === "add").map((r) => lower(r.entry.word)),
  ]);
  const book = bookRows.map((r, i) => {
    const meanings = r[2].split(";").map((s) => s.trim()).filter(Boolean); // as the page splits them
    return {
      i,
      w: r[0],
      label: r[1],
      hn: r[5],
      slug: r[5] ? `${r[0]}-${r[5]}` : r[0], // lib/word-href.ts
      meanings,
      keys: meanings.map((m) => m.toLowerCase()),
      forms: new Set([lower(r[0]), ...(searchForms[i] ? searchForms[i].split(" ") : []), ...(r[6] ?? []).flatMap(([, f]) => f.split(", "))].map(lower)),
      lexemes: [],
    };
  });
  const bySpelling = new Map();
  for (const e of book) bySpelling.set(lower(e.w), [...(bySpelling.get(lower(e.w)) ?? []), e]);

  /** Ġabra's parts of speech each book label can stand for (the labels come from scripts/build-dizzjunarju.mjs). */
  const LABEL_POS = { "v.": ["VERB"], "aġġ.": ["ADJ"], "avv.": ["ADV"], "num.": ["NUM"], "pron.": ["PRON"], "prep.": ["ADP"], "konġ.": ["CONJ"], "interj.": ["INTJ"] };
  const UNLABELLED = [undefined, "DET", "X", "PART", "AUX", "SCONJ", "INTJ"]; // no label in the book
  const fits = (e, pos) => (e.label.startsWith("n.") ? pos === "NOUN" : (LABEL_POS[e.label] ?? UNLABELLED).includes(pos));

  /* ---------- Ġabra's entries ---------- */

  const startsDouble = (w) => {
    const c = [...lower(w)];
    return c.length > 2 && c[0] === c[1] && !"aeiou".includes(c[0]);
  };
  const lexById = new Map();
  const verbsByRoot = new Map();
  const verbsByLemma = new Map();
  for (const d of bsonDocs(join(dir, "lexemes.bson"))) {
    if (!d.lemma) continue;
    const l = {
      id: String(d._id),
      lemma: d.lemma.trim(),
      pos: d.pos ?? undefined,
      ok: !d.pending && !d.hypothetical,
      root: d.root?.radicals ? `${d.root.radicals}|${d.root.variant ?? ""}` : null,
      vn: d.form === "verbalnoun" || d.verbalnoun === true,
      headword: d.headword?.pos === "VERB" ? d.headword.lemma : null,
      phonetic: d.phonetic ?? null,
      glosses: (d.glosses ?? []).map((g, i, all) => ({ key: glossKey(fixedSenses(all.map((x) => tidy(x.gloss)))[i]), examples: (g.examples ?? []).map((x) => x.example).filter(Boolean) })),
    };
    lexById.set(l.id, l);
    if (l.ok && l.pos === "VERB") {
      if (l.root) verbsByRoot.set(l.root, [...(verbsByRoot.get(l.root) ?? []), l]);
      verbsByLemma.set(lower(l.lemma), [...(verbsByLemma.get(lower(l.lemma)) ?? []), l]);
    }
  }

  /* ---------- which Ġabra entries are which book entry ---------- */
  // A Ġabra entry goes with a book entry when the spelling is the same (Ġabra writes ssikka where the book
  // writes issikka), the part of speech fits, and it shares one of the entry's meanings with that entry
  // alone. An entry whose meanings were changed by hand shares none: it takes Ġabra's entry only when that
  // is the one verified Ġabra entry of its spelling and part of speech, and no other book entry could take it.

  const candidates = new Map(); // spelling -> verified Ġabra entries
  for (const l of lexById.values()) {
    if (!l.ok) continue;
    for (const k of [lower(l.lemma), ...(startsDouble(l.lemma) ? ["i" + lower(l.lemma)] : [])])
      if (bySpelling.has(k)) candidates.set(k, [...(candidates.get(k) ?? []), l]);
  }
  const shares = (e, l) => l.glosses.some((g) => g.key && e.keys.includes(g.key));
  const owner = new Map(); // lexeme id -> book entry
  for (const [k, group] of bySpelling) {
    const cands = candidates.get(k) ?? [];
    for (const l of cands) {
      const takers = group.filter((e) => fits(e, l.pos) && shares(e, l));
      if (takers.length === 1) {
        takers[0].lexemes.push(l);
        owner.set(l.id, takers[0]);
        count("Ġabra entries matched by a shared meaning");
      } else if (takers.length > 1) count("Ġabra entries left out: they share a meaning with two book entries spelt the same");
    }
    for (const e of group) {
      if (e.lexemes.length) continue;
      const fit = cands.filter((l) => fits(e, l.pos));
      if (!fit.length) {
        count(byHand.has(k) ? "book entries with no Ġabra entry: written by hand" : "book entries with no verified Ġabra entry of their spelling and part of speech");
        continue;
      }
      const others = group.filter((x) => x !== e && fits(x, fit[0].pos));
      if (fit.length === 1 && !owner.has(fit[0].id) && !others.length && !byHand.has(k)) {
        e.lexemes.push(fit[0]);
        owner.set(fit[0].id, e);
        e.byElimination = true;
        count("book entries matched as the only Ġabra entry of their spelling and part of speech (meaning changed by hand)");
      } else count("book entries left without Ġabra data: no shared meaning and more than one possible Ġabra entry");
    }
  }
  count("book entries with Ġabra data", book.filter((e) => e.lexemes.length).length);

  /* ---------- Ġabra's word forms ---------- */

  const PERSONS = ["p1 sg", "p2 sg", "p3 sg m", "p3 sg f", "p1 pl", "p2 pl", "p3 pl"];
  const CELLS = { perf: PERSONS, impf: PERSONS, imp: ["p2 sg", "p2 pl"] };
  /** The subject as the table labels it: gender only for "he" and "she" (Ġabra sometimes adds "mf" to the rest). */
  function who(s) {
    if (!s?.person || !s.number) return null;
    return s.person === "p3" && s.number === "sg" ? (s.gender === "m" || s.gender === "f" ? `p3 sg ${s.gender}` : null) : `${s.person} ${s.number}`;
  }
  const tables = new Map(); // verb lexeme id -> { perf: Map(who -> Set(form)), … }
  const labelled = new Map(); // lexeme id -> Map(form -> label)
  const FORM = /^[a-zċġħżàèìòù'-]{2,}$/;
  for (const e of book)
    for (const l of e.lexemes) {
      if (l.pos === "VERB" && e.label === "v.") tables.set(l.id, { perf: new Map(), impf: new Map(), imp: new Map() });
      else labelled.set(l.id, new Map());
    }
  // Ġabra's example sentences for the book's entries; the words in them, to find which are forms of the entry
  const raw = []; // { e, meaning, text }
  for (const e of book)
    for (const l of e.lexemes)
      for (const g of l.glosses) for (const x of g.examples) raw.push({ e, l, gloss: g.key, text: detokenise(x) });
  const inExamples = new Set(raw.flatMap(({ text }) => lookups(text)));
  const exampleForms = new Map(); // lexeme id -> its forms (any, pending too) that occur in an example
  let formsRead = 0;
  for (const w of bsonDocs(join(dir, "wordforms.bson"))) {
    if (++formsRead % 1e6 === 0) console.error(`${formsRead / 1e6}M word forms read`);
    const id = String(w.lexeme_id);
    if (w.surface_form && owner.has(id) && inExamples.has(lower(w.surface_form.trim()))) exampleForms.set(id, (exampleForms.get(id) ?? new Set()).add(lower(w.surface_form.trim())));
    const t = tables.get(id);
    const m = labelled.get(id);
    if (!t && !m) continue;
    // only what Ġabra verified: never pending forms, nor negatives, object or possessive endings
    if (w.pending || w.polarity === "neg" || w.dir_obj || w.ind_obj || w.possessor || !w.surface_form) continue;
    const form = lower(w.surface_form.trim());
    if (!FORM.test(form)) continue;
    if (t) {
      const k = who(w.subject);
      if (t[w.aspect] && k && CELLS[w.aspect].includes(k)) t[w.aspect].set(k, (t[w.aspect].get(k) ?? new Set()).add(form));
    } else if (!m.has(form)) {
      // a label needs Ġabra's number: some forms have only a gender (għaqdiet "f", a plural)
      if (w.number) m.set(form, [w.number, w.gender].filter(Boolean).join(" "));
    }
  }

  /* ---------- verb tables ---------- */
  // A table only when every cell has exactly one verified form and the "he" of the past is the headword.
  // A form that starts with a doubled consonant gets its i, as the book's headwords do (the user,
  // 2026-11-23: issikka, not ssikka): Ġabra writes ssir, rrid, ddur where Maltese text writes issir, irrid, iddur.
  const withI = (f) => (startsDouble(f) ? "i" + f : f);
  const RULINGS_FILE = "source/word-page-examples.json";
  const vbOf = new Map(); // book entry -> table
  /**
   * Ġabra's verb forms are mostly generated, and compared with Wiktionary's tables (2026-12-20) about a third of
   * the verbs differ somewhere: jibdi for jibda, għaddit for għaddejt, urejna for urew, aiqa' for ilqa'. So a
   * table goes on only for a verb Claude compared cell by cell with Wiktionary and found the same, or different
   * only by the i the book adds (issemmi for ssemmi): "verbsConfirmed" in data/source/word-page-examples.json, as book slugs.
   */
  const VERBS_CONFIRMED = new Set(existsSync(data(RULINGS_FILE)) ? readJson(RULINGS_FILE).verbsConfirmed ?? [] : []);
  /** Wiktionary's tables, for verbs where Ġabra's is wrong or incomplete (the user, 2026-12-24): used as they are. */
  const VERB_TABLES = readJson("source/verb-tables.json").tables;
  /** Tables worked out from similar verbs and found in real texts (the user, 2026-12-26): 16 forms each, in the order of CELLS; a/b is one form spelt two ways. */
  const BUILT_TABLES = readJson("source/verb-tables-built.json").tables;
  const builtTable = (forms) => {
    const list = forms.split(" ");
    return Object.fromEntries(Object.entries(CELLS).map(([aspect, cells]) => [aspect, cells.map((k) => [k, list.shift().replace("/", " / ")])]));
  };
  /** Verbs that don't fit the 16 forms: only the tenses they have, each for its persons in order (kelli, għandi, se jkolli). */
  const OWN_TABLES = readJson("source/verb-tables-built.json").own;
  const ownTable = (t) => Object.fromEntries(Object.entries(t).map(([aspect, forms]) => [aspect, (CELLS[aspect] ?? CELLS.perf).map((k, n) => [k, forms[n]])]));
  /** One Ġabra verb's table for an entry, or why there is none. */
  function tableFor(e, t) {
    const out = {};
    for (const [aspect, cells] of Object.entries(CELLS)) {
      out[aspect] = [];
      for (const k of cells) {
        const f = [...(t[aspect].get(k) ?? [])];
        if (f.length !== 1) return { why: f.length ? "a cell has more than one verified form" : "a cell has no verified form" };
        out[aspect].push([k, withI(f[0])]);
      }
    }
    if (out.perf[2][1] !== lower(e.w)) return { why: "the past 'he' form is not the headword" };
    if (!VERBS_CONFIRMED.has(e.slug) && !uncheckedFile) return { why: "not confirmed against Wiktionary's table" };
    return { out };
  }
  const shown = (t) => Object.values(t).map((m) => [...m].map(([k, f]) => `${k}=${[...f].join("/")}`).join(" ")).join(" | ");
  for (const e of book) {
    if (e.label !== "v.") continue;
    if (VERB_TABLES[e.slug]) {
      count("verb tables from Wiktionary"), vbOf.set(e, VERB_TABLES[e.slug].vb);
      continue;
    }
    if (OWN_TABLES[e.slug]) {
      count("verb tables of their own shape"), vbOf.set(e, ownTable(OWN_TABLES[e.slug]));
      continue;
    }
    if (BUILT_TABLES[e.slug]) {
      count("verb tables worked out from similar verbs"), vbOf.set(e, builtTable(BUILT_TABLES[e.slug]));
      continue;
    }
    const verbs = e.lexemes.filter((l) => tables.has(l.id));
    if (!verbs.length) continue;
    // Ġabra sometimes has the same verb twice (ipprova and pprova, both "to try"): one table only if all agree.
    const made = verbs.map((l) => tableFor(e, tables.get(l.id)));
    let why = made.find((m) => m.why)?.why;
    if (!why && new Set(made.map((m) => JSON.stringify(m.out))).size > 1) why = "two Ġabra verbs match the entry, with different forms";
    if (why) count(`verb tables left out: ${why}`), note("no table", e, `${why}: ${verbs.map((l) => shown(tables.get(l.id))).join(" || ")}`);
    else {
      if (verbs.length > 1) count("verb tables from two Ġabra verbs with the same forms");
      vbOf.set(e, made[0].out);
    }
  }
  count("verb tables", vbOf.size);

  /* ---------- verbal nouns ---------- */
  // Ġabra marks the verbal nouns but not which verb each belongs to (a few say it: headword). Its verb is
  // the one verified Ġabra verb of the same root (or the headword it names), and it must have a table here.
  const entryOfLexeme = (l) => owner.get(l.id);
  const vnOf = new Map();
  /** Verbal nouns whose real verb is another of the root: tismir "darkening" is from sammar, not smar "to get dark";
   *  newħ is the simple verb's, not newwaħ's (tinwiħ is). */
  const OTHER_VERB = new Set(["tismir-1", "newħ"]);
  for (const e of book) {
    if (e.label === "v.") continue;
    const vns = e.lexemes.filter((l) => l.vn);
    if (!vns.length || OTHER_VERB.has(e.slug)) continue;
    const verbs = new Set();
    const seen = [];
    for (const l of vns) {
      const list = l.headword ? (verbsByLemma.get(lower(l.headword)) ?? []).filter((v) => !l.root || v.root === l.root) : l.root ? (verbsByRoot.get(l.root) ?? []) : [];
      seen.push(...list);
      if (list.length === 1) verbs.add(list[0]);
      else verbs.add(null);
    }
    const [v] = verbs;
    const detail = `${vns.map((l) => l.glosses.map((g) => g.key).join("; ")).join(" | ")} <- ${seen.map((x) => `${x.lemma} (${x.glosses.map((g) => g.key).join("; ")})`).join(", ")}`;
    if (verbs.size !== 1 || !v) {
      count("verbal nouns left unlinked: Ġabra's root has more than one verb, or none");
      note("vn unlinked", e, detail);
      continue;
    }
    const target = entryOfLexeme(v);
    if (!target) count("verbal nouns left unlinked: the verb is not in the book");
    else if (!vbOf.has(target)) count("verbal nouns left unlinked: the verb has no table");
    else if (BUILT_TABLES[target.slug]) count("verbal nouns left unlinked: the verb's table is new, and nobody has read these links yet");
    else vnOf.set(e, target.slug), note("vn", e, detail);
  }
  count("verbal nouns linked", vnOf.size);

  /* ---------- forms ---------- */
  const fmOf = new Map();
  for (const e of book) {
    if (vbOf.has(e) || e.label === "v.") continue;
    const out = [];
    const seen = new Set([lower(e.w)]);
    for (const l of e.lexemes)
      for (const [form, label] of labelled.get(l.id) ?? []) {
        // only forms the page shows (the search's), and no duals: most of Ġabra's are built by rule
        if (seen.has(form) || !e.forms.has(form) || label.startsWith("dl")) continue;
        seen.add(form);
        out.push([form, label]);
      }
    if (out.length) fmOf.set(e, out);
  }
  count("entries with labelled forms", fmOf.size);

  /* ---------- examples ---------- */
  // The user asked Claude to proofread Ġabra's examples itself and pass on only the ones it can't settle
  // (2026-12-19). An example goes on a page only if it passes all of these:
  //   (a) spelling: every word is a Ġabra form (scripts/check-maltese.mjs), or one accepted below with evidence;
  //   (b) shape: a whole sentence of 5 to 25 words, no digits, at most two names, no quotes or brackets, and
  //       the entry's word (or one of its forms) is in it;
  //   (c) meaning: Ġabra gives it under a meaning the book has (it shows on that meaning);
  //   (d) reading: Claude read it and found it natural and suitable (data/source/word-page-examples.json,
  //       "read"; what it left out is in "readOut", with why).
  // The user's rulings in the same file win: "approved" sentences go on (if (b) and (c) hold), "rejected" never.
  // Examples that fail only for a word Claude couldn't settle go to the review list for the user.

  const RULINGS = RULINGS_FILE;
  const rulings = existsSync(data(RULINGS)) ? readJson(RULINGS) : { approved: [], rejected: [], read: [], readOut: [] };
  const approved = new Set(rulings.approved);
  const rejected = new Set(rulings.rejected);
  const readOk = new Set(rulings.read ?? []);
  const readOut = new Map((rulings.readOut ?? []).map(([s, why]) => [s, why]));
  /** Words Ġabra lacks that Wiktionary has as Maltese, in the same spelling, and doesn't call a misspelling,
   *  nonstandard, obsolete or archaic (checked by Claude, 2026-12-20; see docs/claude/history/2026-12-22-dizzjunarju.md). */
  const wiktionary = new Set(rulings.wiktionary ?? []);

  /**
   * Prepositions with a pronoun ending, which Ġabra doesn't list: the forms in Wiktionary's tables for each
   * (en.wiktionary.org, read 2026-12-20; "wara" with its rarer forms, "bejn" with both sets). Only forms
   * found there: warajh, for one, is in neither of wara's tables, so it is not here.
   */
  const PREPOSITION_FORMS = new Set(
    `fuqi fuqek fuqu fuqha fuqna fuqkom fuqhom miegħi miegħek miegħu magħha magħna magħkom magħhom
    għalija għalik għalih għaliha għalina għalikom għalihom lili lilek lilu lilha lilna lilkom lilhom
    minni minnek minnu minnha minna minnkom minnhom waraji warajek waraju warajha warajna warajkom warajhom
    wrajja wrajk wrajh wrajha wrajna wrajkom wrajhom quddiemi quddiemek quddiemu quddiemha quddiemna quddiemkom
    quddiemhom taħti taħtek taħtu taħtha taħtna taħtkom taħthom bejni bejnek bejnu bejnha bejnna bejnkom bejnhom
    bejnieti bejnietek bejnietu bejnietha bejnietna bejnietkom bejniethom ħdejja ħdejk ħdejh ħdejha ħdejna ħdejkom
    ħdejhom lejja lejk lejh lejha lejna lejkom lejhom fosti fostok fostu fostha fostna fostkom fosthom maġenbi
    maġenbek maġenbu maġenbha maġenbna maġenbkom maġenbhom madwari madwarek madwaru madwarha madwarna madwarkom
    madwarhom qabli qablek qablu qabilha qabilna qabilkom qabilhom bħali bħalek bħalu bħalha bħalna bħalkom
    bħalhom kontrija kontrik kontrih kontriha kontrina kontrikom kontrihom bija bik bih biha bina bikom bihom
    fija fik fih fiha fina fikom fihom`.split(/\s+/),
  );
  const { forms: index } = loadIndex();
  /** A verified Ġabra noun form, exactly as spelt. */
  const isNoun = (s) => s.length > 1 && (index.get(s)?.ls ?? "").split(";").some((l) => l.split("|")[1] === "NOUN" && !l.endsWith("|unverified"));
  /**
   * A noun with a possessive ending (rasu, ommi, wiċċha, idejh, ħajjitha is not covered): a verified Ġabra noun
   * with -i, -ek, -u, -ha, -na, -kom, -hom after a consonant (a feminine -a turns to -t: tifsira, tifsirtha),
   * or -ja, -k, -h, -ha, -na, -kom, -hom after a vowel or a dual's -ej(n) (idejn, idejh).
   */
  function possessive(w) {
    for (const s of ["hom", "kom", "ha", "na", "ek", "i", "u"]) {
      if (!w.endsWith(s)) continue;
      const stem = w.slice(0, -s.length);
      if (/[aeiou]$/.test(stem)) continue;
      if (isNoun(stem)) return stem;
      if (stem.endsWith("t") && isNoun(stem.slice(0, -1) + "a")) return stem.slice(0, -1) + "a";
    }
    for (const s of ["hom", "kom", "ha", "na", "ja", "k", "h"]) {
      if (!w.endsWith(s)) continue;
      const stem = w.slice(0, -s.length);
      if (/[aeiou]$/.test(stem) && isNoun(stem)) return stem;
      if (/[ae]j$/.test(stem) && isNoun(stem + "n")) return stem + "n";
    }
    return null;
  }
  /** The same letters as a verified Ġabra form, with other dots or bars (rasu, rażu): a misspelling, whatever else says. */
  const verifiedPlain = new Map();
  for (const [f, e] of index) if (!unverifiedOnly(e.ls)) verifiedPlain.set(plain(f), f);
  const dotTwin = (w) => verifiedPlain.has(plain(w)) && verifiedPlain.get(plain(w)) !== w;
  /** Why a word the checker doesn't know is right, or null. */
  function accepted(w) {
    if (w.endsWith("'") || dotTwin(w)) return null;
    if (PREPOSITION_FORMS.has(w)) return "a preposition with a pronoun ending (Wiktionary)";
    const stem = possessive(w);
    if (stem) return `the noun ${stem} with a possessive ending`;
    if (wiktionary.has(w)) return "a Maltese word in Wiktionary, in this spelling";
    return null;
  }
  const acceptedWords = new Map(); // word -> why, for the report
  /** The words the check can't settle (none: the spelling passes). A capitalised word inside a sentence is a name. */
  function spellingLeft(text) {
    const r = check(text, index, true);
    const starts = new Set(lookups(words(text).filter((t, i, a) => i === 0 || /[.!?:]$/.test(a[i - 1])).join(" ")));
    const left = [];
    for (const w of [...r.unknown.keys(), ...[...r.names.keys()].map(lower).filter((n) => starts.has(n))]) {
      // 'il ('il quddiem, 'il bogħod): the checker splits off the apostrophe and sees "il"
      const why = w === "il" && /(^|\s)['‘’]il\s/u.test(text) ? "'il, as in 'il quddiem" : accepted(w);
      if (why) acceptedWords.set(w, why);
      else left.push(w);
    }
    return left;
  }
  const words = (text) => text.split(/\s+/).filter((t) => /\p{L}/u.test(t));
  /** Capitalised words that don't start a sentence. */
  const names = (text) => words(text).filter((t, i, a) => i > 0 && /^\p{Lu}/u.test(t) && !/[.!?:]$/.test(a[i - 1])).length;
  /** (b), but for the word being in it: the reason it fails, or null. */
  function shape(text) {
    if (/\d/.test(text)) return "has numbers";
    // tokenising Ġabra left: " -il", "x’ kien", "’ l isfel", a space before a full stop
    if (/["“”«»()[\]…]|\.\.\.| -\p{L}|(^|\s)\p{L}['’] |['‘’] i?l\b|\s[.,;:!?]|\u00ad/u.test(text)) return "quotes, brackets or tokenising left in it";
    if (!/^\p{Lu}/u.test(text) || !/[.!?]$/.test(text)) return "not a whole sentence";
    const n = words(text).length;
    if (n < 5) return "under 5 words";
    if (n > 25) return "over 25 words";
    if (names(text) > 2) return "more than two names";
    return null;
  }
  /** The book meaning a Ġabra meaning is (a Ġabra meaning with ";" in it is several of the book's in a row). */
  function meaningIndex(e, key) {
    const ks = key.split(";").map((s) => s.trim()).filter(Boolean);
    const i = e.keys.indexOf(ks[0]);
    return i >= 0 && ks.every((k, j) => e.keys[i + j] === k) ? i : -1;
  }
  /** Ġabra repeats some sentences with small differences (a typo, a capital): most of the words shared. */
  function nearlySame(a, b) {
    const set = (s) => new Set(s.toLowerCase().match(/[\p{L}'’-]+/gu) ?? []);
    const x = set(a), y = set(b);
    let both = 0;
    for (const w of x) if (y.has(w)) both++;
    return both / Math.min(x.size, y.size) >= 0.8;
  }
  /** Of two copies, the one that starts with a capital letter, then the shorter. */
  const cleaner = (a, b) => (/^\p{Lu}/u.test(a) !== /^\p{Lu}/u.test(b) ? /^\p{Lu}/u.test(a) : a.length < b.length);

  const toRead = []; // sentences that would go on a page once read
  const forReview = []; // [word, slug, meaning, sentence, why unsure]
  const exOf = new Map();
  const RANK = { ok: 0, unread: 0, unsure: 1 };
  const byEntry = new Map();
  for (const c of raw) {
    const { e, text } = c;
    count("examples: Ġabra's, for the book's entries");
    if (rejected.has(text)) { count("examples left out: rejected by the user"); continue; }
    c.meaning = meaningIndex(e, c.gloss);
    if (c.meaning < 0) { count("examples left out: under a meaning the book doesn't have"); continue; }
    const bad = shape(text);
    if (bad) { count(`examples left out: ${bad}`); continue; }
    const own = new Set([...e.forms, ...e.lexemes.flatMap((l) => [...(exampleForms.get(l.id) ?? [])])]);
    if (!lookups(text).some((w) => own.has(w))) { count("examples left out: the word isn't in it"); continue; }
    if (approved.has(text)) c.status = "ok";
    else {
      c.left = spellingLeft(text);
      for (const w of c.left) note("word left", w, text);
      if (readOut.has(text)) { count(`examples left out on reading: ${readOut.get(text)}`); continue; }
      c.status = c.left.length ? "unsure" : readOk.has(text) ? "ok" : "unread";
    }
    const list = byEntry.get(e) ?? [];
    const same = list.findIndex((x) => nearlySame(x.text, text));
    if (same < 0) list.push(c);
    else {
      count("examples left out: a near copy of another");
      const x = list[same];
      if (RANK[c.status] < RANK[x.status] || (RANK[c.status] === RANK[x.status] && cleaner(text, x.text))) list[same] = c;
    }
    byEntry.set(e, list);
  }
  // At most 2 a meaning and 3 a word: each meaning's best first, then the seconds; short, name-free ones first.
  for (const [e, list] of byEntry) {
    list.sort((a, b) => RANK[a.status] - RANK[b.status] || names(a.text) - names(b.text) || words(a.text).length - words(b.text).length || a.meaning - b.meaning);
    const picked = [];
    for (const round of [0, 1])
      for (let m = 0; m < e.meanings.length && picked.length < 3; m++) {
        const c = list.filter((x) => x.meaning === m && !picked.includes(x))[0];
        if (c && picked.filter((x) => x.meaning === m).length === round) picked.push(c);
      }
    for (const c of picked) {
      if (c.status === "unread" || (c.status === "unsure" && !readOk.has(c.text))) toRead.push([e.slug, e.meanings[c.meaning], c.text, c.left?.join(" ") ?? ""]);
      else if (c.status === "unsure") forReview.push([e.w, e.slug, e.meanings[c.meaning], c.text, `not in Ġabra: ${c.left.join(", ")}`]);
    }
    const ex = picked.filter((c) => c.status === "ok").sort((a, b) => a.meaning - b.meaning).map((c) => [c.meaning, c.text]);
    if (ex.length) exOf.set(e, ex);
  }
  count("examples published", [...exOf.values()].reduce((n, l) => n + l.length, 0));
  count("words with examples", exOf.size);
  count("examples for the user's review", forReview.length);
  count("examples waiting for Claude's reading", toRead.length);
  for (const [w, why] of acceptedWords) note("accepted word", w, why);
  const csv = (row) => row.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",");
  writeFileSync(data("discovery/word-page-examples-review-2026-12-20.csv"), [csv(["word", "slug", "meaning", "sentence", "why unsure"]), ...forReview.map(csv)].join("\n") + "\n");
  const toReadFile = process.argv.includes("--to-read") ? process.argv[process.argv.indexOf("--to-read") + 1] : null;
  if (toReadFile) writeFileSync(toReadFile, toRead.map((r) => r.join("\t")).join("\n") + "\n");
  else if (toRead.length) console.error(`${toRead.length} examples would go on a page once read: list them with --to-read FILE.`);

  /* ---------- writing ---------- */
  const order = [...book].sort((a, b) => a.i - b.i);
  const out = {};
  for (const e of order) {
    const x = {};
    if (exOf.get(e)?.length) x.ex = exOf.get(e).map(([i, text]) => [i, siteSpelling(text)]);
    if (fmOf.has(e)) x.fm = fmOf.get(e);
    if (vnOf.has(e)) x.vn = vnOf.get(e);
    if (vbOf.has(e)) x.vb = vbOf.get(e);
    if (Object.keys(x).length) out[e.slug] = x;
  }
  const file = { v: 1, source: "gabra_data_2026-06-01", words: out };
  writeFileSync(uncheckedFile ?? data("dizzjunarju/word-pages.json"), JSON.stringify(file) + "\n");
  console.log(stats);
  if (reportFile) writeFileSync(reportFile, report.join("\n") + "\n");
  console.log(`Wrote ${Object.keys(out).length} words to ${uncheckedFile ?? "data/dizzjunarju/word-pages.json"}`);
}
