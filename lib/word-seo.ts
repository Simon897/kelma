/**
 * What search engines and link previews read on a word page: its title, its description and its
 * structured data. English only, written from the entry's data (no Maltese is written here): the
 * meanings are English, and the page itself is the Maltese word's.
 *
 * Google's guidance followed (Search Central, checked 2026-12-20): a distinct, descriptive title per page,
 * with the site name once at the end; a description of the page's own content, generated from its data
 * on a large site; a self canonical as an absolute URL; BreadcrumbList structured data.
 */
import { en } from "./i18n/en";
import { href } from "./routes";
import { SITE_NAME, SITE_URL } from "./site";
import { wordPageUrl } from "./metadata";
import type { SpellingPageData, WordPageData } from "./word-page";
import { azUrl, letterLabel } from "./az-href";
import type { CommonGroup } from "./common-words";
import type { EnglishPageData } from "./english-page";
import type { AzLetter, AzPageData } from "./word-index";
import { COMMON_PATH, englishPath, wordSlug } from "./word-href";
import { plainMeaning } from "./plain-meaning";

/** Every word page's title ends so: what the site is, in the words people search for (the user, 2026-12-26), then its name. */
const SUFFIX = ` · Maltese dictionary · ${SITE_NAME}`;
/** The A–Z pages' titles say "Maltese words" already. */
const AZ_SUFFIX = ` · Dizzjunarju · ${SITE_NAME}`;
/** Titles longer than this are cut in results on most screens, so the meanings stop before it. */
export const TITLE_MAX = 60;
/** Results show about this much of a description (Google cuts it to the screen); the meanings stop before it. */
const DESCRIPTION_MAX = 160;

const POS = new Map(en.dictLegend as [string, string][]);
/** "n.f." -> "feminine noun"; "" when the book gives none. */
export const posName = (pos: string) => POS.get(pos) ?? "";

