/**
 * Addresses of the Dizzjunarju's A–Z index (lib/word-index.ts): /dizzjunarju/a-z, /dizzjunarju/a-z/<letter>,
 * /dizzjunarju/a-z/<letter>/<page> from page 2. Kept apart from the index's data so links (the footer's, in
 * the browser) don't pull in the build-time word list.
 */
import { BASE_PATH, SITE_URL } from "./site";

/** The address part of the index under /dizzjunarju/ (never a word's: no word is spelt "a-z"). */
export const AZ = "a-z";

/** "GĦ", "IE", "Ċ": a letter as the book's tabs show it. */
export const letterLabel = (letter: string) => letter.toLocaleUpperCase("mt");

/** The address part under /dizzjunarju/: "a-z", "a-z/għ", "a-z/t/2" (not encoded). */
export const azSlug = (letter?: string, page = 1) => (letter == null ? AZ : page > 1 ? `${AZ}/${letter}/${page}` : `${AZ}/${letter}`);
const encoded = (letter?: string, page = 1) => azSlug(letter, page).split("/").map(encodeURIComponent).join("/");
/** A link to the index or one of its pages, encoded. */
export const azHref = (letter?: string, page = 1) => `${BASE_PATH}/dizzjunarju/${encoded(letter, page)}`;
/** Its full address, for canonicals, the sitemap and structured data. */
export const azUrl = (letter?: string, page = 1) => `${SITE_URL}/dizzjunarju/${encoded(letter, page)}`;
