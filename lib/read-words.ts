/**
 * A pasted Maltese text as the learners page shows it: each word with a short meaning to stand under it, and what its card says.
 * The word behind each form comes from lib/reader.ts, and a verb form's meaning ("it costs") from lib/verb-meaning.ts.
 */
import sensitiveWords from "../data/source/sensitive-words.json";
import { firstMeaning } from "./my-words";
import { phraseAt, type Part } from "./phrases";
import { formNotes, type Hit, type Look, type Reader, type Token } from "./reader";
import { sensitive } from "./sensitive-words";
import { readings } from "./verb-meaning";
import { plainMeaning } from "./plain-meaning";

const rule = sensitive(sensitiveWords);

/** A dictionary word that a form may be. */
export interface Entry {
  w: string;
  hn: number;
  pos: string;
  /** the whole meaning, as the dictionary has it */
  full: string;
  /** what this form of it means, where that can be said ("I wrote"), likeliest first */
  said: string[];
  /** how it is usually written, where the text leaves out a hyphen (it for it-) */
  written?: string;
  /** a few words that fit under the word */
  short: string;
}

export interface ReadWord {
  /** punctuation joined to the front of the word */
  pre: string;
  /** the word with its article or joined short word, as written */
  text: string;
  post: string;
  /** where it stands in the text, for the voice to light it up */
  start: number;
  end: number;
  kind: Look["kind"];
  /** the likeliest first; empty for a name or a word that isn't found */
  entries: Entry[];
  /** what it means here, where that isn't what its words mean one by one (please); an English word or name, as it is. Several words together have one entry each. */
  phrase?: string;
}

const bare = (s: string) => s.replace(/\s*\([^)]*\)/g, "").trim();
const OWNER = /^(my|your|his|her|our|their)$/;

function entry(reader: Reader, hit: Hit, small: string): Entry {
  const [w, pos, gloss, , , hn] = reader.rows[hit.i];
  const full = w === "il-" ? "the" : rule.clean(w, gloss) || gloss;
  const verb = pos === "v.";
  // the dictionary's own form of a verb is "he", in the past (ġara "it happened"), or in the present where it begins as one (jismu)
  const tags = hit.head && !hit.tags.length ? [/^ji?[^aeiou]/.test(w) ? "I3sm" : "P3sm"] : hit.tags;
  const said = verb ? readings(full, tags, hit.parts ?? []).map((r) => r.text + (r.note ? ` (${r.note})` : "")) : [];
  // tifel's meaning names its own plural: "boy; ...; (plural tfal) children"
  const [, many, children] = full.match(/\(plural (\S+)\) ([^;,]+)/) ?? [];
  const plural = !hit.head && !!many && hit.form.replace(/^i(?=t)/, "") === many.replace(/^i(?=t)/, "");
  const first = plural ? children : bare(firstMeaning(full)).split(";")[0].split(", ")[0].replace(/\s+or\s+sth\.?.*$/, "");
  const owner = verb ? undefined : hit.parts?.[0]?.split(",")[0];
  let short = plainMeaning(first);
  if (said.length) short = said[0].replace(/ \([^)]*\)$/, "");
  else if (/^particle /.test(first)) short = "(grammar word)";
  else if (owner && OWNER.test(owner)) short = `${owner} ${short}`;
  else if (small) short = `${small} ${short.replace(/^(an?|the) /, "")}`;
  // kotba is "books", not "book": said beside the meaning, since English plurals can't be made safely from it
  if (!plural && pos.startsWith("n.") && !hit.head && formNotes(hit.tags).some((n) => n.kind === "pl") && !formNotes(hit.tags).some((n) => n.kind === "one")) short += " (plural)";
  return { w, hn, pos, full, said, short, ...(hit.written && { written: hit.written }) };
}

/** The text as the page keeps it: positions are counted in this. */
export const tidyText = (text: string) => text.normalize("NFC").replace(/\r\n?/g, "\n");

