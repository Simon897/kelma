import type { Lang } from "./i18n";
import { href } from "./routes";
import { BASE_PATH } from "./site";

const MARK = "#suggest=";
const SMALL = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/**
 * "Report a mistake" on a word's page: the dictionary's suggestion box with the word filled in, its small
 * number included (għajn²), so a report says which of the words spelt the same it is about.
 * After the #, not as ?word=, so search engines don't see a second address for each of the 20,000 words.
 */
export const reportHref = (lang: Lang, w: string, hn = 0) =>
  `${BASE_PATH}${href("dizzjunarju", lang)}${MARK}${encodeURIComponent(w + (hn ? String(hn).replace(/\d/g, (n) => SMALL[Number(n)]) : ""))}`;

/** The word in an address made by reportHref, or null. */
export function reportedWord(hash: string): string | null {
  if (!hash.startsWith(MARK)) return null;
  try {
    return decodeURIComponent(hash.slice(MARK.length)).trim().slice(0, 60) || null;
  } catch {
    return null; // a cut or mistyped address
  }
}
