// Builds the Dizzjunarju's word list from the word sheet and the Ġabra dump.
//
//   node scripts/build-dizzjunarju.mjs path/to/gabra    (the folder with lexemes.bson and wordforms.bson)
//
// Writes data/dizzjunarju/words.json: one row per entry, [word, label, meaning, root, tier, number, forms?],
// and data/dizzjunarju/forms.json: for each row, every other form of the word, for the search (with the forms of its
// verb table, read from word-pages.json; after build-word-pages.mjs changes a table, run this again).
// - Only clean sheet rows go in: no flags (pending, hypothetical, proper noun) and a meaning.
// - A row whose only flag is "archaic" goes in too, marked archaic (the entry is labelled "ark.") and
//   given tier 5: the sheet's tier counts how often the spelling turns up, and an old word often
//   shares its spelling with a common one (tagħna, "a stabbing", is tier 1 because of "our").
//   Each must match a verified Ġabra entry exactly (same word, part of speech and meanings), or the
//   build stops.
// - The word is spelt as Ġabra spells it, capitals included (Malti, Ingliż).
// - Nouns get their gender from Ġabra: the entry's own gender, or that of the word form spelt like
//   the headword. Where Ġabra gives none, or gives both, the label is plain "n.". Nothing is guessed.
// - A word starting with a doubled consonant is spelt with its i in front (issikka, not ssikka): that
//   is how it stands on its own or after a consonant; the i drops only after a vowel (hi ssikkat).
//   The spelling without the i stays searchable. Where Ġabra has the word both ways, the two become
//   one entry with every meaning of both, unless Ġabra gives them different roots.
// - Words spelt the same get a number (dar 1, dar 2), most common first.
// - Two rows for the same word and part of speech, where one's meanings are all in the other's,
//   become one entry.
// - EXCLUDE below lists the few clean rows left out by hand, each with the reason.
//
// After this, rebuild the search vectors: node scripts/build-dizzjunarju-embeddings.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bsonDocs } from "./lib/bson.mjs";
import { fixGlosses } from "./fix-gloss-typos.mjs";

const dir = process.argv[2];
if (!dir || !existsSync(join(dir, "lexemes.bson")) || !existsSync(join(dir, "wordforms.bson"))) {
  console.error("Usage: node scripts/build-dizzjunarju.mjs path/to/gabra   (the folder with lexemes.bson and wordforms.bson)");
  process.exit(1);
}

/** Clean rows left out by hand: WORD or WORD|POS -> why. */
const EXCLUDE = {
  JULY: "English word",
  POSITIVE: "English word",
  MERCHANDISING: "English word",
  BARCODE: "English word",
  INCOTERMS: "English word",
  UPSTREAM: "English word",
  DOWNSTREAM: "English word",
  TIMESHARE: "English word",
  NETTING: "English word",
  DUMPING: "English word",
  FORFAITING: "English word",
  BEIGE: "English word",
  "XEBH|NOUN": "misspelt: the word is xebħ, added by hand with this meaning; xebh stays searchable (2026-12-13)",
  DRINK: "English word",
  PANEL: "English word (from a trade glossary, 'GATT Panel'); the Maltese pannell is added by hand",
  ŻVIZZERA: "proper noun",
  MEDITERRAN: "proper noun",
  "STIGMA|VERB": "listed as a verb meaning 'stigma'",
  "WATA|VERB": "the editor says 'to be useful' is wrong (review sheet, ref 7149, 2026-11-29)",
};
/** Sheet rows whose meaning was corrected by hand, so they can't match Ġabra's text: WORD|POS -> why. */
const CORRECTED = {
  "KOLJATURA|NOUN": "Ġabra's record has tiklil's id, root, tier and meaning glued on after 'etc'",
};
/** Rows whose part of speech in the source doesn't fit the meaning: shown with no label. */
const NO_LABEL = new Set(["DAWWARA|INTJ", "QAQ|INTJ", "ŻELLIEQ|INTJ"]);
/** Forms Ġabra doesn't have, added by hand: [{ word, pos?, meaning?, kind, form, note }]; `meaning`, part of
 * the entry's meaning, picks one of two entries spelt the same (għajn "eye", not "spring"). */
