/**
 * The Dizzjunarju's A–Z index (/dizzjunarju/a-z, /dizzjunarju/a-z/<letter>): every word page as a plain
 * link, letter by letter, so search engines (and readers) reach every word from one page linked in the
 * footer (the user's decision, 2026-12-20). Read at build time only.
 *
 * Letters are the book's own (lib/dizzjunarju-book.ts ALPHABET, 30 of them: għ and ie are letters, ġ comes
 * before g, ż before z), and so is the order within a letter (buildEntries). A letter too long for one light
 * page is split into numbered pages (/dizzjunarju/a-z/t/2).
 */
import { ALPHABET } from "./dizzjunarju-book";
import { bookEntries, isCanonical } from "./word-page";
export { AZ, azHref, azSlug, azUrl, letterLabel } from "./az-href";

/**
 * A letter page holds at most this many links; a longer letter is split evenly. Measured 2026-12-20: about
 * 85 bytes of HTML a link plus 11 KB a page, so 1,200 stays near 110 KB; only t (1,726) is split, in two.
 */
export const AZ_PER_PAGE = 1200;

/** One link on a letter page: [word, number]. With number 0 and a shared spelling it is the spelling's page. */
export type AzItem = [w: string, hn: number];
export type AzLetter = { letter: string; count: number; pages: number };
export type AzPageData = {
  letter: string;
  /** 1-based; `pages` is how many the letter has */
  page: number;
  pages: number;
  /** the letter's number of links, and where this page's run starts (0-based) */
  count: number;
  from: number;
  items: AzItem[];
  /** every letter, for the strip at the top */
  letters: AzLetter[];
  prev: [letter: string, page: number] | null;
  next: [letter: string, page: number] | null;
};

let built: Map<string, AzItem[]> | null = null;
/**
 * Each letter's links in book order: every entry once, and, before the first entry of a shared spelling,
 * the spelling's own page when it is the one search engines should use (ingliż, not its twin Ingliż).
 */
function byLetter(): Map<string, AzItem[]> {
  if (built) return built;
  const { ents, spellings } = bookEntries();
  const out = new Map<string, AzItem[]>(ALPHABET.map((l) => [l, []]));
  const done = new Set<readonly number[]>();
  for (const e of ents) {
    const list = out.get(e.letter)!;
    const group = e.hn > 0 ? spellings.get(e.w) : undefined;
    if (group && !done.has(group)) {
      done.add(group);
      const canonical = [...new Set(group.map((i) => ents[i].w))].find((w) => isCanonical(w));
      if (canonical) list.push([canonical, 0]);
    }
    list.push([e.w, e.hn]);
  }
  built = out;
  return out;
}

/** A letter as its address part arrives: encoded on the dev server (%C4%A7), as spelt in the build (ħ). */
export function letterOf(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

const pagesOf = (n: number) => Math.max(1, Math.ceil(n / AZ_PER_PAGE));

/** Every letter with how many links it has and over how many pages, in alphabet order. */
export function azLetters(): AzLetter[] {
  return [...byLetter()].map(([letter, items]) => ({ letter, count: items.length, pages: pagesOf(items.length) }));
}

/** Every index address part, for generateStaticParams and the sitemap: [letter, page]. */
export function azPages(): [letter: string, page: number][] {
  return azLetters().flatMap(({ letter, pages }) => Array.from({ length: pages }, (_, i) => [letter, i + 1] as [string, number]));
}

/** A letter page's data, or null. A split letter's pages differ by at most one link. */
export function azPage(letter: string, page = 1): AzPageData | null {
  const items = byLetter().get(letter);
  if (!items) return null;
  const pages = pagesOf(items.length);
  if (!Number.isInteger(page) || page < 1 || page > pages) return null;
  const from = Math.floor(((page - 1) * items.length) / pages);
  const to = Math.floor((page * items.length) / pages);
  const all = azPages();
  const at = all.findIndex(([l, p]) => l === letter && p === page);
  return {
    letter,
    page,
    pages,
    count: items.length,
    from,
    items: items.slice(from, to),
    letters: azLetters(),
    prev: all[at - 1] ?? null,
    next: all[at + 1] ?? null,
  };
}
