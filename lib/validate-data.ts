/** Content contract checks. Pure and dependency-free so the build script and tests share it. */

export interface AnswerEntry {
  day: number;
  word: string;
  gloss: string;
  root?: string;
  note?: string;
}

const TILE = /^[A-BD-XZĠĦŻĊ]$/u; // Maltese: no C (it's Ċ) and no Y

function checkWord(word: unknown, where: string, errors: string[]) {
  if (typeof word !== "string") {
    errors.push(`${where}: word is not a string`);
    return;
  }
  const chars = Array.from(word);
  if (chars.length !== 5) errors.push(`${where}: "${word}" is ${chars.length} characters, not 5`);
  if (!chars.every((c) => TILE.test(c))) errors.push(`${where}: "${word}" has characters outside the uppercase Maltese alphabet`);
}

export function validateData(
  lists: Record<string, AnswerEntry[]>,
  validGuesses: string[],
): string[] {
  const errors: string[] = [];
  const guessSet = new Set(validGuesses);

  validGuesses.forEach((w, i) => checkWord(w, `valid-guesses[${i}]`, errors));
  if (guessSet.size !== validGuesses.length) errors.push("valid-guesses: contains duplicates");

  for (const [name, entries] of Object.entries(lists)) {
    if (!Array.isArray(entries) || entries.length === 0) {
      errors.push(`${name}: must be a non-empty array`);
      continue;
    }
    const days = entries.map((e) => e.day);
    const sorted = [...days].sort((a, b) => a - b);
    const seen = new Set<number>();
    for (const d of days) {
      if (!Number.isInteger(d) || d < 0) errors.push(`${name}: day ${d} is not a non-negative integer`);
      if (seen.has(d)) errors.push(`${name}: day ${d} repeats`);
      seen.add(d);
    }
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i] !== i && !(i > 0 && sorted[i] === sorted[i - 1])) {
        errors.push(`${name}: days must run 0..${sorted.length - 1} with no gaps (gap before day ${sorted[i]})`);
        break;
      }
    }
    entries.forEach((e) => {
      const where = `${name} day ${e.day}`;
      checkWord(e.word, where, errors);
      if (typeof e.gloss !== "string" || e.gloss.trim() === "") errors.push(`${where}: gloss is required`);
      if (typeof e.word === "string" && !guessSet.has(e.word)) errors.push(`${where}: "${e.word}" is missing from valid-guesses`);
      const extra = Object.keys(e).filter((k) => !["day", "word", "gloss", "root", "note"].includes(k));
      if (extra.length) errors.push(`${where}: unexpected fields ${extra.join(", ")} (no tiers in shipped data)`);
    });
  }
  return errors;
}

/** Checks for data/kelma/word-of-day.json. */
export function validateWordOfDay(list: unknown): string[] {
  const errors: string[] = [];
  if (!Array.isArray(list) || list.length === 0) return ["word-of-day: must be a non-empty array"];
  const seen = new Set<string>();
  list.forEach((e, i) => {
    const where = `word-of-day[${i}]`;
    if (!e || typeof e.word !== "string" || !e.word.trim()) errors.push(`${where}: word is required`);
    if (!e || typeof e.gloss !== "string" || !e.gloss.trim()) errors.push(`${where}: gloss is required`);
    if (e && typeof e.word === "string") {
      if (seen.has(e.word)) errors.push(`${where}: "${e.word}" repeats`);
      seen.add(e.word);
    }
  });
  return errors;
}

/**
 * Every word a game shows or asks for must be a Dizzjunarju headword (2026-12-08, the user's rule).
 * `games` maps a label ("gherq") to its words; `headwords` are words.json's first column.
 */
export function validateInDictionary(games: Record<string, string[]>, headwords: string[]): string[] {
  const head = new Set(headwords.map((w) => w.toLocaleUpperCase("mt")));
  const errors: string[] = [];
  for (const [game, words] of Object.entries(games)) {
    const missing = [...new Set(words.map((w) => w.toLocaleUpperCase("mt")))].filter((w) => !head.has(w));
    if (missing.length) errors.push(`${game}: ${missing.length} words not in the Dizzjunarju: ${missing.slice(0, 12).join(", ")}${missing.length > 12 ? ", …" : ""}`);
  }
  return errors;
}
