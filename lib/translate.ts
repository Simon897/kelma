/**
 * The English of a whole Maltese text, for the learners page: Google's standard model, through the Listen service (services/listen/),
 * which holds the key. Text goes in the request's body, so it never becomes part of an address.
 */
import { plainText, translateProblem } from "../services/listen/translate-text";
import { askingLeft } from "./left";
import { EXAMPLES } from "./speak";
import { TRANSLATE_URL } from "./site";

/** long, text: it can't be translated. busy: try again in a minute. visitor: this person's limit for today. resting: the free allowance is used up. */
export type TranslateWhy = "long" | "text" | "busy" | "visitor" | "resting" | "offline";
/** `by`: whose English it is. Google asks to be named beside its own. */
export type Translated = { ok: true; english: string; by: "google" | "us" } | { ok: false; why: TranslateWhy };

const WHYS: readonly string[] = ["long", "text", "busy", "visitor", "resting", "offline"];
const KEEP = 20;
/** The last translations, so that coming back to a text asks for nothing. They are gone with the page. */
const kept = new Map<string, string>();

/** The English written for a ready example, which no machine is asked for. */
const own = (text: string) => EXAMPLES.find((e) => e.text === text)?.english;

/** False until the service can translate: the page then shows the words alone. */
export const canTranslate: boolean = TRANSLATE_URL !== "";

/** Only an abort through `signal` makes it throw; anything else that goes wrong is `ok: false`. */
export async function translate(raw: string, signal?: AbortSignal): Promise<Translated> {
  const text = plainText(raw);
  const ours = own(text);
  if (ours) return { ok: true, english: ours, by: "us" };
  const problem = translateProblem(text);
  if (problem) return { ok: false, why: problem };
  if (!canTranslate) return { ok: false, why: "offline" };
  let english = kept.get(text);
  if (!english) {
    const note = askingLeft();
    try {
      const r = await fetch(TRANSLATE_URL, { method: "POST", body: text, signal });
      note(r.headers.get("X-Left"));
      const got = (await r.json()) as { english?: string; why?: string };
      if (!r.ok || !got.english) return { ok: false, why: WHYS.includes(got.why ?? "") ? (got.why as TranslateWhy) : "offline" };
      english = got.english;
    } catch {
      signal?.throwIfAborted();
      return { ok: false, why: "offline" };
    }
  }
  kept.delete(text);
  kept.set(text, english);
  if (kept.size > KEEP) kept.delete(kept.keys().next().value!);
  return { ok: true, english, by: "google" };
}
