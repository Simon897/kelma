// Everyday reading first (the user's rule, 2026-12-08): a game word that is its own headword and also
// a form of a commoner word shows the common reading first. ĦADRA reads
// "green (feminine of aħdar); a wedding party", not just "a wedding party".
// The words come from data/dizzjunarju/form-first.json (word -> the headword it's a form of), the same
// list the Dizzjunarju's search uses, so the games and the dictionary agree.

const KIND = { f: "feminine of", m: "masculine of", pl: "plural of", comp: "comparative of", sing: "singular of", coll: "collective of", dual: "dual of" };
const first = (gloss) => String(gloss ?? "").split(";")[0].trim();

/**
 * @param {Record<string, string>} formFirst  data/dizzjunarju/form-first.json
 * @param {Array} rows                         data/dizzjunarju/words.json
 * @returns {(word: string, ownGloss: string) => string}  the gloss to show for a word (uppercase or not)
 */
export function makeFormFirst(formFirst, rows) {
  const heads = new Map();
  for (const r of rows) if (!heads.has(r[0])) heads.set(r[0], r);
  const lower = new Map(Object.entries(formFirst).map(([w, h]) => [w.toLocaleLowerCase("mt"), h]));
  return (word, ownGloss) => {
    const w = word.toLocaleLowerCase("mt");
    const head = heads.get(lower.get(w));
    if (!head) return ownGloss;
    const reading = first(head[2]);
    if (!reading || String(ownGloss).startsWith(`${reading} (`)) return ownGloss;
    const kind = (head[6] ?? []).find(([, form]) => form === w)?.[0];
    const note = `${KIND[kind] ?? "a form of"} ${head[0]}`;
    const own = first(ownGloss);
    return own ? `${reading} (${note}); ${own}` : `${reading} (${note})`;
  };
}
