// Generates data/gherq/puzzles.json (one root a day) and data/gherq/lexicon.json.
//
//   node scripts/build-gherq.ts [days] [--from N]
//
// Days before N (default: tomorrow's day index in Malta) are copied from puzzles.json word for word:
// a player can be partway through today's puzzle, and past days are in players' history. Their words
// stay in the lexicon even if they have left the dictionary. Pass --from 0 to rebuild every day.
//
// Input: the Dizzjunarju, data/dizzjunarju/words.json (since 2026-12-08: every word in every game
// must be a dictionary word, the user's rule). Each row: [word, label, meaning, root, tier, ...].
// - Lexicon: every dictionary word of 2–15 letters -> its root, several roots for words spelt the
//   same, or null. A word outside it is "not a word".
// - Puzzles: dictionary words grouped by root: nouns, verbs and adjectives, not archaic, 2–15
//   letters, spelt as the dictionary spells them (ISSAĦĦAN, not SSAĦĦAN). Words spelt the same
//   from the same root merge (meanings combined). No alternative spellings: the dictionary has none.
//   Points come from the tier; tiers 4–5 are bonus words (3 points, never needed for the stars).
//   Three-letter roots (J/W allowed, not ') with MIN_WORDS–MAX_WORDS core words, at least
//   MIN_ONE_POINT of them worth 1 point, qualify.
// - Schedule: days already in puzzles.json keep their root (from --from on, their words are rebuilt), so played
//   days stay the same puzzle; new days put easier roots (more 1-point words) early in the week
//   and richer roots later; no two consecutive roots share a radical; a root comes back only after
//   ROOT_COOLDOWN (120) days, the longest-unplayed first.
// - Forms: data/gherq/forms.json maps each plural, feminine or verb form of a puzzle word to
//   { root: kind }, from data/source/wordforms.json, so a form gets "try the singular" rather
//   than "not a word". Forms that are themselves dictionary words are left out.
import { readFileSync, writeFileSync } from "node:fs";
import { GHERQ_EPOCH, gherqDayIndex } from "../lib/day-index.ts";
import { MAX_LETTERS, MIN_LETTERS, pointsForTier, type FormKind, type Forms, type GherqPuzzle, type GherqWord, type Lexicon } from "../lib/gherq/game.ts";
import { MAX_WORDS, MIN_ONE_POINT, MIN_WORDS, ROOT_COOLDOWN, isSimpleRoot, validateGherq } from "../lib/gherq/validate.ts";
import { EXAMPLE_ROOT_KEY } from "../lib/gherq/example.ts";
import { sensitive } from "../lib/sensitive-words.ts";

const args = process.argv.slice(2);
const fromAt = args.indexOf("--from");
const FROM = fromAt >= 0 ? Number(args.splice(fromAt, 2)[1]) : gherqDayIndex() + 1;
if (!Number.isInteger(FROM) || FROM < 0) throw new Error("--from needs a day index (0 or more)");
const DAYS = Number(args[0] ?? 365);
const SEED = 0x47686572; // "Gher"

interface Lexeme {
  word: string;
  alts?: string[];
  root: string | null;
  pos: string | null;
  gloss: string;
  tier: number | null;
  flags?: string[];
}
type WordRow = [string, string, string, string, number, number, unknown?, number?];

const read = (p: string) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
const rule = sensitive(read("data/source/sensitive-words.json"));
const LABEL_POS: Record<string, string> = { "v.": "VERB", "n.": "NOUN", "n.m.": "NOUN", "n.f.": "NOUN", "n.pl.": "NOUN", "aġġ.": "ADJ" };
const lexemes: Lexeme[] = (read("data/dizzjunarju/words.json") as WordRow[]).map((r) => ({
  word: r[0].toLocaleUpperCase("mt"),
  root: r[3] || null,
  pos: LABEL_POS[r[1]] ?? null,
  gloss: rule.clean(r[0], r[2]),
  tier: r[4],
  flags: r[7] === 1 ? ["archaic"] : [],
}));
const wordforms: Record<string, Record<string, FormKind>> = read("data/source/wordforms.json");
const previous: GherqPuzzle[] = read("data/gherq/puzzles.json");
/** Days kept exactly as they are: today and every day before it. */
const frozen = previous.slice(0, Math.min(FROM, previous.length));