/** `s` cut at a word boundary to at most `n` characters, with an ellipsis when cut. */
function clip(s: string, n: number): string {
  if (s.length <= n) return s;
  if (n < 2) return "…";
  const cut = s.slice(0, n - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > n / 2 ? cut.slice(0, at) : cut).replace(/[\s,;:(]+$/, "")}…`;
}

/** As many meanings as fit in `room` characters, joined with commas; always at least (part of) the first. */
function fit(meanings: string[], room: number): string {
  let out = "";
  for (const m of meanings.map(plainMeaning)) {
    const next = out ? `${out}, ${m}` : m;
    if (next.length > room) break;
    out = next;
  }
  return out || clip(plainMeaning(meanings[0] ?? ""), room);
}

/** Below this many characters a meaning says nothing, so a long word's title runs past TITLE_MAX instead. */
const MIN_MEANING = 18;

/**
 * "kitba: writing · Maltese dictionary · Kelmtejn"; with `tag`, for words spelt the same
 * whose titles would match: "eżatt (adjective): exact · Maltese dictionary · Kelmtejn".
 */
export function wordTitle(w: string, meanings: string[], tag?: string): string {
  const head = tag ? `${w} (${tag})` : w;
  return `${head}: ${fit(meanings, Math.max(MIN_MEANING, TITLE_MAX - SUFFIX.length - head.length - 2))}${SUFFIX}`;
}

/** "Water in Maltese is": how the page and its description answer a search for the English word, before the Maltese one. */
export const answerLead = (english: string) => `${english[0].toUpperCase()}${english.slice(1)} in Maltese is`;
/** "ilma: water in Maltese · Kelmtejn", for a word that answers an English one on its own (lib/english-answers.ts). */
export const answerTitle = (w: string, english: string) => `${w}: ${english} in Maltese · ${SITE_NAME}`;

/** "Light in Maltese: dawl, ħafif, xegħel · Kelmtejn", for an English word with several answers (lib/english-page.ts). */
export const englishTitle = (en: string, words: string[]) => `${en[0].toUpperCase()}${en.slice(1)} in Maltese: ${words.join(", ")} · ${SITE_NAME}`;
/** The heading over an answer, inside a sentence's brackets: "From the bank (a cheque)" -> "from the bank, a cheque". */
export const senseInSentence = (sense: string) => sense[0].toLowerCase() + sense.slice(1).replace(/ \(([^)]*)\)/g, ", $1");
/** "Light in Maltese is dawl (what you see by), ħafif (not heavy) or xegħel (to switch on)." The page shows the same sentence. */
export function englishDescription(d: EnglishPageData): string {
  const parts = d.answers.map((a) => `${a.w} (${senseInSentence(a.sense)})`);
  return `${answerLead(d.en)} ${parts.slice(0, -1).join(", ")} or ${parts.at(-1)}.`;
}

/** Meanings joined with semicolons (as the book prints them), as many as fit in `room`. */
function meaningList(meanings: string[], room: number): string {
  let out = "";
  for (const m of meanings.map(plainMeaning)) {
    const next = out ? `${out}; ${m}` : m;
    if (next.length > room) break;
    out = next;
  }
  return (out || clip(plainMeaning(meanings[0] ?? ""), room)).replace(/\.$/, "");
}

/**
 * "kitba, Maltese feminine noun: writing; the act of writing; written text. Plural kitbiet. Root k-t-b,
 * like kiteb, kittieb, ktieb and more." A word that answers an English one says so first: "Water in Maltese is
 * ilma, masculine noun."
 */
export function wordDescription(d: WordPageData): string {
  const kind = [d.archaic ? "archaic" : "", "Maltese", posName(d.pos) || "word"].filter(Boolean).join(" ");
  const forms = new Map(d.forms);
  const extra = [
    forms.get("f") ? `Feminine ${forms.get("f")!.join(", ")}.` : "",
    forms.get("pl") ? `Plural ${forms.get("pl")!.join(", ")}.` : "",
    d.verbOf ? `Verbal noun of ${d.verbOf[0]}.` : "",
  ];
  const kin = [...new Set(d.family.map(([w]) => w).filter((w) => w !== d.w))];
  if (d.root) extra.push(`Root ${d.root}${kin.length ? `, like ${kin.slice(0, 3).join(", ")}${kin.length > 3 ? " and more" : ""}` : ""}.`);
  const tail = extra.filter(Boolean).join(" ");
  if (d.english && d.meanings.length === 1) return `${answerLead(d.english)} ${d.w}, ${posName(d.pos)}.${tail ? ` ${tail}` : ""}`;
  const head = d.english ? `${answerLead(d.english)} ${d.w}, ${posName(d.pos)}: ` : `${d.w}, ${kind}: `;
  const room = Math.max(60, DESCRIPTION_MAX - head.length - tail.length - 2);
  return `${head}${meaningList(d.meanings, room)}.${tail ? ` ${tail}` : ""}`;
}

/** "għajn (2 words): spring (water), eye · Maltese dictionary · Kelmtejn", from each word's first meaning. */
export function spellingTitle(w: string, firstMeanings: string[]): string {
  return wordTitle(w, firstMeanings, `${firstMeanings.length} words`);
}

/** "2 Maltese words are spelt għajn: 1. feminine noun, spring (water); source. 2. feminine noun, eye; the evil eye." */
export function spellingDescription(d: SpellingPageData): string {
  const head = `${d.words.length} Maltese words are spelt ${d.w}: `;
  const room = Math.max(40, Math.floor((DESCRIPTION_MAX - head.length) / d.words.length) - 6);
  const items = d.words.map(([, hn, pos, gloss]) => `${hn}. ${posName(pos) ? `${posName(pos)}, ` : ""}${meaningList(gloss.split(";").map((s) => s.trim()).filter(Boolean), room)}.`);
  return head + items.join(" ");
}

/** JSON for a <script type="application/ld+json">, with "<" escaped so the text can't close the script. */
export const ldJson = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

const HOME = `${SITE_URL}/`;
const DICT = `${SITE_URL}${href("dizzjunarju", "mt")}`;

/** Kelmtejn → Dizzjunarju → (A–Z →) the page, as on the page. */
function breadcrumb(url: string, name: string, between: [name: string, url: string][] = []) {
  const trail: [string, string][] = [[SITE_NAME, HOME], ["Dizzjunarju", DICT], ...between, [name, url]];
  return {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: trail.map(([n, item], i) => ({ "@type": "ListItem", position: i + 1, name: n, item })),
  };
}

/**
 * The word page's structured data: the page (in English, as built), its breadcrumb trail, and the word as a
 * schema.org DefinedTerm in the Dizzjunarju's DefinedTermSet. inLanguage sits on the page and the set,
 * the types that have it (schema.org gives DefinedTerm no inLanguage).
 */
export function wordJsonLd(d: WordPageData) {
  const url = wordPageUrl(wordSlug(d.w, d.hn));
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, url, name: d.title, inLanguage: "en", breadcrumb: { "@id": `${url}#breadcrumb` }, mainEntity: { "@id": `${url}#term` } },
      breadcrumb(url, d.w),
      {
        "@type": "DefinedTerm",
        "@id": `${url}#term`,
        name: d.w,
        description: plainMeaning(d.meanings.join("; ")),
        url,
        inDefinedTermSet: { "@type": "DefinedTermSet", "@id": `${DICT}#set`, name: "Dizzjunarju", url: DICT, inLanguage: ["mt", "en"] },
      },
    ],
  };
}

/** The structured data of an English word's page: the page, its trail, and its answers as DefinedTerms. */
export function englishJsonLd(d: EnglishPageData) {
  const url = SITE_URL + englishPath(d.en);
  const set = { "@id": `${DICT}#set` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, url, name: d.title, description: englishDescription(d), inLanguage: "en", breadcrumb: { "@id": `${url}#breadcrumb` } },
      breadcrumb(url, d.en),
      ...d.answers.map((a) => {
        const at = wordPageUrl(wordSlug(a.w, a.hn));
        return { "@type": "DefinedTerm", "@id": `${at}#term`, name: a.w, description: plainMeaning(a.meanings.join("; ")), url: at, inDefinedTermSet: set };
      }),
    ],
  };
}

