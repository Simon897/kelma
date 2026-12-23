/**
 * Which letters of a word are its root's: ktieb with the root k-t-b gives [0, 1, -1, -1, 2]. Each number is the
 * letter's place in the root, or -1. Used by the pop-up dictionary, where the root's letters stay standing while
 * the others change.
 *
 * Matched from the end of the word, so that in nkiteb or tektib the root is found after the prefix, and as many
 * letters as possible in order, because weak letters (w, j) often disappear: kien, from k-w-n, keeps k and n.
 */
export function rootLetters(word: string, root: string): number[] {
  const a = [...word.toLocaleLowerCase("mt")];
  const b = [...root.toLocaleLowerCase("mt").replaceAll("-", "")];
  const best = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) best[i][j] = a[i - 1] === b[j - 1] ? best[i - 1][j - 1] + 1 : Math.max(best[i - 1][j], best[i][j - 1]);
  const out = a.map(() => -1);
  for (let i = a.length, j = b.length; i > 0 && j > 0; ) {
    if (a[i - 1] === b[j - 1]) out[--i] = --j;
    else if (best[i - 1][j] >= best[i][j - 1]) i--;
    else j--;
  }
  return out;
}
