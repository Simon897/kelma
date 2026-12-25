/**
 * Finished games. Where they are counted is still to be chosen, so this is a no-op. (Visits are
 * Cloudflare Web Analytics, components/VisitorCount.tsx, which can't take events like these.)
 * `game_end` must fire exactly once per finished
 * game: the caller only fires it when stats.recordGame() actually records.
 */
export type AnalyticsEvent = {
  game_end:
    | { game: "kelma"; day: number; word: string; won: boolean; guesses: number }
    | { game: "sellum"; day: number; won: boolean; livesLeft: number; steps: number }
    | { game: "gherq"; day: number; stars: number; found: number; total: number; hints: number; revealed: boolean }
    | { game: "fil"; week: number; hints: number; bonus: number };
};

export function track<E extends keyof AnalyticsEvent>(event: E, props: AnalyticsEvent[E]): void {
  if (process.env.NODE_ENV === "development") console.debug("[track]", event, props);
}