export const COMMON_TITLE = `100 common Maltese words, with sound · ${SITE_NAME}`;
export const COMMON_DESCRIPTION = "Everyday Maltese words with their meanings in English and how they sound: grazzi (thank you), bonġu (good morning), ilma (water) and 97 more, in groups.";

/** The page of common words: the page, its trail, and its words as a list, each at its own page. */
export function commonJsonLd(groups: CommonGroup[]) {
  const url = SITE_URL + COMMON_PATH;
  const words = groups.flatMap((g) => g.words);
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, url, name: COMMON_TITLE, description: COMMON_DESCRIPTION, inLanguage: "en", breadcrumb: { "@id": `${url}#breadcrumb` } },
      breadcrumb(url, "100 common words"),
      { "@type": "ItemList", numberOfItems: words.length, itemListElement: words.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: `${x.w}: ${x.en}`, url: wordPageUrl(wordSlug(x.of ?? x.w, x.hn)) })) },
    ],
  };
}

/**
 * A spelling page's structured data: the page and its breadcrumb trail, at its canonical address (the
 * Ingliż page describes the ingliż page it points search engines to, as its canonical and og:url do).
 */
export function spellingJsonLd(d: SpellingPageData) {
  const url = wordPageUrl(d.canonical);
  return {
    "@context": "https://schema.org",
    // the name is this page's title, so it is left out where the address is another page's
    "@graph": [{ "@type": "WebPage", "@id": url, url, name: d.canonical === d.w ? d.title : undefined, inLanguage: "en", breadcrumb: { "@id": `${url}#breadcrumb` } }, breadcrumb(url, d.canonical)],
  };
}

/**
 * The home page's structured data: the site's name, for Google to show above its results. Google reads it
 * from the root address only (Search Central, "Site names", checked 2026-12-26), so /en doesn't carry it.
 */
export const siteJsonLd = () => ({ "@context": "https://schema.org", "@type": "WebSite", "@id": `${HOME}#website`, name: SITE_NAME, alternateName: "kelmtejn.mt", url: HOME, inLanguage: ["mt", "en"] });

/* ---------- the A–Z index ---------- */

const n = (x: number) => x.toLocaleString("en-GB");

/** "All Maltese words, A to Z · Dizzjunarju · Kelmtejn" */
export const azIndexTitle = () => `All Maltese words, A to Z${AZ_SUFFIX}`;
export function azIndexDescription(letters: AzLetter[]): string {
  const total = letters.reduce((s, l) => s + l.count, 0);
  return `Every word in the Dizzjunarju, Kelmtejn's Maltese–English dictionary: ${n(total)} pages, letter by letter from A to Z, with għ, ie, ċ, ġ, ħ and ż as the Maltese alphabet has them.`;
}

/** "Maltese words starting with GĦ · Dizzjunarju · Kelmtejn"; a split letter adds "(2/3)". */
export function azTitle(d: AzPageData): string {
  return `Maltese words starting with ${letterLabel(d.letter)}${d.pages > 1 ? ` (${d.page}/${d.pages})` : ""}${AZ_SUFFIX}`;
}
/** "310 Maltese words starting with GĦ, from għabex to għuxx, each with its page: meanings, forms, word family." */
export function azDescription(d: AzPageData): string {
  const first = d.items[0]?.[0] ?? "";
  const last = d.items.at(-1)?.[0] ?? "";
  const which = d.pages > 1 ? `Maltese words starting with ${letterLabel(d.letter)}, ${n(d.from + 1)}–${n(d.from + d.items.length)} of ${n(d.count)}` : `${n(d.count)} Maltese words starting with ${letterLabel(d.letter)}`;
  return `${which}, from ${first} to ${last}, in the Dizzjunarju: each with its own page of meanings, forms and word family.`;
}

/** The index page's structured data: the page and its breadcrumbs. */
export function azIndexJsonLd() {
  const url = azUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [{ "@type": "CollectionPage", "@id": url, url, name: azIndexTitle(), inLanguage: "en", breadcrumb: { "@id": `${url}#breadcrumb` } }, breadcrumb(url, "A–Z")],
  };
}
/** A letter page's: Kelmtejn → Dizzjunarju → A–Z → the letter (and its page number). */
export function azJsonLd(d: AzPageData) {
  const url = azUrl(d.letter, d.page);
  const name = letterLabel(d.letter) + (d.pages > 1 ? ` (${d.page}/${d.pages})` : "");
  return {
    "@context": "https://schema.org",
    "@graph": [{ "@type": "CollectionPage", "@id": url, url, name: azTitle(d), inLanguage: "en", breadcrumb: { "@id": `${url}#breadcrumb` } }, breadcrumb(url, name, [["A–Z", azUrl()]])],
  };
}
