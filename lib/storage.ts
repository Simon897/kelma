/**
 * Safe localStorage. Quietly does nothing during server rendering, in private
 * browsing, or when storage is full or blocked.
 * Keys are permanent once launched: renaming one wipes every player's streak.
 */
export const KEYS = {
  /** Kelma's game and stats. Named "normali" from when Kelma had two modes (merged 2026-12-08); kept so saves carry over. */
  state: "kelma:normali:state",
  stats: "kelma:normali:stats",
  lang: "kelma:lang",
  settings: "kelma:settings",
  seenHelp: "kelma:seen-help",
  sellumState: "kelma:sellum:state",
  sellumStats: "kelma:sellum:stats",
  seenCarousel: "kelma:seen-carousel",
  gherqState: "kelma:gherq:state",
  gherqStats: "kelma:gherq:stats",
  /** Day whose game_end analytics event has been sent (once per day). */
  gherqTracked: "kelma:gherq:tracked",
  /** Day whose finish (five stars or gave up) has been sent. */
  gherqFinishSent: "kelma:gherq:finish-sent",
  /** Set on the first visit to Għerq: the home slide then previews today's root. */
  gherqVisited: "kelma:gherq:visited",
  /** One Kobba puzzle's progress, by puzzle number. The key says "week" because Kobba began weekly (permanent). */
  filState: (n: number) => `kelma:fil:week:${n}`,
  filSeenHelp: "kelma:fil:seen-help",
  /** Refused guesses this device has already reported (lib/rejected-words.ts). */
  rejectedSent: "kelma:rejected-sent",
  /** The game history: each day's results on this device, by Malta date (lib/history.ts). Added 2026-12-13. */
  history: "kelma:history",
  /** Dictionary searches that found nothing, already reported by this device (lib/missed-searches.ts). */
  missedSent: "kelma:missed-sent",
  /** The dictionary words the reader has saved (lib/my-words.ts). Added 2026-12-24. */
  myWords: "kelma:my-words",
  /** The word test, taken off the site on 2026-12-31. Nothing reads it now; never use the name for anything else. */
  wordTest: "kelma:word-test",
} as const;

export function readJSON<T>(key: string): T | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(key);
    return raw == null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or full: ignore */
  }
}

/** In sessionStorage: the dictionary book's opening has played in this tab. RootShell.tsx reads it before the first paint. */
export const BOOK_OPENED = "kelma:book-opened";