const LETTERS = /^[A-BD-XZĠĦŻĊ]+$/u; // Maltese letters only: no C (it's Ċ), no Y, no spaces/apostrophes
const len = (w: string) => Array.from(w).length;
const okSpelling = (w: string) => LETTERS.test(w) && len(w) >= MIN_LETTERS && len(w) <= MAX_LETTERS;
const BAD_FLAGS = ["pending", "hypothetical", "archaic", "proper noun", "multiword"];
const clean = (l: Lexeme) => !(l.flags ?? []).some((f) => BAD_FLAGS.includes(f)) && l.pos !== "PROPN";
const POS = ["VERB", "NOUN", "ADJ"];
const mainPos = (pos: string | null) => (pos ?? "").split(/[|,]/).map((s) => s.trim()).find((p) => POS.includes(p)) ?? null;
const normRoot = (r: string | null) => (r ? r.trim().toLocaleLowerCase("mt") : null);

/* ---------- 1. lexicon ---------- */
const lexicon: Lexicon = {};
const addLex = (spelling: string, root: string | null) => {
  if (!okSpelling(spelling)) return;
  const cur = lexicon[spelling];
  if (cur === undefined) return void (lexicon[spelling] = root);
  if (root === null) return;
  const list = cur === null ? [] : Array.isArray(cur) ? cur : [cur];
  if (!list.includes(root)) list.push(root);
  lexicon[spelling] = list.length === 1 ? list[0] : list;
};
for (const l of lexemes) addLex(l.word, normRoot(l.root)); // archaic words are still words
// A respelt word's old spelling (QIRDA, now qerda) is still a word a player may type, with the same root.
// It is never in a puzzle: only the lexicon has it.
for (const r of read("data/source/dizzjunarju-review.json") as { do?: string; of?: string; to?: string }[])
  if (r.do === "respell" && r.of && r.to) {
    const to = r.to.toLocaleUpperCase("mt");
    if (to in lexicon) for (const root of [lexicon[to]].flat()) addLex(r.of.toLocaleUpperCase("mt"), root);
  }
// A word in a frozen day stays a word with that day's root, even if the dictionary has dropped or moved it.
const kept: string[] = [];
for (const p of frozen) {
  const key = p.root.join("-").toLocaleLowerCase("mt");
  for (const w of p.words)
    for (const sp of [w.word, ...w.alts]) {
      const cur = lexicon[sp];
      const roots = cur == null ? [] : Array.isArray(cur) ? cur : [cur];
      if (roots.includes(key)) continue;
      kept.push(`${sp} (${key}, day ${p.day})`);
      if (cur === null) delete lexicon[sp];
      addLex(sp, key);
    }
}
if (kept.length) console.log(`kept in the lexicon for frozen days: ${kept.join(", ")}`);

/* ---------- 2. word families ---------- */
// Checked by hand 2026-12-08 when J/W roots were allowed. Not roots: Italian loans that only share
// a spelling (PASSAPORT, PASSATEMP; UŻU, UŻUFRUTTWARJU). Misfiled words whose letters don't fit
// the root (TGĦARWIN "enrichment" under GĦ-N-J, SSEWWAQ under S-Q-J).
const NOT_ROOTS = new Set(["p-s-j", "w-ż-j"]);
const WRONG_ROOT = new Set(["għ-n-j TGĦARWIN", "s-q-j SSEWWAQ"]);
const families = new Map<string, Map<string, GherqWord & { tier: number | null }>>();
for (const l of lexemes) {
  const root = normRoot(l.root);
  const pos = mainPos(l.pos);
  if (!root || !pos || !clean(l) || !okSpelling(l.word) || !l.gloss) continue;
  if (rule.never(l.word)) continue; // still a word a player can type, but not part of a puzzle
  if (NOT_ROOTS.has(root) || WRONG_ROOT.has(`${root} ${l.word}`)) continue;
  const fam = families.get(root) ?? new Map();
  families.set(root, fam);
  const prev = fam.get(l.word);
  if (prev) {
    // homograph from the same root: one word, both meanings; the more familiar tier wins
    if (!prev.gloss.split("; ").includes(l.gloss)) prev.gloss = `${prev.gloss}; ${l.gloss}`;
    for (const a of l.alts ?? []) if (okSpelling(a) && !prev.alts.includes(a)) prev.alts.push(a);
    if (l.tier !== null && (prev.tier === null || l.tier < prev.tier)) {
      prev.tier = l.tier;
      prev.points = pointsForTier(l.tier);
    }
    continue;
  }
  fam.set(l.word, { word: l.word, alts: (l.alts ?? []).filter(okSpelling), pos, gloss: l.gloss, points: pointsForTier(l.tier), tier: l.tier });
}

