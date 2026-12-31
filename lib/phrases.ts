/**
 * Words that mean something else together than one by one: jekk jogħġbok is "please", not "if it pleases you". Every meaning in
 * data/source/phrases.json has the user's yes.
 */
import phrases from "../data/source/phrases.json";
import { fold } from "./reader";

const key = (s: string) => fold(s.normalize("NFC").toLowerCase().replace(/[’‘`´]/g, "'"));
const KNOWN = phrases.map((p) => ({ words: p.mt.split(" ").map(key), en: p.en })).sort((a, b) => b.words.length - a.words.length);

/** The phrase that begins with the first of these words, the longest first. Maltese letters may be missing. */
export function phraseAt(words: string[]): { en: string; words: number } | undefined {
  const found = KNOWN.find((p) => p.words.every((w, i) => words[i] !== undefined && key(words[i]) === w));
  return found && { en: found.en, words: found.words.length };
}
