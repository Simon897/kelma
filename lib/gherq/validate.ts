import { isBonus, rootKey, type GherqPuzzle, type Lexicon } from "./game.ts";

/** Core words (the ones the stars count) per puzzle; bonus words come on top. */
// Loosened 2026-12-08 (the user: "Yes, do that"): only 57 roots passed 6–20 words, 3 one-point words and
// plain roots, so Għerq ran out after 57 days. Now 5–25, 2, J/W roots allowed, and a root may return
// after 120 days.
export const MIN_WORDS = 5;
export const MAX_WORDS = 25;
export const MIN_ONE_POINT = 2;
/** Days before a root may come back. */
export const ROOT_COOLDOWN = 120;

/**
 * Three-letter roots make puzzles. A J or W anywhere is allowed (since 2026-12-08: ĦIEN from Ħ-J-N,
 * MEXA from M-X-J), but not the glottal stop ', which leaves no letter to see in the words.
 */
export function isSimpleRoot(root: string[]): boolean {
  return root.length === 3 && !root.includes("'");
}

/** Build-time checks for data/gherq/puzzles.json. Returns a list of problems (empty = OK). */
export function validateGherq(puzzles: GherqPuzzle[], lexicon: Lexicon): string[] {
  const errors: string[] = [];
  if (!Array.isArray(puzzles) || puzzles.length === 0) return ["gherq: puzzles must be a non-empty array"];

  const days = puzzles.map((p) => p.day).sort((a, b) => a - b);
  days.forEach((d, i) => {
    if (d !== i) errors.push(`gherq: days must run 0..${days.length - 1} with no repeats or gaps (found ${d} at position ${i})`);
  });

  const lastSeen = new Map<string, number>();
  for (const p of [...puzzles].sort((a, b) => a.day - b.day)) {
    const at = `gherq day ${p.day} (${p.root?.join("-")})`;
    const key = rootKey(p.root ?? []);
    if (!isSimpleRoot(p.root ?? [])) errors.push(`${at}: only three-letter roots without '`);
    const prev = lastSeen.get(key);
    if (prev !== undefined && p.day - prev < ROOT_COOLDOWN) errors.push(`${at}: root repeats within ${ROOT_COOLDOWN} days (day ${prev})`);
    lastSeen.set(key, p.day);

    const words = p.words ?? [];
    const core = words.filter((w) => !isBonus(w)).length;
    if (core < MIN_WORDS || core > MAX_WORDS) errors.push(`${at}: has ${core} core words, needs ${MIN_WORDS}–${MAX_WORDS}`);
    if (words.filter((w) => w.points === 1).length < MIN_ONE_POINT) errors.push(`${at}: needs at least ${MIN_ONE_POINT} one-point words`);

    const spellings = new Set<string>();
    for (const w of words) {
      if (![1, 2, 3].includes(w.points)) errors.push(`${at}: ${w.word} has points ${w.points}, must be 1, 2 or 3`);
      if (!w.gloss?.trim()) errors.push(`${at}: ${w.word} has no gloss`);
      for (const s of [w.word, ...(w.alts ?? [])]) {
        if (spellings.has(s)) errors.push(`${at}: ${s} appears twice (counting alternative spellings)`);
        spellings.add(s);
        const roots = lexicon[s];
        const list = roots == null ? [] : Array.isArray(roots) ? roots : [roots];
        if (!(s in lexicon)) errors.push(`${at}: ${s} is not in lexicon.json`);
        else if (!list.includes(key)) errors.push(`${at}: lexicon.json doesn't give ${s} the root ${key}`);
      }
    }
  }
  return errors;
}
