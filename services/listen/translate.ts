/**
 * Maltese to English for a whole sentence, by Google's standard model (the user's choice after a blind test, 2026-12-31). Part of
 * the Listen service, because it needs a secret key too. The text is neither logged nor saved.
 */
import { plainText } from "./translate-text.ts";

const GOOGLE = "https://translation.googleapis.com/language/translate/v2";
const WAIT_MS = 10_000;

export class TranslateError extends Error {
  constructor(
    readonly why: "busy" | "offline",
    /** True when Google refused the text, so it counted nothing. */
    readonly unused: boolean,
  ) {
    super(why);
  }
}

export async function toEnglish(key: string, text: string): Promise<string> {
  let r: Response;
  try {
    r = await fetch(GOOGLE, {
      method: "POST",
      // the key goes in a header, so it never becomes part of an address
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
      // nmt is the standard model, the only one with a free allowance
      body: JSON.stringify({ q: plainText(text), source: "mt", target: "en", format: "text", model: "nmt" }),
      signal: AbortSignal.timeout(WAIT_MS),
    });
  } catch {
    throw new TranslateError("offline", false);
  }
  if (!r.ok) throw new TranslateError(r.status === 429 ? "busy" : "offline", r.status < 500);
  const got = (await r.json().catch(() => null)) as { data?: { translations?: { translatedText?: string }[] } } | null,
    english = got?.data?.translations?.[0]?.translatedText;
  if (!english) throw new TranslateError("offline", false);
  return english;
}
