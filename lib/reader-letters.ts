/**
 * Puts back the Maltese letters that a text was typed without (gurnata, ghada, hobz), for the learners page. The user's rule, 2026-12-31: a word is
 * corrected only when it isn't a word as typed and exactly one spelling with Maltese letters is. Where several are, they are offered; and where the
 * word is right both ways (sigriet, siġriet), it stays as typed and the other spelling is offered, unless the text has Maltese letters of its own.
 * What stands around it helps to choose (the user's wish the same day): a text without one Maltese letter means the everyday liġi, not the rare
 * ligi, and after an article gara is the race, since ġara is a verb.
 */
import { articleOf, tokens, type Reader } from "./reader";

/** A place in the text. `to`: what the word becomes there; `or`: other spellings it could have, the word as it stands not among them. */
export interface Letters {
  start: number;
  end: number;
  from: string;
  to?: string;
  or: string[];
}

const MALTESE: Record<string, string[]> = { c: ["c", "ċ"], g: ["g", "ġ"], h: ["h", "ħ"], z: ["z", "ż"] };
const LAST: Record<string, string> = { a: "à", e: "è", i: "ì", o: "ò", u: "ù" };
/** Words with more places than this for a Maltese letter are left alone: each one doubles the spellings to try. */
const MOST = 8;

