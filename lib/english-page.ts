/**
 * The data for the pages of English words with several answers, /en/in-maltese/<word> ("Light in Maltese": dawl, ħafif,
 * xegħel). Only the headings over the answers are written by hand (data/source/english-pages.json, approved by the
 * user); meanings and forms come from the dictionary. Read at build time only, never in the browser.
 */
import source from "../data/source/english-pages.json";
import { hasMeaning, wordPageData, type FormGroup } from "./word-page";
import { englishTitle } from "./word-seo";

const PAGES = source.pages as unknown as Record<string, [w: string, hn: number, sense: string][]>;

export const ENGLISH_WORDS = Object.keys(PAGES);

/** One Maltese word on the page, under the heading that says which meaning of the English word it is. */
export type EnglishAnswer = {
  w: string;
  hn: number;
  sense: string;
  pos: string;
  meanings: string[];
  /** the meaning was written by hand, not taken from Ġabra: marked, as on the word's own page */
  handWritten: boolean;
  /** its plural, feminine and comparative */
  forms: FormGroup[];
  /** a verb's "I", "he" and "they" in the present, when its table is known */
  present: [i: string, he: string, they: string] | null;
};

export type EnglishPageData = {
  title: string;
  en: string;
  answers: EnglishAnswer[];
  /** other everyday words with this meaning: [word, number, part of speech, all its meanings] */
  others: [w: string, hn: number, pos: string, meanings: string][];
};

const SHOWN = ["f", "pl", "comp"];

export function englishPageData(en: string): EnglishPageData | null {
  const list = Object.hasOwn(PAGES, en) ? PAGES[en] : null;
  if (!list) return null;
  const answers = list.map(([w, hn, sense]): EnglishAnswer => {
    const d = wordPageData(w, hn);
    if (!d) throw new Error(`english-pages.json: "${en}" has ${w} (${hn}), which has no page of its own`);
    const present = (who: string) => (d.pos === "v." ? (d.verb.find(([x]) => x === who)?.[2] ?? "") : "");
    const forms: [string, string, string] = [present("p1 sg"), present("p3 sg m"), present("p3 pl")];
    return { w, hn, sense, pos: d.pos, meanings: d.meanings, handWritten: d.handWritten, forms: d.pos === "v." ? [] : d.forms.filter(([k]) => SHOWN.includes(k)), present: forms.every(Boolean) ? forms : null };
  });
  const own = new Set(list.map(([w, hn]) => `${w} ${hn}`));
  const others = hasMeaning(en).filter(([w, hn]) => !own.has(`${w} ${hn}`));
  return { title: englishTitle(en, answers.map((a) => a.w)), en, answers, others };
}
