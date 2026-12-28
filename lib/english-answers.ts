import type { Entry } from "./dizzjunarju-book";

/**
 * The words that answer a search such as "water in Maltese" on their own (the user, 2026-12-28): their page says
 * "Water in Maltese is ilma." under the word, and its title says so too. An English word has one when it is among the
 * commonest, one everyday word (levels 1 to 3) has it as its first meaning, and no other very common word means
 * it as well. Verbs have none: their headword is "he wrote", not "write". English words with several answers
 * (light, close) are for pages of their own. Exceptions: data/source/english-answers.json.
 */
export type EnglishLists = { skip: string[]; also: string[] };

/** How many of the commonest English words are looked at. */
export const COMMON = 3000;

const EVERYDAY = 3;
const VERY_COMMON = 2;
const KINDS = new Set(["n.", "n.m.", "n.f.", "aġġ.", "avv.", "num."]);

const meanings = (gloss: string) => gloss.split(";").map((m) => m.trim().replace(/^(a|an|the) /i, "")).filter(Boolean);
/** "to rent (a car), to hire" -> rent, hire */
const words = (meaning: string) => meaning.toLowerCase().replace(/\s*\([^)]*\)/g, "").split(",").map((m) => m.trim().replace(/^to /, "")).filter(Boolean);

/** Entry (by position) -> the English word it answers, as its meaning writes it (August). `common`: commonest first. */
export function englishAnswers(ents: readonly Entry[], common: readonly string[], lists: EnglishLists, never: (word: string) => boolean): Map<number, string> {
  const first = new Map<string, number[]>();
  const later = new Map<string, number[]>();
  ents.forEach((e, i) =>
    meanings(e.gloss).forEach((m, k) => {
      const into = k === 0 ? first : later;
      for (const w of new Set(words(m))) into.set(w, [...(into.get(w) ?? []), i]);
    }),
  );
  const skip = new Set(lists.skip);
  const also = new Set(lists.also);
  const out = new Map<number, string>();
  for (const w of common.slice(0, COMMON)) {
    if (skip.has(w)) continue;
    const all = (first.get(w) ?? []).filter((i) => ents[i].tier <= EVERYDAY);
    const [i, second] = all.filter((j) => ents[j].pos !== "v.");
    if (i === undefined || second !== undefined || out.has(i)) continue;
    const e = ents[i];
    const meaning = meanings(e.gloss)[0];
    if (!KINDS.has(e.pos) || e.archaic || never(e.w) || meaning.toLowerCase() !== w) continue;
    if (!also.has(w)) {
      // a verb of the same root is the same idea (love, to love); one of another may not be (a ring, to ring)
      if (all.some((j) => j !== i && (!e.root || ents[j].root !== e.root))) continue;
      if ((later.get(w) ?? []).some((j) => j !== i && ents[j].tier <= VERY_COMMON)) continue;
    }
    out.set(i, meaning);
  }
  return out;
}
