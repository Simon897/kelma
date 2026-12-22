/**
 * Sensitive words (the user, 2026-12-22): abuse, sexual violence, suicide and killing, vulgar words and slurs.
 * They are in the dictionary, its search and on Google like any other word, but the site never features them
 * unasked: not among the home page's new words, not as the word of the day, not as a game's answer, theme word
 * or suggested route, not by the book's random-word dice, not among another word's related words, and with no
 * example sentence. Where only one sense is sensitive (pastizz), the word can be
 * used, without that sense. A player may still type any of them as a guess, or find one as a Kobba bonus word.
 *
 * The lists are in data/source/sensitive-words.json. No data in here, so the scripts can use it too.
 */
export type SensitiveList = { never: Record<string, string[]>; senses: Record<string, string[]> };

export type Sensitive = {
  /** never featured, in any spelling of capitals */
  never: (word: string) => boolean;
  /** the meaning without the word's sensitive senses */
  clean: (word: string, gloss: string) => string;
  /** whether this one sense of the word is sensitive */
  isSensitive: (word: string, sense: string) => boolean;
};

const low = (word: string) => word.toLocaleLowerCase("mt");

export function sensitive(list: SensitiveList): Sensitive {
  const words = new Set(Object.values(list.never).flat());
  const senses = new Map(Object.entries(list.senses).map(([word, own]) => [word, new Set(own)]));
  const isSensitive = (word: string, sense: string) => senses.get(low(word))?.has(sense.trim()) ?? false;
  return {
    never: (word) => words.has(low(word)),
    isSensitive,
    clean: (word, gloss) => (senses.has(low(word)) ? gloss.split(";").filter((s) => !isSensitive(word, s)).join(";").trim() : gloss),
  };
}

/** What the games' data shows a player, for the check below. */
export type Featured = {
  wordOfDay: { word: string; gloss: string }[];
  kelma: { day: number; word: string; gloss: string }[];
  sellum: { day: number; start: string; target: string; example: string[] }[];
  gherq: { day: number; words: { word: string; gloss: string }[] }[];
  kobba: { number: number; words: { word: string; gloss: string }[] }[];
};

/** The first day each game follows the rule. Earlier puzzles were already played, so they stay as they were. */
const FROM = { sellum: 85, gherq: 86, kobba: 18 };

/** Every place a game or the word of the day breaks the rule. */
export function validateSensitive(rule: Sensitive, shown: Featured): string[] {
  const errors: string[] = [];
  const check = (where: string, word: string, gloss = "") => {
    if (rule.never(word)) errors.push(`${where}: ${word} is never featured (data/source/sensitive-words.json)`);
    else if (rule.clean(word, gloss) !== gloss) errors.push(`${where}: ${word} shows a sensitive sense (data/source/sensitive-words.json)`);
  };
  shown.wordOfDay.forEach((e, i) => check(`word-of-day[${i}]`, e.word, e.gloss));
  for (const e of shown.kelma) check(`kelma day ${e.day}`, e.word, e.gloss);
  for (const p of shown.sellum) if (p.day >= FROM.sellum) for (const w of new Set([p.start, p.target, ...p.example])) check(`sellum day ${p.day}`, w);
  for (const p of shown.gherq) if (p.day >= FROM.gherq) for (const w of p.words) check(`gherq day ${p.day}`, w.word, w.gloss);
  for (const p of shown.kobba) if (p.number >= FROM.kobba) for (const w of p.words) check(`kobba #${p.number}`, w.word, w.gloss);
  return errors;
}
