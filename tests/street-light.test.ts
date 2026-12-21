import { describe, expect, it } from "vitest";
import { darkPanes, skyMix } from "../components/street-light";
import { phaseAt } from "../lib/street-time";

// midwinter and midsummer in Malta
const DAYS = [
  { sunrise: 7.25, sunset: 16.85 },
  { sunrise: 5.85, sunset: 20.25 },
];

describe("the street's light", () => {
  it("fades between the times of day without a jump, midnight included", () => {
    for (const day of DAYS) {
      let last = skyMix({ hour: 23.99, ...day });
      for (let i = 0; i < 24 * 60; i++) {
        const now = skyMix({ hour: i / 60, ...day });
        for (const k of ["dawn", "dusk", "night", "glow", "sun"] as const) expect(Math.abs(now[k] - last[k]), `${k} at ${i / 60}`).toBeLessThan(0.06);
        last = now;
      }
    }
  });

  it("agrees with the phase: full day is untinted, and night shows only while it is night", () => {
    for (const day of DAYS)
      for (let i = 0; i < 24 * 60; i++) {
        const l = { hour: i / 60, ...day },
          mix = skyMix(l),
          phase = phaseAt(l);
        if (phase === "day") expect([mix.dawn, mix.dusk, mix.night, mix.glow]).toEqual([0, 0, 0, 0]);
        if (phase !== "night") expect(mix.night).toBeCloseTo(0);
        else expect(mix.sun).toBeCloseTo(0);
      }
    expect(skyMix({ hour: 0, ...DAYS[0] })).toEqual({ dawn: 0, dusk: 0, night: 1, glow: 0.9, sun: 0 });
  });

  it("puts the windows out one by one, until all are dark in the small hours", () => {
    const dark = (hour: number) => darkPanes({ hour, ...DAYS[0] }, "desktop").length;
    expect(dark(20)).toBe(0);
    expect(dark(23)).toBeGreaterThan(3);
    expect(dark(23)).toBeLessThan(12);
    expect(dark(3)).toBe(15);
  });
});
