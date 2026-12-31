/**
 * Words that mean something else together than one by one: jekk jogħġbok is "please", not "if it pleases you". Every meaning in
 * data/source/phrases.json has the user's yes (2026-12-31).
 */
import phrases from "../data/source/phrases.json";
import { fold } from "./reader";

interface Phrase {
  mt: string;
  en: string;
  /** a thing, which can take an article or a joined short word: l-uffiċċju tal-posta, the post office */
  noun?: boolean;
  /** a capital makes the difference: kull ħadd, everyone; kull Ħadd, every Sunday */
  case?: boolean;
  /** only after this dictionary word: bil-karta is "by card" where somebody pays */
  after?: string;
  /** not after this word: tqajjimhiex, don't wake her; ma tqajjimhiex, you don't wake her */
  without?: string;
  /** not before a noun, a number or ta': mill-ewwel darba, from the first time */
  alone?: boolean;
}

/** A word of the text, as far as a phrase needs to know it. */
export interface Part {
  text: string;
  /** the article or short word joined to it, and what it means */
  small?: { t: string; m: string };
  /** the likeliest dictionary word */
  w?: string;
  pos?: string;
}

const key = (s: string) => fold(s.normalize("NFC").toLowerCase().replace(/[’‘`´]/g, "'"));
const KNOWN = (phrases as Phrase[]).map((p) => ({ ...p, words: p.mt.split(" ") })).sort((a, b) => b.words.length - a.words.length);
/** Whether a capital stands anywhere but at the very beginning. A text all in capitals says nothing. */
const capital = (s: string) => s !== s.toUpperCase() && /\p{Lu}/u.test(s.slice(1));

/** The phrase that begins at `words[at]`, the longest first. Maltese letters may be missing. `last`: the last word it may use. */
export function phraseAt(words: Part[], at: number, last: number): { en: string; words: number } | undefined {
  for (const p of KNOWN) {
    const here = words.slice(at, at + p.words.length);
    if (at + p.words.length - 1 > last) continue;
    const small = p.noun ? here[0].small : undefined;
    const texts = here.map((w, i) => (i || !small ? w.text : w.text.slice(small.t.length)));
    if (!p.words.every((w, i) => key(w) === key(texts[i]))) continue;
    if (p.case && capital(texts.join(" ")) !== capital(p.mt)) continue;
    if (p.after && !words.slice(0, at).some((w) => w.w === p.after)) continue;
    if (p.without && at && key(words[at - 1].text) === key(p.without)) continue;
    const next = at + p.words.length <= last ? words[at + p.words.length] : undefined;
    if (p.alone && next && (/^(n\.|num)/.test(next.pos ?? "") || /^(ta'|wieħed)$/.test(next.w ?? ""))) continue;
    // fis-sebgħa u nofs: "at seven", "and", "half"
    const en = next?.w === "u" ? p.en.replace(/ o'clock$/, "") : p.en;
    return { en: small ? `${small.m} ${en}`.trim() : en, words: p.words.length };
  }
}
