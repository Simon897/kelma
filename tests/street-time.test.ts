import { describe, expect, it } from "vitest";
import { maltaPhase, maltaSun } from "../lib/street-time";

// Malta is UTC+1 in winter and UTC+2 in summer.
const at = (iso: string) => new Date(iso);

describe("Malta's sun for the street", () => {
  it("rises and sets near the real times (within about 15 minutes)", () => {
    const dec = maltaSun(at("2026-12-16T12:00:00Z")); // real: 07:09 and 16:53
    expect(dec.sunrise).toBeGreaterThan(7.0);
    expect(dec.sunrise).toBeLessThan(7.35);
    expect(dec.sunset).toBeGreaterThan(16.65);
    expect(dec.sunset).toBeLessThan(17.0);
    const jun = maltaSun(at("2026-06-21T12:00:00Z")); // real: 05:45 and 20:22, summer time
    expect(jun.dst).toBe(true);
    expect(jun.sunrise).toBeGreaterThan(5.55);
    expect(jun.sunrise).toBeLessThan(6.0);
    expect(jun.sunset).toBeGreaterThan(20.0);
    expect(jun.sunset).toBeLessThan(20.5);
  });

  it("names the time of day", () => {
    expect(maltaPhase(at("2026-12-16T06:00:00Z"))).toBe("dawn"); // 07:00 in Malta
    expect(maltaPhase(at("2026-12-16T11:00:00Z"))).toBe("day");
    expect(maltaPhase(at("2026-12-16T15:45:00Z"))).toBe("dusk"); // 16:45
    expect(maltaPhase(at("2026-12-16T21:00:00Z"))).toBe("night");
    expect(maltaPhase(at("2026-06-21T16:00:00Z"))).toBe("day"); // 18:00, summer
    expect(maltaPhase(at("2026-06-21T18:00:00Z"))).toBe("dusk"); // 20:00
    expect(maltaPhase(at("2026-06-21T21:00:00Z"))).toBe("night"); // 23:00
  });
});