// An "alternative" that is itself a headword in the family (Ġabra lists QRIB under QOROB) stays
// its own word: drop it from the alternatives instead of folding the two together.
// Two headwords that list each other (QURDIENA and QORDIENA, both "tick") are one word: the
// first keeps the other as an alternative and takes its better tier.
for (const fam of families.values()) {
  for (const w of [...fam.values()]) {
    if (!fam.has(w.word)) continue;
    for (const a of w.alts) {
      const other = fam.get(a);
      if (!other || other === w || !other.alts.includes(w.word)) continue;
      for (const s of other.alts) if (s !== w.word && !w.alts.includes(s)) w.alts.push(s);
      if (other.tier !== null && (w.tier === null || other.tier < w.tier)) {
        w.tier = other.tier;
        w.points = pointsForTier(other.tier);
      }
      fam.delete(a);
    }
  }
  for (const w of fam.values()) w.alts = w.alts.filter((a) => !fam.has(a));
}

const radicals = (root: string) => root.split("-").map((r) => r.toLocaleUpperCase("mt"));
type Family = { root: string; words: GherqWord[]; ease: number };
const qualifying: Family[] = [];
for (const [root, fam] of families) {
  const words = [...fam.values()].map(({ tier: _t, ...w }) => w);
  // Stars count core words only; rare (bonus) words come on top.
  const core = words.filter((w) => w.points !== 3).length;
  const ones = words.filter((w) => w.points === 1).length;
  if (core < MIN_WORDS || core > MAX_WORDS || ones < MIN_ONE_POINT) continue;
  if (root === EXAMPLE_ROOT_KEY) continue; // shown in full on the how-to-play page
  if (!isSimpleRoot(radicals(root))) continue; // plain three-letter roots only
  qualifying.push({ root, words, ease: ones / core });
}
console.log(`${lexemes.length} dictionary words -> ${Object.keys(lexicon).length} lexicon spellings, ${families.size} roots, ${qualifying.length} qualifying (${MIN_WORDS}–${MAX_WORDS} core words, ≥${MIN_ONE_POINT} worth 1 point)`);

/* ---------- 3. schedule ---------- */
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED);
const pool = [...qualifying];
for (let i = pool.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [pool[i], pool[j]] = [pool[j], pool[i]];
}

// Weekday (0 = Monday) of each day, counted from the epoch.
const [y, m, d] = GHERQ_EPOCH.split("-").map(Number);
const epochWeekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
const weekday = (day: number) => (epochWeekday + day) % 7;
const shares = (a: string, b: string) => radicals(a).some((r) => radicals(b).includes(r));

// A root may come back after ROOT_COOLDOWN days, so the roots can fill any number of days.
const days = DAYS;
if (pool.length <= ROOT_COOLDOWN) throw new Error(`only ${pool.length} qualifying roots: a ${ROOT_COOLDOWN}-day cooldown needs more`);

/**
 * One greedy pass. Radicals like Ħ sit in a big share of roots, so at each step the roots
 * carrying the most-remaining radicals go first (when they don't clash with yesterday), with
 * the weekday's target ease as the tie-break. Returns the order and its number of clashes.
 */
const familyOf = new Map(qualifying.map((f) => [f.root, f]));
const pinned: (Family | null)[] = previous.map((p) => {
  const key = p.root.join("-").toLocaleLowerCase("mt");
  const f = familyOf.get(key);
  if (f) return f;
  if (p.day < FROM) return { root: key, words: p.words, ease: 0 }; // frozen: copied as it is below
  return null; // replaced below
});
// A future day whose root no longer qualifies (the dictionary's levels changed: TQAL went to tier 4,
// 2026-12-19) gets another qualifying root: not played within ROOT_COOLDOWN days either side, sharing no
// radical with the day before or after, as close to the weekday's target ease as possible. Other days keep theirs.
for (let day = 0; day < pinned.length; day++) {
  if (pinned[day]) continue;
  const want = 0.8 - (weekday(day) / 6) * 0.6;
  const near = (f: Family) => pinned.some((g, d) => g === f && Math.abs(d - day) < ROOT_COOLDOWN);
  const next = familyOf.get(previous[day + 1]?.root.join("-").toLocaleLowerCase("mt") ?? "");
  const best = qualifying
    .filter((f) => !near(f) && !(pinned[day - 1] && shares(f.root, pinned[day - 1]!.root)) && !(next && shares(f.root, next.root)))
    .sort((x, y) => Math.abs(x.ease - want) - Math.abs(y.ease - want))[0];
  if (!best) throw new Error(`day ${day}: no root can replace ${previous[day].root.join("-")}`);
  console.log(`day ${day}: ${previous[day].root.join("-").toLocaleLowerCase("mt")} no longer qualifies, now ${best.root}`);
  pinned[day] = best;
}

