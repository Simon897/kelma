import type { Lang } from "./i18n";
import type { PageKey } from "./routes";

/**
 * What the dictionary and the games are called in search results and browser tabs, before "· Kelmtejn"
 * (the user, 2026-12-26, who approved the Maltese too). Their own names (Dizzjunarju, Sellum) say nothing to someone who hasn't been here.
 * The home page's title is `homeTitle` in lib/i18n; the other pages pass their own to pageMetadata.
 */
export const SEO_TITLES: Record<Lang, Partial<Record<PageKey, string>>> = {
  mt: {
    dizzjunarju: "Dizzjunarju Malti–Ingliż",
    idioms: "Idjomi u qwiel Maltin, bit-tifsira", // REVIEW
    kelma: "Kelma: logħba tal-kliem bil-Malti kuljum",
    sellum: "Sellum: logħba tal-kliem bil-Malti kuljum",
    gherq: "Għerq: logħba tal-kliem bil-Malti kuljum",
    fil: "Kobba: logħba tal-kliem bil-Malti kuljum",
  },
  en: {
    dizzjunarju: "Maltese–English dictionary",
    idioms: "Maltese idioms and sayings, with meanings",
    kelma: "Kelma: daily Maltese word game",
    sellum: "Sellum: daily Maltese word ladder",
    gherq: "Għerq: daily Maltese word roots game",
    fil: "Kobba: daily Maltese word search",
  },
};
