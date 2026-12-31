/**
 * Reading a Maltese sentence aloud, for the learners page. The sound comes from the Listen service (services/listen/),
 * which holds the voice's key. Text goes in the request's body, so it never becomes part of an address.
 */
import { askingLeft } from "./left";
import { type Span, type Speed, textProblem, wordSpans } from "./listen-text";
import { LISTEN_URL } from "./site";

/** `at`: the second the word starts in the sound. start and end are places in the text that was given. */
export type SpokenWord = Span & { at: number };
/**
 * long: over 200 characters. text: nothing in it can be read. busy: try again in a minute. visitor: this person's limit for
 * today. resting: the free allowance is used up, for today or for this month. offline: the service can't be reached, or failed.
 */
export type ListenProblem = "long" | "text" | "busy" | "visitor" | "resting" | "offline";
export type Listened = { ok: true; url: string; seconds: number; words: SpokenWord[] } | { ok: false; why: ListenProblem };

/** False until the service has an address: the page then shows no Listen button. */
export const canListen: boolean = LISTEN_URL !== "";

const WHYS: readonly string[] = ["long", "text", "busy", "visitor", "resting", "offline"];
const BYTES_A_SECOND = 48_000 / 8; // the mp3's steady rate
const KEEP = 20;
/** The last sounds, so that playing one again is instant and asks for nothing. */
const kept = new Map<string, { sound: Blob; times: number[] }>();

/**
 * The sound of `text` and when each word starts. `url` is for an <audio> element: give it to URL.revokeObjectURL when done.
 * Only an abort through `signal` makes it throw; anything else that goes wrong is `ok: false`.
 */
export async function listen(text: string, speed: Speed = "normal", signal?: AbortSignal): Promise<Listened> {
  const problem = textProblem(text);
  if (problem) return { ok: false, why: problem };
  if (!canListen) return { ok: false, why: "offline" };
  const key = `${speed} ${text}`;
  let got = kept.get(key);
  if (!got) {
    const note = askingLeft();
    try {
      const r = await fetch(`${LISTEN_URL}?speed=${speed}`, { method: "POST", body: text, signal });
      note(r.headers.get("X-Left"));
      if (!r.ok) {
        const { why } = (await r.json()) as { why: string };
        return { ok: false, why: WHYS.includes(why) ? (why as ListenProblem) : "offline" };
      }
      const times = (r.headers.get("X-Words") ?? "").split(",").map(Number);
      got = { sound: await r.blob(), times };
    } catch {
      signal?.throwIfAborted();
      return { ok: false, why: "offline" };
    }
  }
  kept.delete(key);
  kept.set(key, got);
  if (kept.size > KEEP) kept.delete(kept.keys().next().value!);
  const { sound, times } = got;
  return { ok: true, url: URL.createObjectURL(sound), seconds: sound.size / BYTES_A_SECOND, words: wordSpans(text).map((s, i) => ({ ...s, at: times[i] ?? 0 })) };
}
