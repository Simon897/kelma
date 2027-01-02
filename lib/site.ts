/**
 * Where the site lives. Both come from the GitHub Pages workflow (actions/configure-pages):
 * - on simon897.github.io/kelma: base path "/kelma", URL "https://simon897.github.io/kelma"
 * - on a custom domain: base path "", URL "https://your-domain"
 * Locally they default to the root.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kelmtejn.mt";

/**
 * The site is Kelmtejn ("a couple of words", as in "ngħidu kelmtejn"; the user, 2026-12-11) at kelmtejn.mt.
 * Kelma is the name of its daily word game only. Storage keys and the repository keep "kelma".
 */
export const SITE_NAME = "Kelmtejn";

/**
 * "Over 20,000 words": the dictionary's size, rounded down to a whole thousand, for every text that mentions it
 * (the user, 2026-12-26: update it whenever words are added). tests/word-total.test.ts fails when it is out of date;
 * after changing it, redraw the Dizzjunarju's share picture: node scripts/share-images/render.mjs dizzjunarju
 */
export const WORD_TOTAL = "20,000";

/**
 * Whether search engines may list the site: yes since 2026-12-25 (the user, ahead of announcing it, because
 * indexing takes time). When false, every page asks search engines not to index it, robots.txt names no
 * sitemap, and the sitemap is empty. Crawling stays allowed either way, on purpose: a crawler that may not
 * fetch a page never sees its noindex, and can still list the address if it finds a link to it.
 */
export const LAUNCHED = true;

/**
 * The test site shows work that is waiting for the user's yes (expressions in data/source/idioms.json), marked as a draft, and asks search
 * engines to stay away. Nothing done there is counted in the statistics. Off unless the build is told otherwise, so nothing unapproved can reach kelmtejn.mt.
 */
export const DRAFTS = process.env.NEXT_PUBLIC_DRAFTS === "1";

/** Whether the site has "Idjomi u Qwiel": its home section, footer link and place in the sitemap. The user has approved some (2027-01-01); false only while there are none (tests/idioms.test.ts). */
export const IDIOMS_ON: boolean = true;

/** Prefix a public/ file path with the base path. next/link and next/font do this themselves. */
export function asset(path: string): string {
  return `${BASE_PATH}${path}`;
}

// Ġabra's own site (mlrs.research.um.edu.mt/resources/gabra/) has redirected to um.edu.mt since
// at least 29 Sep 2026. Point the credit at MLRS's GitHub, which hosts Ġabra's code, until it returns.
export const GABRA_URL = "https://github.com/MLRS";
export const LICENCE_URL = "https://creativecommons.org/licenses/by/4.0/";

// The English words the related-words table answers in advance (scripts/build-dizzjunarju-english.mjs):
// the commonest in FrequencyWords (CC BY-SA 4.0), kept to those Open English WordNet lists (CC BY 4.0).
export const FREQUENCY_WORDS_URL = "https://github.com/hermitdave/FrequencyWords";
export const BY_SA_URL = "https://creativecommons.org/licenses/by-sa/4.0/";
export const WORDNET_URL = "https://en-word.net/";
// Verb tables Ġabra has wrong or incomplete (data/source/verb-tables.json) are Wiktionary's, CC BY-SA 4.0.
export const WIKTIONARY_URL = "https://en.wiktionary.org/wiki/Category:Maltese_verbs";

/**
 * The suggestion box's Google Apps Script web app (scripts/suggestion-box.gs explains the setup).
 * If it's empty the form shows an error instead of sending.
 */
export const SUGGEST_URL = "https://script.google.com/macros/s/AKfycbzxSlwO4DHT5U4Qiy2jZPl9gPsg9fGwWdBzxRxtv5IAJE0Irv8bwFjaafSZXApKC3o/exec";

/**
 * Cloudflare Web Analytics (the user's choice, 2026-12-25): counts page views and visits, without cookies.
 * This is the "token" in the snippet Cloudflare shows under Web Analytics → Manage site. It isn't a secret:
 * every page carries it. While it's empty, no page loads anything from Cloudflare.
 */
export const CLOUDFLARE_ANALYTICS_TOKEN = "baa5c877d5a84d97ba5919ad93f909f5";

/**
 * The Listen service, which reads a sentence aloud (services/listen/, on Cloudflare). While it's empty, canListen in
 * lib/listen.ts is false and no page offers to read a sentence.
 */
export const LISTEN_URL: string = "https://listen.kelmtejn.mt/";

/** Its address for the English of a whole sentence (lib/translate.ts). While it's empty, no page offers one. */
export const TRANSLATE_URL: string = "https://listen.kelmtejn.mt/translate";
