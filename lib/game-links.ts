/**
 * Which dictionary entry a game word stands for, so the games' end screens and the word of the day can
 * link to its page (the user, 2026-12-19), and its page can list the days it was in a game.
 *
 * Games keep their words in capitals (KTIEB); the book keeps Ġabra's spelling (ktieb, Malti). A link is
 * [spelling, number], for wordHref(spelling, number) (lib/word-href.ts):
 * - The spelling: nearly every game word in small letters. The exceptions are listed here by hand
 *   (OWN_SPELLINGS): capitalised headwords, pairs spelt alike but for a capital (Nofsinhar "south",
 *   nofsinhar "noon"), and Kobba's collectives, which are forms of a headword (ĦUT under ħuta).
 * - The number, for a word the book numbers (words spelt the same, Nofsinhar-1 and nofsinhar-2): which
 *   entry the meaning the game shows is, from a small table per game written by
 *   scripts/build-game-links.mjs (data/game-links/<game>.json); 0, the spelling's page, when the meaning
 *   can't tell, or the word isn't numbered.
 * The build checks every word of every game day against the dictionary (lib/game-link-check.ts, run by
 * scripts/validate-data.mjs), so a link never leads to a page that isn't there or to the wrong word;
 * when it fails, it says what to add or run.
 *
 * No data in here: the game screens ship it to the browser, each with only its own game's table.
 */
/**
 * A game word (in capitals) → its book spelling; or a list of [part of the meaning the game shows,
 * spelling], tried in order ("" matches any meaning); or null for a word deliberately not linked.
 */
export const OWN_SPELLINGS: Readonly<Record<string, string | null | readonly (readonly [string, string])[]>> = {
  // capitalised headwords
  LHUDI: "Lhudi",
  MAJJISTRAL: "Majjistral",
  MALTI: "Malti",
  QORMI: "Qormi",
  TORK: "Tork",
  // spelt alike but for a capital: the meaning the game shows picks the word
  GRIEG: [["person or product", "Grieg"], ["", "grieg"]],
  NOFSINHAR: [["south", "Nofsinhar"], ["", "nofsinhar"]],
  // Ċiniż (noun) and ċiniż (adjective) have the same meaning in the book: the adjective
  ĊINIŻ: "ċiniż",
  // collectives (Kobba's word rule, 2026-12-17) and forms, under the headword the game means
  ĊIĊRI: "ċiċra",
  ĦUT: "ħuta",
  LARINĠ: "larinġa",
  LUMI: "lumija",
  MADUM: "maduma",
  NAĦAL: "naħla",
  NEMEL: "nemla",
  PIŻELLI: "piżella",
  QAMEL: "qamla",
  QARGĦ: "qargħa",
  QASTAN: "qastna",
  SĦAB: "sħaba",
  TUFFIEĦ: "tuffieħa",
  WARD: "warda",
  XEWK: "xewka",
  // a guess spelt another way than the book (2026-12-21: SIKUR is a search spelling of sigur)
  SIKUR: "sigur",
  QIRDA: "qerda",
  PAWSA: "pawża",
  TAKSI: "taxi",
  JOWGURT: "jogurt",
  // respelt on 2026-12-25
  ŻEJTI: "żejtni",
  NXERED: "nxtered",
  NXEGĦEL: "nxtegħel",
  TWETTIJA: "twittija",
  LENBUBA: "lembuba",
  STGĦANA: "stagħna",
  QURDIENA: "qurdien",
  BRAGJOLI: "braġoli",
  // respelt on 2026-12-27
  ROĦOS: "raħas",
  FTEHEM: "ftiehem",
  STRAĦ: "strieħ",
};

/** The book spelling a game word stands for, given the meaning the game shows with it; null when not linked. */
export function bookSpelling(word: string, gloss = ""): string | null {
  const own = OWN_SPELLINGS[word.toLocaleUpperCase("mt")];
  if (own === undefined) return word.toLocaleLowerCase("mt");
  if (own === null || typeof own === "string") return own;
  const hit = own.find(([part]) => gloss.includes(part));
  return hit ? hit[1] : null;
}

/** A Sellum meaning (data/sellum/glosses.json): a headword's, or a form's with the headword it belongs to. */
export type SellumGloss = string | { lemma: string; gloss: string };

/** A game's entry numbers (data/game-links/<game>.json): word in capitals → number, or first meaning → number. */
export type LinkNumbers = Readonly<Record<string, number | Readonly<Record<string, number>>>>;

/** A link's dictionary entry: its spelling and its number among words spelt the same (0: the spelling's page). */
export type BookWord = readonly [spelling: string, hn: number];

/** The entry a game word stands for, given the meaning shown with it and the game's numbers; null when not linked. */
export function bookWord(word: string, gloss: string, numbers: LinkNumbers): BookWord | null {
  const spelling = bookSpelling(word, gloss);
  if (spelling === null) return null;
  const n = numbers[word.toLocaleUpperCase("mt")];
  const hn = typeof n === "number" ? n : n ? (n[gloss] ?? n[gloss.split(";")[0].trim()] ?? 0) : 0;
  return [spelling, hn];
}

/** The entry of a Sellum word: a form (KOTBA) stands for its headword (ktieb), as its meaning says. */
export function sellumWord(word: string, gloss: SellumGloss | undefined, numbers: LinkNumbers): BookWord | null {
  return gloss && typeof gloss === "object" ? bookWord(gloss.lemma, gloss.gloss, numbers) : bookWord(word, gloss ?? "", numbers);
}
