import type { WordRow } from "./dizzjunarju-book";
import { Reader } from "./reader";

let promise: Promise<Reader> | null = null;
/** The dictionary for the text reader: words, forms, what each form is, and the common English words. About 630 KB to download, so only when it's wanted. */
export function loadReader(): Promise<Reader> {
  promise ??= Promise.all([
    import("../data/dizzjunarju/words.json"),
    import("../data/dizzjunarju/forms.json"),
    import("../data/dizzjunarju/form-tags.json"),
    import("../data/dizzjunarju/form-first.json"),
    import("../data/dizzjunarju/english-words.json"),
  ])
    .then(([words, forms, tags, first, english]) => new Reader(words.default as unknown as WordRow[], forms.default as string[], tags.default as string[], first.default as Record<string, string>, english.default))
    .catch((e) => {
      promise = null; // a lost connection: the next press tries again
      throw e;
    });
  return promise;
}
