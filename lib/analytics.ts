import { SITE_URL, SUGGEST_URL, DRAFTS } from "./site";

/**
 * Finished games, counted per day in the user's Google Sheet (their yes, 2026-12-26): the "Game totals" tab,
 * written by scripts/suggestion-box.gs. Anonymous: the game and its result are sent, nothing about the player.
 * (Visits are Cloudflare Web Analytics, components/VisitorCount.tsx, which can't take events like these.)
 *
 * `game_end` must fire exactly once per finished game: the caller only fires it when stats.recordGame()
 * actually records. Għerq has no single end, so it can fire twice in a day: `first` when the player leaves
 * with a word found, and `finished` when they reach five stars or give up (often both at once).
 */
export type AnalyticsEvent = {
  game_end:
    | { game: "kelma"; day: number; word: string; won: boolean; guesses: number }
    | { game: "sellum"; day: number; won: boolean; livesLeft: number; steps: number }
    | { game: "gherq"; day: number; stars: number; found: number; total: number; hints: number; revealed: boolean; first: boolean; finished: boolean }
    | { game: "fil"; week: number; hints: number; bonus: number };
};

/**
 * What the sheet needs. `score` is what it averages: guesses in a won Kelma, lives left in Sellum, stars in
 * Għerq, hints in Kobba. It is left out when there is nothing to average.
 */
export function gameTotals(p: AnalyticsEvent["game_end"]): Record<string, string> {
  const row = (played: boolean, finished: boolean, won: boolean, score: number | null) => ({
    kind: "game",
    game: p.game,
    played: played ? "1" : "0",
    finished: finished ? "1" : "0",
    won: won ? "1" : "0",
    ...(score === null ? {} : { score: String(score) }),
  });
  switch (p.game) {
    case "kelma":
      return row(true, true, p.won, p.won ? p.guesses : null);
    case "sellum":
      return row(true, true, p.won, p.livesLeft);
    case "gherq":
      return row(p.first, p.finished, p.finished && p.stars === 5, p.finished ? p.stars : null);
    case "fil":
      return row(true, true, false, p.hints);
  }
}

export function track<E extends keyof AnalyticsEvent>(event: E, props: AnalyticsEvent[E]): void {
  if (process.env.NODE_ENV === "development" || DRAFTS) {
    console.debug("[track]", event, props);
    return;
  }
  // Only the real site counts: not a build opened on a computer to test it.
  if (typeof window === "undefined" || !SUGGEST_URL || window.location?.host !== new URL(SITE_URL).host) return;
  try {
    // As in lib/rejected-words.ts: a "simple" request, whose reply isn't needed. keepalive lets it finish
    // when the page is closing.
    void fetch(SUGGEST_URL, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      body: new URLSearchParams(gameTotals(props)),
    }).catch(() => {});
  } catch {
    /* offline or blocked: ignore */
  }
}
