/**
 * A pasted Maltese text as the learners page shows it: each word with a short meaning to stand under it, and what its card says.
 * The word behind each form comes from lib/reader.ts, and a verb form's meaning ("it costs") from lib/verb-meaning.ts.
 */
import sensitiveWords from "../data/source/sensitive-words.json";
import { firstMeaning } from "./my-words";
import { phraseAt } from "./phrases";
import { formNotes, type Hit, type Look, type Reader, type Token } from "./reader";
import { sensitive } from "./sensitive-words";
import { readings } from "./verb-meaning";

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
  /** what several words mean together (please); `entries` then holds each word's own */
  phrase?: string;
}

const bare = (s: string) => s.replace(/\s*\([^)]*\)/g, "").trim();
const OWNER = /^(my|your|his|her|our|their)$/;

function entry(reader: Reader, hit: Hit, small: string): Entry {
  const [w, pos, gloss, , , hn] = reader.rows[hit.i];
  const full = w === "il-" ? "the" : rule.clean(w, gloss) || gloss;
  const verb = pos === "v.";
  const said = verb && (!hit.head || hit.parts?.length || hit.tags.length) ? readings(full, hit.tags, hit.parts ?? []).map((r) => r.text + (r.note ? ` (${r.note})` : "")) : [];
  // tifel's meaning names its own plural: "boy; ...; (plural tfal) children"
  const [, many, children] = full.match(/\(plural (\S+)\) ([^;,]+)/) ?? [];
  const plural = !hit.head && !!many && hit.form.replace(/^i(?=t)/, "") === many.replace(/^i(?=t)/, "");
  const first = plural ? children : bare(firstMeaning(full)).split(";")[0].split(", ")[0].replace(/\s+or\s+sth\.?.*$/, "");
  const owner = verb ? undefined : hit.parts?.[0]?.split(",")[0];
  let short = first;
  if (said.length) short = said[0].replace(/ \([^)]*\)$/, "");
  else if (/^particle /.test(first)) short = "(grammar word)";
  else if (owner && OWNER.test(owner)) short = `${owner} ${first}`;
  else if (small) short = `${small} ${first.replace(/^(an?|the) /, "")}`;
  // kotba is "books", not "book": said beside the meaning, since English plurals can't be made safely from it
  if (!plural && pos.startsWith("n.") && !hit.head && formNotes(hit.tags).some((n) => n.kind === "pl") && !formNotes(hit.tags).some((n) => n.kind === "one")) short += " (plural)";
  return { w, hn, pos, full, said, short, ...(hit.written && { written: hit.written }) };
}

/** The text as the page keeps it: positions are counted in this. */
export const tidyText = (text: string) => text.normalize("NFC").replace(/\r\n?/g, "\n");

/** Puts the words of a phrase together, where only spaces are between them. */
function joinPhrases(line: ReadWord[], text: string): ReadWord[] {
  const out: ReadWord[] = [];
  for (let i = 0; i < line.length; ) {
    let to = i + 1;
    while (to < line.length && !line[to - 1].post && !line[to].pre) to++;
    const phrase = phraseAt(line.slice(i, to).map((w) => w.text));
    const words = line.slice(i, i + (phrase?.words ?? 1));
    const [first, last] = [words[0], words.at(-1)!];
    out.push(phrase ? { pre: first.pre, text: text.slice(first.start, last.end), post: last.post, start: first.start, end: last.end, kind: "sure", entries: words.flatMap((w) => w.entries.slice(0, 1)), phrase: phrase.en } : first);
    i += words.length;
  }
  return out;
}

/** Lines of words. `text` must already be tidy. */
export function readLines(reader: Reader, text: string): ReadWord[][] {
  const lines: ReadWord[][] = [[]];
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
      lines.at(-1)!.push({ pre, text: (small?.t ?? "") + token.t, post: "", start: small ? smallAt : start, end: at, kind, entries: known ? hits.map((h) => entry(reader, h, means)) : [] });
      small = undefined;
      pre = "";
    } else {
      if (small) pre += small.t;
      small = undefined;
      between(token.t);
    }
  }
  return lines.filter((l) => l.length).map((l) => joinPhrases(l, text));
}
