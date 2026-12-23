import type { Forms, Lexicon } from "./game";

/**
 * lexicon.json (~170 KB) is loaded after first paint, as its own chunk. Until it arrives the
 * game treats unknown words as "check again shortly" (classifyEntry's "pending"), never as
 * "not a word": puzzle words are still recognised straight away from the puzzle itself.
 */
let promise: Promise<Lexicon> | null = null;
export function loadLexicon(): Promise<Lexicon> {
  promise ??= import("../../data/gherq/lexicon.json").then((m) => (m.default ?? m) as Lexicon).catch((e) => {
    promise = null; // a lost connection: the next word tries again
    throw e;
  });
  return promise;
}

/** Plural, feminine and verb forms of puzzle words (forms.json), loaded alongside the lexicon. */
let formsPromise: Promise<Forms> | null = null;
export function loadForms(): Promise<Forms> {
  formsPromise ??= import("../../data/gherq/forms.json").then((m) => (m.default ?? m) as Forms).catch((e) => {
    formsPromise = null;
    throw e;
  });
  return formsPromise;
}

/** How long a typed word waits for the lists. */
export const WAIT_MS = 8000;

/**
 * Both lists, or null when they don't arrive: no connection, or a page opened before a release, whose files the
 * release removed (only a refresh helps then).
 */
export async function loadWordLists(waitMs = WAIT_MS, lists: () => Promise<[Lexicon, Forms]> = () => Promise.all([loadLexicon(), loadForms()])): Promise<[Lexicon, Forms] | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<null>((done) => (timer = setTimeout(() => done(null), waitMs)));
  try {
    return await Promise.race([lists(), tooLong]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