function schedule(order: Family[]): { picked: Family[]; clashes: number } {
  const picked: Family[] = [...(pinned as Family[])];
  const lastDay = new Map<Family, number>();
  pinned.forEach((f, day) => lastDay.set(f!, day));
  let clashes = 0;
  for (let day = pinned.length; day < days; day++) {
    const want = 0.8 - (weekday(day) / 6) * 0.6; // Monday easiest … Sunday richest
    const prev = picked[day - 1];
    // Roots past their cooldown, the longest unplayed first (never played before all others).
    const free = order
      .filter((f) => !lastDay.has(f) || day - lastDay.get(f)! >= ROOT_COOLDOWN)
      .sort((a, b) => (lastDay.get(a) ?? -Infinity) - (lastDay.get(b) ?? -Infinity));
    const oldest = lastDay.get(free[0]) ?? -Infinity;
    const round = free.filter((f) => (lastDay.get(f) ?? -Infinity) === oldest || (oldest !== -Infinity && lastDay.get(f)! < oldest + 40));
    const load = new Map<string, number>();
    for (const f of round) for (const r of radicals(f.root)) load.set(r, (load.get(r) ?? 0) + 1);
    const weight = (f: Family) => Math.max(...radicals(f.root).map((r) => load.get(r) ?? 0));
    let candidates = round.filter((f) => !prev || !shares(f.root, prev.root));
    if (!candidates.length) candidates = free.filter((f) => !prev || !shares(f.root, prev.root));
    if (!candidates.length) {
      candidates = free;
      clashes++;
    }
    const best = candidates
      .slice(0, 40)
      .sort((x, y) => weight(y) - weight(x) || Math.abs(x.ease - want) - Math.abs(y.ease - want))[0];
    lastDay.set(best, day);
    picked.push(best);
  }
  return { picked, clashes };
}

let best = schedule(pool);
for (let attempt = 0; attempt < 400 && best.clashes > 0; attempt++) {
  const order = [...pool];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const next = schedule(order);
  if (next.clashes < best.clashes) best = next;
}
const chosen = best.picked;

const puzzles: GherqPuzzle[] = chosen.map((f, day) => {
  if (day < frozen.length) return frozen[day];
  const words = [...f.words].sort((a, b) => len(a.word) - len(b.word) || a.word.localeCompare(b.word, "mt"));
  return {
    day,
    root: radicals(f.root),
    words,
  };
});

const errors = validateGherq(puzzles, lexicon);
if (errors.length) {
  console.error(errors.slice(0, 20).join("\n"));
  process.exit(1);
}
const consecutiveShared = puzzles.filter((p, i) => i > 0 && shares(p.root.join("-").toLocaleLowerCase("mt"), puzzles[i - 1].root.join("-").toLocaleLowerCase("mt"))).length;
writeFileSync(new URL("../data/gherq/puzzles.json", import.meta.url), JSON.stringify(puzzles) + "\n");
writeFileSync(new URL("../data/gherq/lexicon.json", import.meta.url), JSON.stringify(lexicon) + "\n");

const forms: Forms = {};
for (const p of puzzles) {
  const key = p.root.join("-").toLocaleLowerCase("mt");
  for (const w of p.words)
    for (const s of [w.word, ...w.alts])
      for (const [form, kind] of Object.entries(wordforms[s] ?? {})) {
        // a headword with a root answers for itself; one without (TIFLA) still gets the hint
        if ((form in lexicon && lexicon[form] !== null) || !okSpelling(form)) continue;
        (forms[form] ??= {})[key] ??= kind;
      }
}
writeFileSync(new URL("../data/gherq/forms.json", import.meta.url), JSON.stringify(forms) + "\n");
console.log(`forms.json: ${Object.keys(forms).length} forms`);
console.log(
  `Wrote ${puzzles.length} days to data/gherq/puzzles.json (days 0–${frozen.length - 1} kept as they were)${puzzles.length < DAYS ? ` (only ${pool.length} qualifying roots, and roots can't repeat within 365 days)` : ""}; consecutive days sharing a radical: ${consecutiveShared}.`,
);
