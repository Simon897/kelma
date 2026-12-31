/**
 * The addresses of the dictionary's word pages (the user, 2026-12-19): /dizzjunarju/<word as spelt>, with
 * -1, -2 for words spelt the same, which also share a page at the bare spelling listing each of them.
 * Spelling is kept exactly, capitals included (Ingliż and ingliż are different words), as Wiktionary does.
 * Permanent once the site is live: changing it breaks every link and search result.
 *
 * Safe in client code: no data, only the address rules.
 */
import { BASE_PATH } from "./site";

/** The address part: the word, or word-n for the n-th of the words spelt the same (hn > 0). */
export const wordSlug = (w: string, hn = 0) => (hn ? `${w}-${hn}` : w);

/**
 * A word's page (hn > 0 for one of the words spelt the same), or with hn 0 the page of the spelling: the
 * word itself, or the list of the words spelt so. Use it with a plain <a>, not next/link: word pages are
 * built without Next's client-side navigation files (to keep the site small), so next/link would fetch
 * files that are not there.
 */
export const wordHref = (w: string, hn = 0) => `${BASE_PATH}/dizzjunarju/${encodeURIComponent(wordSlug(w, hn))}`;

/** The page of an English word with several answers (lib/english-page.ts): "/en/in-maltese/light". Permanent too. */
export const englishPath = (en: string) => `/en/in-maltese/${encodeURIComponent(en)}`;
export const englishHref = (en: string) => BASE_PATH + englishPath(en);

/** "100 common Maltese words" (lib/common-words.ts), in English only. Permanent too. */
export const COMMON_PATH = "/en/common-maltese-words";

/** A slug back to its spelling and number, or null when it doesn't have the shape of one. */
export function parseWordSlug(slug: string): [string, number] | null {
  if (!slug) return null;
  const m = /^(.+)-([1-9]\d*)$/.exec(slug);
  return m ? [m[1], Number(m[2])] : [slug, 0];
}
