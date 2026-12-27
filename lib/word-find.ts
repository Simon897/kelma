import { explainForm, normalise, searchExact, type Entry, type ExactResult } from "./dizzjunarju-book";
import { wordHref } from "./word-href";

/** One suggestion under a word page's search box. */
export interface Found {
  w: string;
  hn: number;
  pos: string;
  gloss: string;
  /** the form that was typed, where it isn't the headword (kotba, for ktieb) */
  via?: string;
  /** what the verb form that was typed means: “I wrote” or “you wrote” (one person), for ktibt */
  means?: string;
}

/** What a word page's search box offers for what was typed (components/dizzjunarju/WordSearch.tsx). */
export function findWords(ents: Entry[], typed: string, limit = 5): { found: Found[]; guess: boolean; r: ExactResult } {
  const r = searchExact(ents, typed, limit);
  const guess = !r.hits.length && !!r.vowel?.length;
  const found = (guess ? r.vowel! : r.hits).map((i) => {
    const { w, hn, pos, gloss } = ents[i];
    return { w, hn, pos, gloss, via: r.via[i], means: explainForm(ents[i], typed) || undefined };
  });
  return { found, guess, r };
}

/**
 * Where Enter goes: the best match's page. For a spelling shared by several words that is the page listing
 * them all (għajn, not għajn¹), since nothing typed says which one is meant.
 */
export const enterHref = (best: Found, typed: string) =>
  wordHref(best.w, best.hn && normalise(best.w) === normalise(typed.trim()) ? 0 : best.hn);
