/** The limits that keep the Listen service free, for the voice and for translation. Pure, so the tests can move the clock. */

export type Limits = { charsAMonth: number; charsADay: number; newAMinute: number; newAVisitorADay: number };

export const LIMITS: Limits = {
  /** Microsoft's free allowance is 500,000 characters a month; the service stops a little before it. */
  charsAMonth: 480_000,
  /** So that one busy or hostile day can't use up the month. */
  charsADay: 40_000,
  /** Microsoft's free plan makes 20 recordings a minute, and one sentence is one recording. */
  newAMinute: 18,
  /** New recordings one visitor can ask for in a day. Saved ones don't count. */
  newAVisitorADay: 40,
};

/**
 * Translation has a ledger of its own. Google's 500,000 free characters a month are a credit, not a stop: past them it charges the
 * user's card. So this month's limit is what keeps it free. Google's months turn at midnight in California, 7 or 8 hours after ours,
 * so one more day's limit can fall in its old month: the two together stay under 500,000.
 */
export const TRANSLATE_LIMITS: Limits = { charsAMonth: 450_000, charsADay: 40_000, newAMinute: 60, newAVisitorADay: 60 };

export type Ledger = { month: string; chars: number; day: string; today: number; salt: string; visitors: Record<string, number>; recent: number[] };
export type Refusal = "busy" | "visitor" | "resting";

export const emptyLedger = (): Ledger => ({ month: "", chars: 0, day: "", today: 0, salt: "", visitors: {}, recent: [] });

/** Starts a new month or day when it is time. Yesterday's visitors are forgotten, and so is the salt their addresses were hidden with. */
export function turn(l: Ledger, now: number, newSalt: () => string): Ledger {
  const iso = new Date(now).toISOString(),
    month = iso.slice(0, 7),
    day = iso.slice(0, 10);
  return {
    ...l,
    ...(l.month === month ? {} : { month, chars: 0 }),
    ...(l.day === day ? {} : { day, today: 0, salt: newSalt(), visitors: {} }),
    recent: l.recent.filter((t) => t > now - 60_000 && t <= now),
  };
}

/** Books one new recording, or says why not. `l` has been through turn(). */
export function book(l: Ledger, now: number, visitor: string, chars: number, limits: Limits = LIMITS): { ledger: Ledger; why: Refusal | null } {
  const used = l.visitors[visitor] ?? 0;
  // written so that a count that isn't a number refuses too
  const why: Refusal | null =
    !(l.chars + chars <= limits.charsAMonth && l.today + chars <= limits.charsADay) ? "resting" : used >= limits.newAVisitorADay ? "visitor" : l.recent.length >= limits.newAMinute ? "busy" : null;
  if (why) return { ledger: l, why };
  return { ledger: { ...l, chars: l.chars + chars, today: l.today + chars, visitors: { ...l.visitors, [visitor]: used + 1 }, recent: [...l.recent, now] }, why };
}

/** How many more this visitor may ask for today. */
export const leftFor = (l: Ledger, visitor: string, limits: Limits = LIMITS): number => Math.max(0, limits.newAVisitorADay - (l.visitors[visitor] ?? 0));

/** Undoes book() when the text was never used. The minute's count stays, so that an outage isn't hammered. */
export function giveBack(l: Ledger, visitor: string, chars: number): Ledger {
  const less = (n = 0, by = 1) => Math.max(0, n - by);
  return { ...l, chars: less(l.chars, chars), today: less(l.today, chars), visitors: { ...l.visitors, [visitor]: less(l.visitors[visitor]) } };
}
