import type { Lang } from "./i18n";
import { href, type PageKey } from "./routes";

export type Tab = "dictionary" | "games" | "malti";

/** The pages besides the home page and the dictionary's own that have the tabs. The games, the word test and what belongs to them don't. */
const OTHERS: PageKey[] = ["myWords", "about", "privacy"];

/**
 * The tabs at the foot of a phone's screen (components/PhoneTabs.tsx), for an address on the site: `null` where there are
 * none, otherwise the tab the page belongs to ("" where it is none of the three).
 */
export function tabOf(pathname: string, lang: Lang): Tab | "" | null {
  const path = pathname.replace(/(.)\/$/, "$1");
  if (path === href("home", lang)) return "dictionary";
  if (path === href("malti", lang)) return "malti";
  // The word pages and the A–Z. Not the big book itself: it fills a phone's screen, and the tabs would cover the arrows that turn its
  // pages until its height leaves room for them (SINGLE_CHROME in DictionaryBook.tsx, and .dict-one in globals.css).
  if (path.startsWith(`${href("dizzjunarju", lang)}/`)) return "dictionary";
  return OTHERS.some((p) => path === href(p, lang)) ? "" : null;
}
