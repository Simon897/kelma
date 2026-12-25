/**
 * A number with its noun, as the user confirmed on 2026-12-25: 5 punti, 12-il punt, 25 punt. The noun is
 * plural from 2 to 10 (also 102 to 110) and singular after that, with -il from 11 to 19.
 */
export function counted(n: number, plural: string, singular: string): string {
  const r = n % 100;
  if (n === 0 || (r >= 2 && r <= 10)) return `${n} ${plural}`;
  return r >= 11 && r <= 19 ? `${n}-il ${singular}` : `${n} ${singular}`;
}