const HAND_FORMS = new URL("../data/source/dizzjunarju-forms.json", import.meta.url);
/**
 * Words missing from the sheet, added by hand: [{ word, pos, tier, from, meaning?, gender?, root?, archaic?, note }].
 * twin: true allows a different word with the same spelling and part of speech (ġimgħa "Friday" beside "week").
 * archaic: true labels the entry ark. and gives it tier 5, as for the sheet's archaic rows.
 * from "gabra": a verified Ġabra entry the sheet doesn't have; meaning, gender and forms come from Ġabra.
 * origin: "en" marks an English loan (the user's rule of 2026-12-22: only when Maltese has no everyday word).
 * from "editor": not verified in Ġabra; the meaning and gender (m, f or pl) are written here.
 */
const ADDED = JSON.parse(readFileSync(new URL("../data/source/dizzjunarju-added.json", import.meta.url), "utf8"));
/**
 * The editor's answers from the review sheet of unverified words (dizzjunarju-review.xlsx), one record
 * per answered row, by the sheet's Ref: { ref, word, answer, do, ... }. What each "do" means:
 *   add      a new entry: entry { word, pos?, gender?, meaning, tier, archaic?, forms? [[kind, form]] }
 *   form     the word is a form of the entry `of`: kind "search" (found by search, not printed) or a
 *            printed kind (pl, f, comp); pos? (when `of` has several entries), also? [more forms],
 *            add? (senses to append to `of`, as for meaning)
 *   meaning  changes the meaning of the entry `of` (pos optional): `add` appends senses it doesn't have,
 *            `replace` replaces it; label and newPos? correct its part of speech or gender; archaic marks it ark.
 *   respell  the entry `of` is spelt `to` from now on; the old spelling stays searchable
 *   remove   the entry `of` goes, for the reason in `note`; `to` names the entry it is now one with
 *            (meaning, respell and remove: was? is the start of the entry's meaning until then, to pick one of
 *            two spelt the same; exact: was is the whole meaning, for ħruq "burn" beside "burning; …")
 *   skip, held   nothing (held rows wait for an answer to `question`)
 */
// Roots for Semitic words Ġabra gives none (participles, nouns of one act, words Ġabra files under another
// part of speech), so Għerq can use them: { word, root, why }. Only roots Ġabra or a pattern of a verb
// already in the dictionary confirms (2026-12-10).
const ROOTS = JSON.parse(readFileSync(new URL("../data/source/dizzjunarju-roots.json", import.meta.url), "utf8"));
const REVIEW = JSON.parse(readFileSync(new URL("../data/source/dizzjunarju-review.json", import.meta.url), "utf8"));
const LABEL = { VERB: "v.", ADJ: "aġġ.", ADV: "avv.", NUM: "num.", PRON: "pron.", ADP: "prep.", CONJ: "konġ.", INTJ: "interj." };

const up = (s) => s.trim().toLocaleUpperCase("mt");
const tidy = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const sheet = JSON.parse(readFileSync(new URL("../data/source/word-sheet.json", import.meta.url), "utf8"));

