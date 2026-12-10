/**
 * When a game's list runs out, it starts again from its first puzzle instead of showing an empty
 * screen (the user, 2026-12-10). The day keeps counting, so a repeat is a new game with its own number,
 * saved game and streak; only the puzzle comes round again. Adding more puzzles ends the repeat.
 */
export function repeatedIndex(index: number, count: number): number {
  return count > 0 && index >= count ? index % count : index;
}

/** A puzzle found by its `day`, from a list of days 0..n-1, repeated once the days run out. */
export function byDay<T extends { day: number }>(list: readonly T[], day: number): T | null {
  if (!Number.isInteger(day) || day < 0) return null;
  const own = list.find((p) => p.day === day);
  if (own) return own;
  const last = list.reduce((m, p) => Math.max(m, p.day), -1);
  if (day <= last) return null; // a gap inside the list stays a gap
  const again = list.find((p) => p.day === repeatedIndex(day, last + 1));
  return again ? { ...again, day } : null;
}
