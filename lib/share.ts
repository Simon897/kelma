import type { Lang } from "./i18n";
import { href, type PageKey } from "./routes";
import { SITE_URL } from "./site";
import { MAX_GUESSES, scoreGuess, type LetterState } from "./game";

const EMOJI: Record<"normal" | "contrast", Record<LetterState, string>> = {
  normal: { correct: "🟩", present: "🟨", absent: "⬜" },
  contrast: { correct: "🟧", present: "🟦", absent: "⬜" },
};

/** The last line of every copied result: the game's own address, so whoever reads it can play (the user, 2026-12-26). */
export const shareLink = (page: PageKey, lang: Lang) => `${SITE_URL}${href(page, lang)}`;

export function shareText(opts: {
  day: number;
  guesses: string[];
  solution: string;
  won: boolean;
  highContrast: boolean;
  link: string;
}): string {
  const set = EMOJI[opts.highContrast ? "contrast" : "normal"];
  const score = opts.won ? `${opts.guesses.length}/${MAX_GUESSES}` : `X/${MAX_GUESSES}`;
  const rows = opts.guesses.map((g) => scoreGuess(g, opts.solution).map((s) => set[s]).join(""));
  return [`Kelma #${opts.day + 1} ${score}`, ...rows, opts.link].join("\n");
}
