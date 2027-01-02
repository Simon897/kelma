import type { Lang } from "./i18n";
import { SUGGEST_URL, DRAFTS } from "./site";
import { KEYS, readJSON, writeJSON } from "./storage";

export type RejectedGame = "kelma" | "sellum";

/** Words this device has already reported, so one player retyping a word counts once. */
const MAX_REMEMBERED = 300;

/**
 * Reports a guess the game refused ("not in the word list") so missing words can be found.
 * It goes to the suggestion box's Apps Script (scripts/suggestion-box.gs), which counts it on
 * the "Rejected guesses" tab. Anonymous: only the word, the game and the site language are sent.
 * Fire and forget: nothing waits for it, and a failure is silent.
 */
export function reportRejected(word: string, game: RejectedGame, lang: Lang): void {
  if (typeof window === "undefined" || !SUGGEST_URL) return;
  const sent = readJSON<string[]>(KEYS.rejectedSent) ?? [];
  if (sent.includes(word)) return;
  writeJSON(KEYS.rejectedSent, [...sent, word].slice(-MAX_REMEMBERED));
  if (process.env.NODE_ENV === "development" || DRAFTS) {
    console.debug("[rejected]", word, game);
    return;
  }
  try {
    // A form-encoded body keeps this a "simple" request; no-cors because the reply isn't needed.
    void fetch(SUGGEST_URL, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      body: new URLSearchParams({ kind: "rejected", word, game, lang }),
    }).catch(() => {});
  } catch {
    /* offline or blocked: ignore */
  }
}