/** Every other way of writing a word (small letters) if some of its letters are missing their dot, bar or accent, or its last apostrophe is gone. */
function spellings(w: string): string[] {
  let all = [""];
  if ((w.match(/[cghz]/g)?.length ?? 0) > MOST) return [];
  for (const c of w) all = all.flatMap((s) => (MALTESE[c] ?? [c]).map((x) => s + x));
  const last = w.at(-1)!;
  if (LAST[last]) all = all.flatMap((s) => [s, s.slice(0, -1) + LAST[last], s + "'"]);
  return all.filter((s) => s !== w && !/ħg|għ'./.test(s));
}

/** The case of the word as typed, on the new spelling. */
const like = (typed: string, w: string) => (typed.length > 1 && typed === typed.toUpperCase() ? w.toUpperCase() : typed[0] !== typed[0].toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w);

/** Written with a capital by many, wherever they stand. */
const DAYS = new Set(["ħamis", "ġimgħa", "ħadd", "ġunju"]);
/** Names, corrected wherever they stand, so that the voice says them right: Għawdex, and the surnames the user has agreed to (2026-12-31). */
const NAMES: Record<string, string> = { ghawdex: "Għawdex", zammit: "Żammit" };

/** iz-zejt, tac-cinema, ghall-gurnata: the article takes the first letter of the word after it, once that is known. */
function article(typed: string, next: string): string | undefined {
  const s = typed.toLowerCase();
  const to = s.replace(/^gh/, "għ").replace(/^g(?=o)/, "ġ").replace(/^bh/, "bħ").replace(/[cz]+$/, (x) => ((next[0] === "ċ" && x[0] === "c") || (next[0] === "ż" && x[0] === "z") ? next[0].repeat(x.length) : x));
  return to !== s && articleOf(to) ? like(typed, to) : undefined;
}

/** What the letters of `text` should be, in order. Only words with something to change or to offer are listed. */
export function letters(reader: Reader, text: string): Letters[] {
  const ts = tokens(text);
  const out: Letters[] = [];
  const places = ts.map(((at) => (t) => (at += t.t.length) - t.t.length)(0));
  const plain = !/[ċġħżĊĠĦŻ]/.test(text);
  let begins = true;
  ts.forEach((t, n) => {
    if (!t.w) {
      if (!t.art && !t.join) begins = /[.!?:\n“"•*–]/.test(t.t) || (begins && !/\S/.test(t.t));
      return;
    }
    // ghall-, gol-: an article only once it has its letters. It is dealt with below, with the word after it
    if (ts[n + 1]?.t === "-" && ts[n + 2]?.w && article(t.t, "")) return;
    const w = t.t.toLowerCase();
    // a capital in the middle of a sentence is probably a name's (Zammit), unless the word always has one (Ingliż)
    const name = !begins && t.t[0] !== t.t[0].toLowerCase() && t.t !== t.t.toUpperCase();
    begins = false;
    const typed = reader.knows(w);
    const all = w.length > 1 ? spellings(w).map((s) => ({ s, k: reader.knows(s) })) : [];
    let or = all.filter(({ k }) => k && k.how !== "ending");
    // a listed word (tagħna) is likelier than one that only an ending could explain
    if (!or.length && !typed) or = all.filter(({ k }) => k);
    // hat is English in a text that has its Maltese letters, and think isn't tħink: an ending explains too much
    const english = typed ? undefined : reader.englishWord(w);
    if (english) or = or.filter(({ k }) => k!.how !== "ending");
    // the dictionary lists a few forms without their letters (kawza, under kawża): they are the same word
    const listed = typed && typed.how !== "ending" && !(or.length === 1 && !/[àèìòù]$/.test(or[0].s) && typed.of.every((i) => or[0].k!.of.includes(i)));
    if (listed && (typed.how === "small" || !plain)) or = [];
    const before = ts[n - 1];
    const small = before?.art ? n - 1 : before?.t === "-" && ts[n - 2]?.w ? n - 2 : -1;
    // no verb follows an article
    if (listed && small >= 0) or = or.filter(({ k }) => k!.of.some((i) => reader.rows[i][1] !== "v."));
    const level = (of: number[]) => Math.min(...of.map((i) => reader.rows[i][4]));
    // a last apostrophe or accent is no such sign: sema "sky" is as likely as sema' "he heard"
    const rare = listed && or.length === 1 && /[a-zċġħż]$/.test(or[0].s) && level(typed.of) >= 3 && level(or[0].k!.of) === 1;
    const sure = or.length === 1 && (!listed || rare) && !(english && !(plain && reader.maltesed(english, or[0].k!.of, small >= 0))) && (!name || or[0].k!.how === "name" || DAYS.has(or[0].s));
    const to = (t.t[0] !== w[0] ? NAMES[w] && like(t.t, NAMES[w]) : undefined) ?? (sure ? like(t.t, or[0].s) : undefined);
    if (small >= 0) {
      const was = ts[small].t.replace(/-$/, "");
      const fixed = article(was, (to ?? w).toLowerCase());
      if (fixed) out.push({ start: places[small], end: places[small] + was.length, from: was, to: fixed, or: [] });
    }
    if (to || or.length) out.push({ start: places[n], end: places[n] + t.t.length, from: t.t, ...(to && { to }), or: to ? [] : or.map(({ s }) => like(t.t, s)) });
  });
  return out;
}

/** A word of the text that was corrected, or that could be: `ways` are the other ways to write it, the typed one first. `start` is in the new text. */
export interface Spelt {
  /** which word it is, for `chosen` */
  key: number;
  start: number;
  typed: string;
  now: string;
  ways: string[];
}

/**
 * The text with its letters put back, and what was done. `chosen` holds what the reader picked for a word, by its key.
 * An article goes with its word: iz-zejt becomes iż-żejt, and goes back, as one.
 */
export function spelt(text: string, found: readonly Letters[], chosen: Readonly<Record<number, string>> = {}): { text: string; words: Spelt[] } {
  let out = "";
  let at = 0;
  const words: Spelt[] = [];
  for (let n = 0; n < found.length; n++) {
    const small = found[n + 1] && found[n].to && found[n + 1].start === found[n].end + 1 && text[found[n].end] === "-" ? found[n] : undefined;
    const f = small ? found[++n] : found[n];
    const begin = small?.start ?? f.start;
    const typed = text.slice(begin, f.end);
    const all = [typed, ...(f.to ? [f.to] : f.or).map((w) => (small ? `${small.to}-${w}` : w))];
    const now = all.find((w) => w === chosen[begin]) ?? (f.to ? all[1] : typed);
    out += text.slice(at, begin);
    words.push({ key: begin, start: out.length, typed, now, ways: all.filter((w) => w !== now) });
    out += now;
    at = f.end;
  }
  return { text: out + text.slice(at), words };
}