const CAPITAL = /^\p{Lu}/u;
/** Puts a name of several words together (South Africa, New York) where one of them is an English word, and gives English words themselves as their meaning. */
function joinEnglish(line: ReadWord[], smalls: Map<ReadWord, Part["small"]>, text: string): ReadWord[] {
  const own = (w: ReadWord) => w.text.slice(smalls.get(w)?.t.length ?? 0);
  const capital = (w?: ReadWord) => !!w && (w.kind === "name" || w.kind === "english") && CAPITAL.test(own(w));
  const out: ReadWord[] = [];
  for (let i = 0; i < line.length; ) {
    let n = 1;
    while (capital(line[i]) && !line[i + n - 1].post && !line[i + n]?.pre && !smalls.get(line[i + n]) && capital(line[i + n])) n++;
    const words = line.slice(i, i + n);
    i += n;
    if (!words.some((w) => w.kind === "english")) {
      out.push(...words);
      continue;
    }
    const [first, end] = [words[0], words.at(-1)!];
    const small = smalls.get(first);
    const as = text.slice(first.start + (small?.t.length ?? 0), end.end);
    // is-South Africa: a name in English has no "the"
    const means = small && (capital(first) ? small.m.replace(/\bthe\b/, "").trim() : small.m);
    const word: ReadWord = { ...first, text: text.slice(first.start, end.end), post: end.post, end: end.end, kind: n > 1 ? "name" : "english", entries: n > 1 ? [] : first.entries, phrase: `${means ?? ""} ${as}`.trim() };
    if (small) smalls.set(word, small);
    out.push(word);
  }
  return out;
}

/** Puts the words of a phrase together, where only spaces are between them. */
function joinPhrases(line: ReadWord[], smalls: Map<ReadWord, Part["small"]>, text: string): ReadWord[] {
  const parts = line.map((w): Part => ({ text: w.text, small: smalls.get(w), w: w.entries[0]?.w, pos: w.entries[0]?.pos }));
  const out: ReadWord[] = [];
  for (let i = 0; i < line.length; ) {
    let last = i;
    while (last + 1 < line.length && !line[last].post && !line[last + 1].pre) last++;
    // fil-ħdax-il: a hyphen goes on with the word
    const phrase = line[i].post.startsWith("-") ? undefined : phraseAt(parts, i, last);
    const words = line.slice(i, i + (phrase?.words ?? 1));
    const [first, end] = [words[0], words.at(-1)!];
    if (!phrase) out.push(first);
    else if (words.length === 1) out.push({ ...first, kind: "sure", phrase: phrase.en });
    else out.push({ pre: first.pre, text: text.slice(first.start, end.end), post: end.post, start: first.start, end: end.end, kind: "sure", entries: words.flatMap((w) => w.entries.slice(0, 1)), phrase: phrase.en });
    i += words.length;
  }
  return out;
}

/** Lines of words. `text` must already be tidy. */
export function readLines(reader: Reader, text: string): ReadWord[][] {
  const lines: ReadWord[][] = [[]];
  const smalls = new Map<ReadWord, Part["small"]>();
  let small: Token | undefined;
  let smallAt = 0;
  let pre = "";
  let at = 0;
  const between = (s: string) => {
    s.split("\n").forEach((part, i) => {
      if (i) {
        lines.push([]);
        pre = "";
      }
      const last = lines.at(-1)!.at(-1);
      // what touches the word before belongs to it; the rest waits for the next word
      const joined = last && !pre && (i === 0 || !part) ? part.match(/^\S*/)![0] : "";
      if (last) last.post += joined;
      pre += part.slice(joined.length).replace(/^\s+/, "");
    });
  };
  for (const token of reader.read(text)) {
    const start = at;
    at += token.t.length;
    if (token.art || token.join) {
      if (small) pre += small.t;
      small = token;
      smallAt = start;
    } else if (token.w) {
      const means = small ? bare(reader.small(small).m).split(";")[0] : "";
      const { kind, hits } = token.look!;
      const known = kind !== "name" && kind !== "none";
      const word: ReadWord = { pre, text: (small?.t ?? "") + token.t, post: "", start: small ? smallAt : start, end: at, kind, entries: known ? hits.map((h) => entry(reader, h, means)) : [] };
      if (small) smalls.set(word, { t: small.t, m: means });
      lines.at(-1)!.push(word);
      small = undefined;
      pre = "";
    } else {
      if (small) pre += small.t;
      small = undefined;
      between(token.t);
    }
  }
  return lines.filter((l) => l.length).map((l) => joinPhrases(joinEnglish(l, smalls, text), smalls, text));
}
