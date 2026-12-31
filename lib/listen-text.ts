/**
 * What the Listen button may read, and how it is written for the voice. Shared by the page (lib/listen.ts) and
 * the service (services/listen/worker.ts), so both count the same words in the same order.
 * The rules are the ones the user approved by ear, 31 December 2026: a pause after a comma, a quick "deni", and
 * slow speed made by the voice itself.
 */

/** The longest text the service reads, in characters. */
export const MAX_CHARS = 200;

export type Speed = "normal" | "slow";
/** A word's place in the text: text.slice(start, end). */
export type Span = { start: number; end: number };

// U+FE00–FE0F and U+20E3 are invisible parts of emoji (❤️, 1️⃣) that Unicode counts as accents
const UNREADABLE = /[^\p{Script=Latin}\p{M}\p{Nd}\s.,;:!?'’‘"“”()\-–—…/%€+]|[\uFE00-\uFE0F\u20E3]/gu;
// a full stop, comma, colon or slash is inside a word only between digits: 10:30, but "iva,le" is two words
const WORD = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’‘\-–][\p{L}\p{N}][\p{L}\p{M}\p{N}]*|(?<=\p{N})[.,:/]\p{N}+)*['’‘]?/gu;
/** Each pause is markup that Microsoft counts, so a text of nothing but commas can't use up the allowance. */
const MAX_PAUSES = 8;

/** The text with everything the voice can't read (emoji, other alphabets, markup) blanked out. Same length, so places still match. */
export const readable = (text: string) => text.replace(/[´`]/g, "'").replace(UNREADABLE, (c) => " ".repeat(c.length));

/** The words of the text, in order. An article or an apostrophe stays with its word: l-uffiċċju, X'ħin, Nista'. */
export const wordSpans = (text: string): Span[] =>
  [...readable(text).matchAll(WORD)].map((m) => ({ start: m.index, end: m.index + m[0].length }));

/** Why the text can't be read, or null when it can. */
export function textProblem(text: string): "long" | "text" | null {
  if ([...text.trim()].length > MAX_CHARS) return "long";
  return wordSpans(text).length ? null : "text";
}

const escapeXml = (s: string) => s.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The text the voice reads, whatever its spacing and however its letters were typed (ġ, or g and a dot). Saved sounds are filed by it. */
export const spokenText = (text: string) => readable(text).normalize("NFC").replace(/\s+/g, " ").trim();

/** The text as sent to the voice, inside its <voice> tag. */
export function speechMarkup(text: string, speed: Speed): string {
  let pauses = 0;
  let s = escapeXml(spokenText(text)).replace(/, /g, (c) => (pauses++ < MAX_PAUSES ? ',<break time="300ms"/> ' : c));
  if (speed === "slow") return `<prosody rate="-30%">${s}</prosody>`;
  s = s.replace(/(?<![\p{L}\p{M}\-'’])deni(?![\p{L}\p{M}\-'’])/giu, '<prosody rate="+30%">$&</prosody>');
  return s;
}

/** One start time from the voice: the piece of text it is for, and when it starts, in seconds. */
export type Mark = { text: string; at: number };

/**
 * When each word of the text starts. The voice splits some words ("Nista" and "'") and could leave one out, so each
 * mark is looked up in the text after the one before it, and a word without a mark gets a time between its neighbours.
 */
export function wordTimes(text: string, marks: Mark[]): number[] {
  // the voice gives composed letters (ġ), so each word is looked up in that form
  const clean = readable(text),
    ends: number[] = [];
  let composed = "";
  for (const s of wordSpans(text)) ends.push((composed += clean.slice(s.start, s.end).normalize("NFC") + " ").length);
  const at: (number | null)[] = ends.map(() => null);
  let from = 0;
  for (const m of marks) {
    if (!m.text) continue;
    const mark = m.text.normalize("NFC"),
      i = composed.indexOf(mark, from);
    if (i < 0) continue;
    from = i + mark.length;
    at[ends.findIndex((end) => i < end)] ??= m.at;
  }
  return at.map((t, i) => {
    if (t !== null) return t;
    const before = at.findLastIndex((x, j) => j < i && x !== null),
      after = at.findIndex((x, j) => j > i && x !== null);
    if (before < 0) return after < 0 ? 0 : at[after]!;
    if (after < 0) return at[before]!;
    return at[before]! + ((at[after]! - at[before]!) * (i - before)) / (after - before);
  });
}
