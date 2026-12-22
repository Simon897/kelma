// Builds Kelma's answer list (one word a day, data/kelma/answers.json) from day FROM on.
//
//   node scripts/build-kelma.mjs [--from N] [days]   (FROM defaults to the list's length; days to 365)
//
// Days before FROM are never touched, so already-played puzzles and streaks stay valid. Pass the
// first day nobody has played yet (tomorrow's day index) to rebuild the rest.
//
// One list for everyone (the user's decision, 2026-12-08): everyday words any native speaker knows
// and a learner can reach. A word can be an answer when:
// - its main Dizzjunarju entry (data/dizzjunarju/words.json: the lowest tier, on a tie the one listed
//   first) is a noun or adjective (n., n.m., n.f., n.pl., aġġ.; not num.), and the card shows that
//   entry's meaning. So words the dictionary leaves out (PANEL, APRIL) never are, nor words that are
//   mostly verbs (ĦATAR is first "to elect"; its noun "stick" would puzzle players);
// - that entry is tier 1–3, and the word is in real use: at least MIN_USES per million words of
//   Maltese text (data/source/kelma-usage.json, from scripts/kelma-usage.mjs), so no DIENI;
// - the solver gets it in 6 guesses (data/source/kelma-difficulty.json, scripts/kelma-difficulty.mjs);
// - it is a valid guess, not a word of the day, not rejected by hand (data/source/kelma-rejected.json)
//   and not used on a kept day.
// Words approved by hand (data/source/kelma-approved.json) skip the dictionary, tier and usage checks
// and keep their own meaning, but still need the solver's 6 guesses. One marked "must": true (the user
// asked for it as an answer, 2026-12-13) is always picked; other approved words only fill spare days.
// The commonest words by use are picked; a seeded shuffle then spreads them over the days, mixing
// easy and harder ones.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { makeFormFirst } from "./lib/form-first.mjs";

const args = process.argv.slice(2);
const fromArg = args.indexOf("--from");
const FROM = fromArg >= 0 ? Number(args[fromArg + 1]) : null;
const DAYS = Number(args.filter((_, i) => i !== fromArg && i !== fromArg + 1)[0] ?? 365);
const SEED = 0x6b776f72; // "kwor"
const MAX_STEPS = 6;
const MAX_TIER = 3;
/** Uses per million words of Maltese text (Wikipedia and the Leipzig news and web collections). */
const MIN_USES = 0.5;

const read = (p) => JSON.parse(readFileSync(new URL(`../data/${p}`, import.meta.url), "utf8"));
const write = (p, data) => writeFileSync(new URL(`../data/${p}`, import.meta.url), JSON.stringify(data, null, 2) + "\n");

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The Dizzjunarju's main entry for each word that can be an answer (see above). */
export function dictionaryAnswers(rows) {
  const main = new Map();
  for (const [word, label, meaning, , tier] of rows) {
    if (!meaning) continue;
    const W = word.toUpperCase();
    if (Array.from(W).length !== 5 || !/^[A-ZĊĠĦŻ]+$/.test(W)) continue;
    const had = main.get(W);
    if (!had || tier < had.tier) main.set(W, { word: W, gloss: meaning, tier, nounOrAdj: /^(n\.|aġġ)/.test(label) });
  }
  return [...main.values()].filter((e) => e.nounOrAdj);
}

if (process.argv[1]?.endsWith("build-kelma.mjs")) {
  const approved = read("source/kelma-approved.json").map((a) => ({ word: a.word, tier: a.tier, gloss: a.gloss, approved: true, must: a.must === true }));
  const approvedWords = new Set(approved.map((a) => a.word));
  const candidates = [...dictionaryAnswers(read("dizzjunarju/words.json")).filter((c) => !approvedWords.has(c.word)), ...approved];
  const difficulty = new Map(read("source/kelma-difficulty.json").map((d) => [d.word, d]));
  const usage = read("source/kelma-usage.json");
  const guesses = new Set(read("kelma/valid-guesses.json"));
  const wordOfDay = new Set(read("kelma/word-of-day.json").map((e) => e.word.toLocaleUpperCase("mt")));
  const rejected = new Set(read("source/kelma-rejected.json").map((r) => r.word));
  const listFile = new URL("../data/kelma/answers.json", import.meta.url);
  const entries = (existsSync(listFile) ? read("kelma/answers.json") : []).slice(0, FROM ?? Infinity);
  const used = new Set(entries.map((e) => e.word));

  const rootOf = new Map();
  for (const l of read("source/lexemes.json")) if (l.root && !rootOf.has(l.word)) rootOf.set(l.word, l.root);

  const usable = candidates
    .filter(
      (c) =>
        guesses.has(c.word) &&
        !used.has(c.word) &&
        !wordOfDay.has(c.word) &&
        !rejected.has(c.word) &&
        (c.approved || (c.tier <= MAX_TIER && (usage[c.word] ?? 0) >= MIN_USES)),
    )
    .map((c) => {
      const d = difficulty.get(c.word);
      if (!d) throw new Error(`${c.word} has no difficulty score: run scripts/kelma-difficulty.mjs`);
      return { ...c, steps: d.steps, uses: usage[c.word] ?? 0 };
    })
    .filter((c) => c.steps <= MAX_STEPS);

  const need = DAYS - entries.length;
  const picked = usable.sort((a, b) => Number(!!b.must) - Number(!!a.must) || b.uses - a.uses || a.word.localeCompare(b.word)).slice(0, need);
  const left = approved.filter((a) => a.must && !used.has(a.word) && !picked.some((p) => p.word === a.word)).map((a) => a.word);
  if (left.length) console.log(`"must" words not picked (not a guess, too hard for the solver, or rejected): ${left.join(", ")}`);
  if (picked.length < need) throw new Error(`only ${picked.length} candidates for ${need} days`);

  // Two meanings are enough on a results card.
  // Everyday reading first: ĦADRA is "green (feminine of aħdar); a wedding party" (scripts/lib/form-first.mjs).
  const formFirst = makeFormFirst(read("dizzjunarju/form-first.json"), read("dizzjunarju/words.json"));
  const shortGloss = (g) => g.split(";").map((s) => s.trim()).filter(Boolean).slice(0, 2).join("; ");
  for (const c of shuffle(picked, mulberry32(SEED))) {
    const entry = { day: entries.length, word: c.word, gloss: shortGloss(formFirst(c.word, c.gloss)) };
    if (rootOf.has(c.word)) entry.root = rootOf.get(c.word);
    entries.push(entry);
  }
  write("kelma/answers.json", entries);
  const avg = picked.length ? (picked.reduce((s, c) => s + c.steps, 0) / picked.length).toFixed(2) : "-";
  const least = picked.length ? Math.min(...picked.map((c) => c.uses)) : "-";
  console.log(`answers: ${entries.length} days (${picked.length} new of ${usable.length} usable; solver average ${avg} guesses; least used ${least} per million)`);
}
