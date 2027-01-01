import { isOffered } from "./carousel";
import type { Lang } from "./i18n";
import { IDIOMS_ON } from "./site";

export type PageKey = "home" | "kelma" | "how" | "sellum" | "sellumHow" | "gherq" | "gherqHow" | "fil" | "dizzjunarju" | "about" | "privacy" | "history" | "myWords" | "malti" | "idioms";

const PATHS: Record<PageKey, Record<Lang, string>> = {
  home: { mt: "/", en: "/en" },
  kelma: { mt: "/kelma", en: "/en/kelma" },
  how: { mt: "/kif-tahdem", en: "/en/how-it-works" },
  sellum: { mt: "/sellum", en: "/en/sellum" },
  sellumHow: { mt: "/sellum/kif-tahdem", en: "/en/sellum/how-it-works" },
  gherq: { mt: "/gherq", en: "/en/gherq" },
  gherqHow: { mt: "/gherq/kif-tahdem", en: "/en/gherq/how-it-works" },
  fil: { mt: "/kobba", en: "/en/kobba" }, // Kobba (called Fil in the code); /fil forwards here
  dizzjunarju: { mt: "/dizzjunarju", en: "/en/dizzjunarju" },
  about: { mt: "/about", en: "/en/about" },
  privacy: { mt: "/privatezza", en: "/en/privacy" },
  history: { mt: "/storja", en: "/en/history" }, // the game history (personal, so not in INDEXED)
  malti: { mt: "/malti", en: "/en/maltese" }, // "Read and hear Maltese"
  idioms: { mt: "/idjomi", en: "/en/idioms" }, // "Idjomi u Qwiel"; each expression has a page under it (lib/idioms.ts)
  myWords: { mt: "/kliemi", en: "/en/my-words" }, // the reader's saved words (personal too)
};

export function href(page: PageKey, lang: Lang): string {
  return PATHS[page][lang];
}

/** hreflang alternates for a page pair. */
export function alternates(page: PageKey, lang: Lang) {
  return {
    canonical: PATHS[page][lang],
    languages: { mt: PATHS[page].mt, en: PATHS[page].en, "x-default": PATHS[page].mt },
  };
}

/** The pages search engines should find, in sitemap order (both languages of each). Kobba only while the site offers it. */
export const INDEXED: PageKey[] = ["home", "kelma", "sellum", "gherq", ...(isOffered("fil") ? (["fil"] as const) : []), "malti", ...(IDIOMS_ON ? (["idioms"] as const) : []), "dizzjunarju", "how", "sellumHow", "gherqHow", "about", "privacy"];
