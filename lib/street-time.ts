/**
 * The time of day in Malta, for the street on the home page (since 2026-12-16).
 */
export type Phase = "dawn" | "day" | "dusk" | "night";

/** Malta's local date and hour (DST included), from any moment. */
function maltaClock(now: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Malta",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((x) => [x.type, Number(x.value)]),
  ) as Record<string, number>;
  const hour = p.hour + p.minute / 60;
  // summer time when Malta is two hours ahead of UTC
  const utc = now.getUTCHours() + now.getUTCMinutes() / 60;
  const dst = (((hour - utc) % 24) + 24) % 24 > 1.5;
  const doy = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 0)) / 86400000);
  return { month: p.month, day: p.day, hour, dst, doy };
}

/**
 * Sunrise and sunset in Malta, near enough (within about 15 minutes): the day is 9.6 hours long at
 * midwinter and 14.4 at midsummer, centred on noon local standard time.
 */
export function maltaSun(now = new Date()) {
  const c = maltaClock(now);
  const length = 12 + 2.4 * Math.sin((2 * Math.PI * (c.doy - 80)) / 365.25);
  const noon = 12.05 + (c.dst ? 1 : 0);
  return { ...c, sunrise: noon - length / 2, sunset: noon + length / 2 };
}

/** Dawn runs from half an hour before sunrise to 45 minutes after it; dusk mirrors it at sunset. */
export function phaseAt(s: { hour: number; sunrise: number; sunset: number }): Phase {
  if (s.hour >= s.sunrise - 0.5 && s.hour < s.sunrise + 0.75) return "dawn";
  if (s.hour >= s.sunset - 0.75 && s.hour < s.sunset + 0.5) return "dusk";
  if (s.hour >= s.sunrise && s.hour < s.sunset) return "day";
  return "night";
}

export const maltaPhase = (now = new Date()) => phaseAt(maltaSun(now));