/* ---------- clean sheet rows ---------- */
const isArchaic = (l) => l.flags.length === 1 && l.flags[0] === "archaic";
const seen = new Set();
let rows = sheet
  .map((l, i) => ({ ...l, i }))
  .filter((l) => (!l.flags.length || isArchaic(l)) && l.gloss.trim())
  .map((l) => (isArchaic(l) ? { ...l, archaic: true, tier: 5 } : l))
  .filter((l) => {
    const k = [l.word, l.pos, l.gloss, l.root].join("|");
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
const cleanCount = rows.length;

/* ---------- Ġabra: spelling, gender ---------- */
const need = new Set([...rows.map((l) => l.word), ...ADDED.map((a) => up(a.word))]);
const byId = new Map();
const byWord = new Map();
for (const d of bsonDocs(join(dir, "lexemes.bson"))) {
  if (!d.lemma || !need.has(up(d.lemma))) continue;
  const lex = {
    lemma: d.lemma.trim(),
    pos: d.pos ?? null,
    gender: d.gender ?? null,
    pending: !!d.pending,
    archaic: !!d.archaic,
    hypothetical: !!d.hypothetical,
    glosses: fixGlosses((d.glosses ?? []).map((g) => (g.gloss ?? "").trim()).filter(Boolean)),
    root: d.root?.radicals ?? null,
    formGenders: new Set(),
    formNumbers: new Set(),
    forms: [],
  };
  byId.set(String(d._id), lex);
  byWord.set(up(d.lemma), [...(byWord.get(up(d.lemma)) ?? []), lex]);
}
for (const w of bsonDocs(join(dir, "wordforms.bson"))) {
  const lex = byId.get(String(w.lexeme_id));
  if (!lex || !w.surface_form) continue;
  const form = w.surface_form.trim().toLocaleLowerCase("mt");
  if (form === lex.lemma.toLocaleLowerCase("mt")) {
    if (w.gender) lex.formGenders.add(w.gender);
    if (w.number) lex.formNumbers.add(w.number);
    continue;
  }
  // Other forms of the word: plurals, feminines, and a verb's plain conjugation (no "him", "to her"
  // or negative endings, which would be hundreds of forms per verb). Unverified forms are left out.
  // a one-letter form is a slip in Ġabra (speċjalista lists "a", which made a search for "a" open it)
  if (w.pending || w.possessor || w.dir_obj || w.ind_obj || w.polarity === "neg" || !/^[a-zċġħżàèìòù'-]{2,}$/.test(form)) continue;
  // Ġabra's duals are left out altogether, from the entry and from the search: most are built by
  // rule and not real words (badtejn, wardtajn, żebbuġtejn), with nothing to tell them from the
  // real ones (jumejn, sagħtejn). Real duals go in dizzjunarju-forms.json by hand, kind "dual".
  if (w.number === "dl") continue;
  lex.forms.push({ form, number: w.number ?? null, gender: w.gender ?? null, kind: w.form ?? null });
}

const norm = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
const genderOf = (lex) => {
  const g = new Set([...lex.formGenders].filter((x) => x === "m" || x === "f"));
  if (lex.gender === "m" || lex.gender === "f") g.add(lex.gender);
  return g.size === 1 ? [...g][0] : "";
};
const nounLabel = (lex) => (lex.formNumbers.has("pl") && !lex.formNumbers.has("sg") ? "n.pl." : genderOf(lex) ? `n.${genderOf(lex)}.` : "n.");

for (const r of rows) {
  const score = (lex) => (norm(lex.glosses.join("; ")) === norm(r.gloss) || CORRECTED[`${r.word}|${r.pos}`] ? 100 : 0) +((lex.pos ?? null) === (r.pos ?? null) ? 30 : 0) + ((lex.root ?? "").toLowerCase() === (r.root ?? "") ? 5 : 0) + (lex.pending ? 0 : 3);
  const ranked = (byWord.get(r.word) ?? []).map((lex) => ({ lex, s: score(lex) })).sort((a, b) => b.s - a.s);
  if (!ranked.length || ranked[0].s < 130 || ranked[0].lex.pending) {
    console.error(`No verified Ġabra entry matches the sheet row ${r.word} (${r.pos}): ${r.gloss}`);
    process.exit(1);
  }
  r.lemma = ranked[0].lex.lemma;
  r.lex = ranked[0].lex;
  if (r.pos === "NOUN") {
    // Two Ġabra entries can match equally well: keep the label only if they agree.
    const labels = new Set(ranked.filter((x) => x.s === ranked[0].s).map((x) => nounLabel(x.lex)));
    r.label = labels.size === 1 ? [...labels][0] : "n.";
  } else r.label = NO_LABEL.has(`${r.word}|${r.pos}`) ? "" : (LABEL[r.pos] ?? "");
}

/* ---------- left out by hand, then near-duplicates ---------- */
const excluded = rows.filter((r) => EXCLUDE[r.word] || EXCLUDE[`${r.word}|${r.pos}`]);
rows = rows.filter((r) => !excluded.includes(r));

const senses = (g) => new Set(g.toLowerCase().replace(/\([^)]*\)/g, "").split(";").map((s) => s.trim().replace(/\s+/g, " ")).filter(Boolean));
const groups = new Map();
for (const r of rows) groups.set(`${r.word}|${r.pos}`, [...(groups.get(`${r.word}|${r.pos}`) ?? []), r]);
const merged = new Set();
for (const group of groups.values()) {
  if (group.length < 2) continue;
  for (const x of group) {
    for (const y of group) {
      if (x === y || merged.has(x) || merged.has(y)) continue;
      const a = senses(x.gloss);
      const b = senses(y.gloss);
      if (![...a].every((v) => b.has(v))) continue;
      if (a.size !== b.size || x.gloss.length < y.gloss.length || (x.gloss.length === y.gloss.length && x.i > y.i)) merged.add(x);
    }
  }
}
rows = rows.filter((r) => !merged.has(r));

/* ---------- words added by hand ---------- */
const GENDER_LABEL = { m: "n.m.", f: "n.f.", pl: "n.pl." };
let fromGabra = 0;
ADDED.forEach((a, k) => {
  const word = up(a.word);
  const fail = (why) => {
    console.error(`dizzjunarju-added.json: ${a.word} (${a.pos}): ${why}`);
    process.exit(1);
  };
  if (!(a.tier >= 1 && a.tier <= 5)) fail("needs a tier from 1 to 5");
  if (!a.twin && rows.some((r) => r.word === word && r.pos === a.pos)) fail("already in the dictionary from the sheet; remove it here");
  const r = { word, pos: a.pos, tier: a.tier, i: sheet.length + k };
  if (a.from === "gabra") {
    // never a hypothetical entry (a form Ġabra built by rule, not one in real use); an archaic addition
    // takes the entry marked archaic (ħawwaħ has a hypothetical archaic verb and a real one)
    const lex = (byWord.get(word) ?? []).find((l) => l.pos === a.pos && !l.pending && !l.hypothetical && l.glosses.length && (!a.archaic || l.archaic));
    if (!lex) fail("no verified Ġabra entry with this part of speech");
    Object.assign(r, { lex, lemma: lex.lemma, gloss: a.meaning ?? lex.glosses.join("; "), root: tidy(lex.root).toLowerCase() });
    r.label = a.pos === "NOUN" ? nounLabel(lex) : (LABEL[a.pos] ?? "");
    fromGabra++;
  } else if (a.from === "editor") {
    if (!a.meaning?.trim()) fail("an editor's word needs a meaning");
    if (a.pos === "NOUN" && a.gender && !GENDER_LABEL[a.gender]) fail("gender must be m, f or pl");
    const lex = { lemma: a.word.trim(), forms: [], formNumbers: new Set(), formGenders: new Set() };
    Object.assign(r, { lex, lemma: lex.lemma, gloss: a.meaning, root: a.root ?? "" });
    r.label = a.pos === "NOUN" ? (GENDER_LABEL[a.gender] ?? "n.") : (LABEL[a.pos] ?? "");
  } else fail('"from" must be "gabra" or "editor"');
  // "archaic": true labels it ark. and, like the sheet's archaic rows, puts it at tier 5
  if (a.archaic) {
    r.archaic = true;
    r.tier = 5;
  }
  rows.push(r);
});

/* ---------- words added from the review sheet ---------- */
const reviewForms = [];
let fromReview = 0;
for (const rec of REVIEW) {
  const fail = (why) => {
    console.error(`dizzjunarju-review.json: ref ${rec.ref} (${rec.word}): ${why}`);
    process.exit(1);
  };
  if (rec.do === "form") {
    if (!rec.of || !rec.form || !rec.kind) fail("a form needs of, kind and form");
    for (const form of [rec.form, ...(rec.also ?? [])]) reviewForms.push({ word: up(rec.of), ...(rec.pos ? { pos: rec.pos } : {}), ...(rec.meaning ? { meaning: rec.meaning } : {}), kind: rec.kind, form, note: `review sheet, ref ${rec.ref}` });
    continue;
  }
  if (rec.do !== "add") continue;
  const a = rec.entry;
  const word = up(a.word);
  if (!a.meaning?.trim()) fail("needs a meaning");
  if (!(a.tier >= 1 && a.tier <= 5)) fail("needs a tier from 1 to 5");
  if (a.pos === "NOUN" && a.gender && !GENDER_LABEL[a.gender]) fail("gender must be m, f or pl");
  if (rows.some((r) => r.word === word && (r.pos ?? null) === (a.pos ?? null))) fail("already in the dictionary with this part of speech");
  const lex = { lemma: a.word.trim(), forms: [], formNumbers: new Set(), formGenders: new Set() };
  const r = { word, pos: a.pos ?? null, tier: a.tier, i: sheet.length + ADDED.length + rec.ref, lex, lemma: lex.lemma, gloss: a.meaning, root: "" };
  r.label = a.pos === "NOUN" ? (GENDER_LABEL[a.gender] ?? "n.") : (LABEL[a.pos] ?? "");
  if (a.archaic) r.archaic = true;
  for (const [kind, form] of a.forms ?? []) reviewForms.push({ word, kind, form, note: `review sheet, ref ${rec.ref}` });
  rows.push(r);
  fromReview++;
}

/* ---------- the i in front of a doubled consonant ---------- */
const startsDouble = (w) => {
  const c = [...w.toLocaleLowerCase("mt")];
  return c.length > 2 && c[0] === c[1] && !"aeiou".includes(c[0]);
};
let withI = 0;
for (const r of rows) {
  if (!startsDouble(r.lemma)) continue;
  r.bare = r.lemma.toLocaleLowerCase("mt");
  r.lemma = "i" + r.lemma;
  r.word = "I" + r.word;
  withI++;
}
// The same word both ways (ssielet and issielet): keep the entry that was already spelt with the i
// and give it the other one's meanings, forms and spelling. Different roots mean different words.
const senseList = (g) => g.split(";").map((x) => x.trim()).filter(Boolean);
const absorbed = new Set();
for (const a of rows) {
  if (!a.bare) continue;
  const b = rows.find((x) => x !== a && !x.bare && !absorbed.has(x) && x.lemma.toLocaleLowerCase("mt") === a.lemma.toLocaleLowerCase("mt") && (!x.pos || !a.pos || x.pos === a.pos) && (!x.root || !a.root || x.root === a.root));
  if (!b) continue;
  const [first, second] = a.tier < b.tier ? [a, b] : [b, a];
  const seen = new Set();
  b.gloss = [...senseList(first.gloss), ...senseList(second.gloss)].filter((x) => !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).join("; ");
  b.tier = Math.min(a.tier, b.tier);
  b.root ||= a.root;
  b.pos ||= a.pos;
  b.label ||= a.label;
  b.absorbed = [...(b.absorbed ?? []), a];
  absorbed.add(a);
}
rows = rows.filter((r) => !absorbed.has(r));

/* ---------- meanings changed from the review sheet ---------- */
let reviewMeanings = 0;
/** The one entry a review record is about. */
function theEntry(rec, fail) {
  const hits = rows.filter((r) => r.lemma.toLocaleLowerCase("mt") === rec.of.toLocaleLowerCase("mt") && (!rec.pos || r.pos === rec.pos) && (!rec.was || (rec.exact ? tidy(r.gloss) === rec.was : tidy(r.gloss).startsWith(rec.was))));
  if (hits.length !== 1) fail(`${hits.length} entries are spelt ${rec.of}; give a pos, or was`);
  return hits[0];
}
for (const rec of REVIEW) {
  // a form can also bring senses its entry doesn't have (a second spelling, merged: ġieb into ġab)
  if (rec.do !== "meaning" && !(rec.do === "form" && rec.add)) continue;
  const fail = (why) => {
    console.error(`dizzjunarju-review.json: ref ${rec.ref} (${rec.word}): ${why}`);
    process.exit(1);
  };
  const r = theEntry(rec, fail);
  if (rec.label) {
    r.label = rec.label;
    r.pos = rec.newPos ?? r.pos;
  }
  if (rec.archaic) {
    r.archaic = true;
    r.tier = 5;
  }
  if (rec.replace?.trim()) r.gloss = rec.replace.trim();
  else if (rec.add?.trim()) {
    const have = new Set(senseList(r.gloss).map((x) => x.toLowerCase()));
    const extra = senseList(rec.add).filter((x) => !have.has(x.toLowerCase()) && have.add(x.toLowerCase()));
    if (!extra.length) fail(`${rec.of} already has all of "${rec.add}"`);
    r.gloss = [...senseList(r.gloss), ...extra].join("; ");
  } else if (!rec.label && !rec.archaic) fail("a meaning change needs add, replace, label or archaic");
  reviewMeanings++;
}

/* ---------- roots given by hand ---------- */
let rootsGiven = 0;
for (const { word, root } of ROOTS) {
  const hits = rows.filter((r) => r.lemma.toLocaleLowerCase("mt") === word && !r.root);
  if (!hits.length) {
    console.error(`dizzjunarju-roots.json: no entry ${word} without a root`);
    process.exit(1);
  }
  for (const r of hits) r.root = root;
  rootsGiven += hits.length;
}

/* ---------- one letter to a place in the root ---------- */
// Ġabra fits five consonants into a verb pattern of four by writing two of them as one: m-n-tn-j (mantna),
// k-m-pl-j (kompla). A reader sees TN as a mistake, so each letter gets its own place; għ is one letter
// (the user, 2026-12-23). Done last, because the steps above compare roots with Ġabra's.
let rootsSplit = 0;
for (const r of rows) {
  if (!r.root) continue;
  const split = r.root.split("-").map((x) => x.match(/għ|./gu)?.join("-") ?? x).join("-");
  if (split !== r.root) rootsSplit++;
  r.root = split;
}

/* ---------- English capitals ---------- */
// Month names start with a capital in English, and a small letter in Maltese; the sheet has some
// English ones in small letters, and Ġabra spells April with a capital (2026-12-09).
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
for (const r of rows) {
  if (r.pos !== "NOUN" || !MONTHS.includes(r.gloss.trim().toLowerCase())) continue;
  r.gloss = r.gloss.trim()[0].toUpperCase() + r.gloss.trim().slice(1).toLowerCase();
  r.lemma = r.lemma.toLocaleLowerCase("mt");
}

/* ---------- levels set from corpus counts ---------- */
// Levels changed after the check of 2026-12-19 (docs/dictionary-levels-review.md): { word, label, meaning?,
// tier, was, note }. `meaning` (the start of the entry's meaning) picks one of two entries with the same
// word and label. `keepNumber`: its page address was published, so it is still numbered by its old level (`was`).
// Applied after everything else, so it wins over the sheet's and the hand-added tiers.
const LEVELS = JSON.parse(readFileSync(new URL("../data/source/dizzjunarju-levels.json", import.meta.url), "utf8"));
for (const l of LEVELS) {
  const hits = rows.filter((r) => r.lemma.toLocaleLowerCase("mt") === l.word.toLocaleLowerCase("mt") && r.label === l.label && (!l.meaning || tidy(r.gloss).startsWith(l.meaning)));
  if (hits.length !== 1 || !(l.tier >= 1 && l.tier <= 5)) {
    console.error(`dizzjunarju-levels.json: ${hits.length} entries match ${l.word} (${l.label}), or the tier isn't 1 to 5`);
    process.exit(1);
  }
  hits[0].tier = l.tier;
  if (l.keepNumber) hits[0].numberAs = l.was;
}

/* ---------- entries respelt or removed from the review sheet ---------- */
// After everything above, so those records still name the entry by its old spelling.
for (const rec of REVIEW) {
  if (rec.do !== "respell" && rec.do !== "remove") continue;
  const fail = (why) => {
    console.error(`dizzjunarju-review.json: ref ${rec.ref} (${rec.word}): ${why}`);
    process.exit(1);
  };
  const r = theEntry(rec, fail);
  if (rec.do === "remove") {
    rows = rows.filter((x) => x !== r);
    continue;
  }
  if (!rec.to?.trim()) fail("respell needs to");
  r.oldWord = r.word;
  r.oldSpelling = r.lemma.toLocaleLowerCase("mt");
  r.lemma = rec.to;
  r.word = up(rec.to);
}

/* ---------- numbers for words spelt the same ---------- */
const sameSpelling = new Map();
for (const r of rows) sameSpelling.set(r.lemma.toLocaleLowerCase("mt"), [...(sameSpelling.get(r.lemma.toLocaleLowerCase("mt")) ?? []), r]);
for (const group of sameSpelling.values()) {
  if (group.length < 2) continue;
  // a published address (ħalla-1) keeps its word: `keepNumber` in the levels file numbers it by its old level
  group.sort((a, b) => (a.numberAs ?? a.tier) - (b.numberAs ?? b.tier) || a.i - b.i);
  group.forEach((r, k) => (r.number = k + 1));
}

/* ---------- other forms of each word ---------- */
// What an entry prints under the headword. Ġabra's forms mix collected words with ones built by
// rule (it has "badtejn" as the dual of bajd), and nothing marks which is which, so only the
// safest are printed, one of each:
//   a noun's plural, unless the headword is a collective (its "plural" there is the plural of the
//     single item, e.g. ross: rossiet);
//   an adjective's feminine, plural and comparative.
// Everything else Ġabra has (single items of collectives, collectives, further plurals, a noun's
// other-gender form, verb forms) is searchable but not printed. Forms added by hand in
// dizzjunarju-forms.json are always printed, under their kind:
//   sing  one of a collective (bebbux: bebbuxu)      coll  the collective of a single item
//   f, m  feminine, masculine      pl, dual, comp  plural, dual, comparative
const SHOWN = ["sing", "coll", "f", "m", "pl", "dual", "comp"];
// kind "search" (forms from the review sheet): found by search, never printed.
// kind "not": Ġabra lists the form here by mistake, so it is taken away (the surname Mizzi under miżż).
const isWord = (r, w) => w === r.word || w === r.oldWord;
const byHand = [...(existsSync(HAND_FORMS) ? JSON.parse(readFileSync(HAND_FORMS, "utf8")) : []), ...reviewForms];
for (const h of byHand) {
  if (!(SHOWN.includes(h.kind) || h.kind === "search" || h.kind === "not") || !rows.some((r) => isWord(r, h.word) && (!h.meaning || r.gloss.includes(h.meaning)))) {
    console.error(`${h.note?.startsWith("review") ? "dizzjunarju-review.json" : HAND_FORMS.pathname.split("/").pop()}: no entry ${h.word}, or unknown kind ${h.kind}`);
    process.exit(1);
  }
}
const kindOf = (f, lex, pos) => {
  if (pos === "ADJ") {
    if (f.kind === "comparative" || f.number === "sp") return "comp";
    if (f.kind) return null;
    if (f.number === "pl") return "pl";
    if (f.number === "sg" && f.gender === "f" && genderOf(lex) === "m") return "f";
    return null;
  }
  return pos === "NOUN" && !f.kind && f.number === "pl" && !lex.formNumbers.has("coll") ? "pl" : null;
};
/** The verb tables on the word pages, by address: every form shown there must also be found by the search. Some are
 *  Wiktionary's, because Ġabra has a wrong form (għaraf: jagħraf, nesa: ninsa), so Ġabra's forms alone miss them. */
const PAGES = new URL("../data/dizzjunarju/word-pages.json", import.meta.url);
const pages = existsSync(PAGES) ? JSON.parse(readFileSync(PAGES, "utf8")).words : {};
/** Loan verbs' forms for the search only: they have no table on their page (the user, 2026-12-26). */
const { search: LOAN_FORMS, own: OWN_TABLES } = JSON.parse(readFileSync(new URL("../data/source/verb-tables-built.json", import.meta.url), "utf8"));
function tableForms(r) {
  if (r.pos !== "VERB") return [];
  const slug = r.number ? `${r.lemma}-${r.number}` : r.lemma;
  const vb = pages[slug]?.vb;
  if (!vb) return LOAN_FORMS[slug]?.split(" ") ?? [];
  const he = vb.perf.find(([who]) => who === "p3 sg m")?.[1];
  // the pages are built separately: a table left at an address that is now another verb's is not used
  if (!OWN_TABLES[slug] && he !== r.lemma.toLocaleLowerCase("mt")) return [];
  // of a form in two words (se jkolli), the search has the second
  return [vb.perf, vb.impf, vb.imp, vb.fut].flatMap((cells) => cells ?? []).flatMap(([, form]) => form.split(/ ?[/,] ?/)).map((form) => form.split(" ").at(-1));
}
let withShown = 0;
let searchable = 0;
for (const r of rows) {
  const lex = r.lex;
  const own = r.lemma.toLocaleLowerCase("mt");
  const shown = new Map(SHOWN.map((k) => [k, []]));
  const all = new Set();
  const placed = new Set();
  const put = (kind, form, hand = false) => {
    all.add(form);
    // A kind given by hand replaces Ġabra's for the same form (ċiċri: Ġabra's plural, a collective).
    if (hand && kind && placed.has(form)) {
      for (const list of shown.values()) if (list.includes(form)) list.splice(list.indexOf(form), 1);
      placed.delete(form);
    }
    // One form of each kind from Ġabra; a form is never printed twice.
    if (kind && !placed.has(form) && (hand || !shown.get(kind).length)) {
      placed.add(form);
      shown.get(kind).push(form);
    }
  };
  // a respelt entry prints only forms given by hand: Ġabra's are in the old spelling
  if (!r.oldWord) for (const k of SHOWN) for (const f of lex.forms) if (f.form !== own && kindOf(f, lex, r.pos) === k) put(k, f.form);
  for (const f of lex.forms) if (f.form !== own) put(null, f.form);
  // a merged twin's forms, and the spelling without the i in front: searchable, not printed
  for (const x of r.absorbed ?? []) for (const f of x.lex.forms) if (f.form !== own) put(null, f.form);
  for (const b of [r.bare, ...(r.absorbed ?? []).map((x) => x.bare)]) if (b && b !== own) put(null, b);
  if (r.oldSpelling) put(null, r.oldSpelling);
  for (const f of tableForms(r)) if (f && f !== own) put(null, f);
  for (const h of byHand) if (isWord(r, h.word) && (!h.pos || h.pos === r.pos) && (!h.meaning || r.gloss.includes(h.meaning)) && h.kind !== "not" && h.form.toLocaleLowerCase("mt") !== own) put(h.kind === "search" ? null : h.kind, h.form.toLocaleLowerCase("mt"), true);
  for (const h of byHand) {
    if (h.kind !== "not" || !isWord(r, h.word) || (h.pos && h.pos !== r.pos) || (h.meaning && !r.gloss.includes(h.meaning))) continue;
    all.delete(h.form);
    for (const list of shown.values()) if (list.includes(h.form)) list.splice(list.indexOf(h.form), 1);
  }
  r.shown = SHOWN.filter((k) => shown.get(k).length).map((k) => [k, shown.get(k).join(", ")]);
  r.forms = [...all].join(" ");
  if (r.shown.length) withShown++;
  searchable += all.size;
}

const out = rows.map((r) => [r.lemma, r.label, tidy(r.gloss), tidy(r.root), r.tier, r.number ?? 0, ...(r.shown.length || r.archaic ? [r.shown] : []), ...(r.archaic ? [1] : [])]);
for (const e of out) {
  if (!e[0] || !e[2] || !(e[4] >= 1 && e[4] <= 5)) {
    console.error(`Bad entry: ${JSON.stringify(e)}`);
    process.exit(1);
  }
}
mkdirSync(new URL("../data/dizzjunarju/", import.meta.url), { recursive: true });
writeFileSync(new URL("../data/dizzjunarju/words.json", import.meta.url), "[\n" + out.map((e) => JSON.stringify(e)).join(",\n") + "\n]\n");

// forms.json: for each row of words.json, every other form of the word, space-separated.
writeFileSync(new URL("../data/dizzjunarju/forms.json", import.meta.url), "[\n" + rows.map((r) => JSON.stringify(r.forms)).join(",\n") + "\n]\n");

const count = (label) => out.filter((e) => e[1] === label).length;
console.log(`Forms: ${withShown} entries show theirs; ${searchable} forms are searchable (data/dizzjunarju/forms.json).`);
console.log(`Wrote ${out.length} entries to data/dizzjunarju/words.json (from ${cleanCount} clean sheet rows, and ${ADDED.length} added by hand: ${fromGabra} from Ġabra, ${ADDED.length - fromGabra} written by the editor).`);
console.log(`From the review sheet: ${fromReview} new entries, ${reviewForms.length} forms, ${reviewMeanings} meanings changed; ${REVIEW.filter((r) => r.do === "held").length} rows held for an answer.`);
console.log(`Archaic words, labelled "ark.": ${rows.filter((r) => r.archaic).length}.`);
console.log(`Spelt with the i in front: ${withI}; ${absorbed.size} of them merged into the entry already spelt that way.`);
console.log(`Left out by hand: ${excluded.length}. Merged as duplicates: ${merged.size}.`);
console.log(`Roots given by hand (dizzjunarju-roots.json): ${rootsGiven} entries. Written one letter at a time: ${rootsSplit}.`);
console.log(`Nouns: ${count("n.m.")} n.m., ${count("n.f.")} n.f., ${count("n.pl.")} n.pl., ${count("n.")} with no gender in Ġabra.`);
