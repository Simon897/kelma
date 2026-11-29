// Shared helpers for word discovery: strip MediaWiki markup, and split Maltese text into words.
//
// Maltese tokenising rules:
// - The article and its assimilated forms come off the front: il-, l-, ix-, iċ-, id-, in-, ir-, is-,
//   it-, iz-, iż-, and the same after a preposition: tal-, tax-, fil-, fl-, mill-, bil-, għall-, sal-,
//   lill-, mal-, bħall-, ġol- ... ("fil-belt" → "belt").
// - Elided words with an apostrophe come off the front: b', f', m', x', s', t', l' ("b'saħħtu" → "saħħtu").
// - A trailing apostrophe stays (ta', ma', sa' are words).
// - What's left is split on hyphens (compounds), and each part is a word.

/** Remove MediaWiki markup, leaving the running text. */
export function stripWiki(t) {
  t = t.replace(/<!--[\s\S]*?-->/g, " ");
  t = t.replace(/<ref[^>/]*\/>/gi, " ");
  t = t.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, " ");
  t = t.replace(/<(math|code|pre|source|syntaxhighlight|gallery|timeline|score|chem|hiero)[^>]*>[\s\S]*?<\/\1>/gi, " ");
  // templates and tables, innermost first
  for (let prev = ""; prev !== t; ) {
    prev = t;
    t = t.replace(/\{\{[^{}]*\}\}/g, " ");
  }
  for (let prev = ""; prev !== t; ) {
    prev = t;
    t = t.replace(/\{\|(?:(?!\{\||\|\})[\s\S])*\|\}/g, " ");
  }
  // links, innermost first: files, categories and interwiki go; others keep their shown text
  for (let prev = ""; prev !== t; ) {
    prev = t;
    t = t.replace(/\[\[([^[\]]*)\]\]/g, (_, inner) => {
      const colon = inner.indexOf(":");
      if (colon > 0) {
        const ns = inner.slice(0, colon).trim().toLowerCase();
        if (/^(stampa|file|image|immaġni|kategorija|category|media|mudell|template|wikipedija|wikipedia|wikt|wiktionary|commons|s|q|n|b|v|[a-z]{2,3}(-[a-z]+)?)$/.test(ns)) return " ";
      }
      const bar = inner.lastIndexOf("|");
      return bar >= 0 ? inner.slice(bar + 1) : inner;
    });
  }
  t = t.replace(/\[(?:https?:)?\/\/[^\s\]]+\s*([^\]]*)\]/g, " $1 ");
  t = t.replace(/https?:\/\/\S+/g, " ");
  t = t.replace(/'{2,}/g, ""); // bold and italic
  t = t.replace(/<[^>]+>/g, " ");
  t = t.replace(/&nbsp;|&[a-z]+;|&#\d+;/g, " ");
  t = t.replace(/^[ \t]*[|!].*$/gm, " "); // stray table rows
  t = t.replace(/^=+\s*(.*?)\s*=+\s*$/gm, "$1.");
  t = t.replace(/^[*#:;]+/gm, "");
  return t;
}

export function sentences(text) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const ARTICLE = /^(?:i|ta|fi|f|mi|m|bi|b|għa|sa|li|ma|bħa|ġo)?(?:l|ll|ċ|d|n|r|s|t|x|z|ż)-/iu;
const ELIDED = /^[a-zħġċż]{1,2}'(?=\p{L})/iu;

/**
 * Words in a sentence, in order: [{ w: lowercased word, cap: written with a capital, first: first word of the sentence }].
 */
export function words(sentence) {
  const out = [];
  // digits are matched too, so that "fl-1990" and "fl- 1990" lose their article like "fil-belt" does
  const raw = sentence.replace(/[’‘`]/g, "'").match(/[\p{L}\p{M}\p{N}'-]+/gu) ?? [];
  let first = true;
  for (let tok of raw) {
    tok = tok.normalize("NFC").replace(/^[-']+/, "");
    tok = tok.replace(ELIDED, "");
    tok = tok.replace(ARTICLE, "");
    tok = tok.replace(/-+$/, "");
    for (const part of tok.split("-")) {
      const p = part.replace(/^'+/, "");
      if (!p || !/\p{L}/u.test(p) || /\p{N}/u.test(p)) continue;
      out.push({ w: p.toLowerCase(), cap: p[0] !== p[0].toLowerCase(), first });
      first = false;
    }
    first = false;
  }
  return out;
}

/** Same rule as otherISpelling in lib/dizzjunarju-book.ts: the i in front of two consonants. */
export function otherISpelling(n) {
  const twoConsonants = (w) => w.length > 2 && !/[aeiou]/.test(w[0]) && !/[aeiou]/.test(w[1]);
  if (n.startsWith("i") && twoConsonants(n.slice(1))) return n.slice(1);
  if (twoConsonants(n)) return "i" + n;
  return "";
}

/** Fold to plain ASCII letters, like normalise() in lib/dizzjunarju-book.ts. */
export function fold(s) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/ċ/g, "c")
    .replace(/ġ/g, "g")
    .replace(/ħ/g, "h")
    .replace(/ż/g, "z")
    .replace(/[^a-z]/g, "");
}

// English function words: a word often next to one of these is likely English (a title, a quote).
// None of them is a Maltese word once the article is split off.
export const ENGLISH_FUNCTION = new Set("the of and on for to is by with from at an as or his her are was be this that it its which".split(" "));
