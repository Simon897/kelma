import { withoutArticle, type ExactResult } from "./dizzjunarju-book";
import type { Lang } from "./i18n";
import { SUGGEST_URL, DRAFTS } from "./site";
import { KEYS, readJSON, writeJSON } from "./storage";

/** How long typing has to pause before a search counts as finished. */
export const MISSED_DELAY_MS = 2500;
/** Words this device has already reported, so one reader searching again counts once. */
const MAX_REMEMBERED = 300;
/** At most this many reports from one page visit: a stop on anything that types for a living. */
const MAX_PER_VISIT = 10;
let sentThisVisit = 0;

/** Typed nonsense that passes the letter test: keyboard rows. */
const KEYBOARD = ["qwert", "werty", "asdf", "sdfg", "zxcv", "hjkl", "uiop"];

/**
 * The word to report when a dictionary search found nothing, or null when it found something or
 * isn't worth reporting. "Found nothing" means the query isn't a headword or a form of one, and no
 * English meaning has it as a whole word: what's left on screen is at most a word that starts the
 * same, or "related" guesses. Only one word is reported, without its article ("il-mazzita" -> mazzita),
 * of 3 to 30 letters, with a vowel, and not junk (no letter three times running, no keyboard rows).
 */
export function missedWord(r: ExactResult): string | null {
  if (r.isMaltese || r.meaning) return null;
  const w = withoutArticle(r.raw).replace(/^['’‘-]+|-+$/g, "").replace(/[’‘]/g, "'");
  if (w.length < 3 || w.length > 30) return null;
  if (!/^[a-zàáèéìíòóùúċġħż]+(?:-[a-zàáèéìíòóùúċġħż]+)*'?$/.test(w)) return null;
  if (!/[aeiouàáèéìíòóùú]/.test(w)) return null;
  if (/(.)\1\1/.test(w)) return null;
  if (KEYBOARD.some((k) => w.includes(k))) return null;
  return w;
}

/**
 * Reports a dictionary search that found nothing, so words readers look for can be added. It goes to
 * the suggestion box's Apps Script (scripts/suggestion-box.gs), which counts it on the "Missed
 * searches" tab. Anonymous: only the word and the site language are sent. Fire and forget.
 */
export function reportMissed(word: string, lang: Lang): void {
  if (typeof window === "undefined" || !SUGGEST_URL) return;
  if (sentThisVisit >= MAX_PER_VISIT) return;
  const sent = readJSON<string[]>(KEYS.missedSent) ?? [];
  if (sent.includes(word)) return;
  writeJSON(KEYS.missedSent, [...sent, word].slice(-MAX_REMEMBERED));
  sentThisVisit++;
  if (process.env.NODE_ENV === "development" || DRAFTS) {
    console.debug("[missed search]", word);
    return;
  }
  try {
    // A form-encoded body keeps this a "simple" request; no-cors because the reply isn't needed.
    void fetch(SUGGEST_URL, {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      body: new URLSearchParams({ kind: "search", word, lang }),
    }).catch(() => {});
  } catch {
    /* offline or blocked: ignore */
  }
}
