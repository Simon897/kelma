/**
 * Spelling mistakes in Maltese, for the reader (lib/reader.ts): which words sound alike, and how far one spelling is from another. The small
 * distances are the usual mistakes: no Maltese letters; għ, h or ħ left out or mixed; ie, i and e; double letters; b/p, d/t and the other pairs
 * that sound the same at the end of a word; q as k; and English spellings such as sh. Kinds of mistake: J. Bezzina's error analysis (malti.mt)
 * and the Kunsill tal-Malti's answers.
 */

/** Letters as the reader weighs them: għ is ʕ and ie is ɪ, one each. */
const letters = (w: string) => w.replace(/għ|gh/g, "ʕ").replace(/ie/g, "ɪ");

/** What a spelling sounds like, roughly: words that could be mistaken for each other share it. */
export function sound(w: string): string {
  return w
    .replace(/[àá]/g, "a").replace(/[èéìíe]/g, "i").replace(/[òóùúo]/g, "u")
    .replace(/għ|gh|[hħ'-]/g, "")
    .replace(/[jy]/g, "i").replace(/w/g, "u")
    .replace(/b/g, "p").replace(/d/g, "t").replace(/v/g, "f").replace(/[gġċcq]/g, "k").replace(/[żz]/g, "s").replace(/n(?=p)/g, "m")
    .replace(/(.)\1+/g, "$1")
    .replace(/^i(?=[^aiu])/, "");
}

/** The word as it is, and as it would be if parts of it were spelt as in English. */
export function respelt(w: string): [string, number][] {
  const out: [string, number][] = [[w, 0]];
  const add = (s: string, cost: number) => s !== w && !out.some(([x]) => x === s) && out.push([s, cost]);
  add(w.replace(/sh/g, "x").replace(/ch/g, "ċ"), 0.25);
  add(w.replace(/j/g, "ġ"), 0.4);
  add(w.replace(/sh/g, "x").replace(/ch/g, "ċ").replace(/j/g, "ġ").replace(/y/g, "j"), 0.45);
  add(w.replace(/ts/g, "z"), 0.4);
  add(w.replace(/o(għ|gh)o/, "oq$1o"), 0.4); // nogħod, for noqgħod
  add(w.replace(/ee/g, "i").replace(/oo/g, "u"), 0.4);
  return out;
}

const PAIRS: [string, number][] = [
  ...["cċ", "gġ", "hħ", "zż", "aà", "eè", "iì", "oò", "uù", "aá", "eé", "ií", "oó", "uú"].map((p): [string, number] => [p, 0.12]),
  ...["ij", "uw", "yj"].map((p): [string, number] => [p, 0.3]),
  ...["ɪi", "ɪe", "ʕh"].map((p): [string, number] => [p, 0.4]),
  ...["ei", "ou", "bp", "dt", "gk", "żs", "ġċ", "vf", "zs", "zż", "qk", "ʕħ", "mn", "ck"].map((p): [string, number] => [p, 0.5]),
  ...["ae", "ai", "ɪa", "sx", "żx", "ġx", "au", "ao"].map((p): [string, number] => [p, 0.9]),
];
const CLOSE = new Map(PAIRS.flatMap(([p, c]) => [[p, c], [p[1] + p[0], c]] as [string, number][]).reverse());
const change = (a: string, b: string) => (a === b ? 0 : (CLOSE.get(a + b) ?? 1.3));
/** What it costs to leave a letter out, or to add one, beside the letter before and after it. */
const spare = (c: string, before: string | undefined, after: string | undefined) =>
  c === "'" || c === "-" ? 0.12 : c === before || c === after ? 0.35 : c === "h" || c === "ʕ" || c === "q" ? 0.5 : c === "ħ" ? 0.8 : "aeiouɪ".includes(c) ? 0.8 : 1.1;

/** How far a written word is from a dictionary spelling: 0 the same, about 0.5 for one usual mistake, 1 and more for something else. */
export function distance(wrote: string, word: string): number {
  const a = letters(wrote);
  const b = letters(word);
  let two: number[] = [];
  let one: number[] = [0];
  for (let j = 1; j <= b.length; j++) one[j] = one[j - 1] + spare(b[j - 1], b[j - 2], b[j]) * (j === 1 && b[0] === "i" ? 0.4 : 1);
  for (let i = 1; i <= a.length; i++) {
    const row = [one[0] + spare(a[i - 1], a[i - 2], a[i]) * (i === 1 && a[0] === "i" ? 0.4 : 1)];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(one[j - 1] + change(a[i - 1], b[j - 1]), one[j] + spare(a[i - 1], a[i - 2], a[i]), row[j - 1] + spare(b[j - 1], b[j - 2], b[j]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 0.75);
    }
    two = one;
    one = row;
  }
  return one[b.length];
}
