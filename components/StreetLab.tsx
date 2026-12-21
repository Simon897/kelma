"use client";

import { useEffect, useMemo, useState } from "react";
import { maltaSun } from "@/lib/street-time";
import { StreetMoodContext } from "./street-mood";

const clock = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;

/**
 * For checking the home page's street: drag through the day, play all of it in 30 seconds, or put Daisy
 * to sleep as if the day's games were done.
 */
export function StreetLab({ children }: { children: React.ReactNode }) {
  const [now, setNow] = useState<Date | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [asleep, setAsleep] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setPick((h) => ((h ?? 6) + 0.08) % 24), 100);
    return () => clearInterval(id);
  }, [playing]);

  const mood = useMemo(() => {
    if (!now) return {};
    const { hour, sunrise, sunset } = maltaSun(now);
    return { asleep, light: { hour: pick ?? hour, sunrise, sunset } };
  }, [now, pick, asleep]);
  const hour = pick ?? (now ? maltaSun(now).hour : 12);
  const btn = (sel: boolean) =>
    `min-h-11 rounded-full border-2 border-ink px-3 text-sm font-bold ${sel ? "bg-ink text-limestone-50" : "bg-limestone-50 text-ink"}`;
  return (
    <StreetMoodContext.Provider value={mood}>
      {children}
      <div
        className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-ink bg-limestone-50 p-2 shadow-lg"
        style={{ position: "fixed", left: 8, right: 8, bottom: 8, zIndex: 50 }}
      >
        <label className="flex min-h-11 w-full max-w-md items-center gap-3 px-2 text-sm font-bold text-ink">
          <span className="w-12 tabular-nums">{clock(hour)}</span>
          <input
            type="range"
            min={0}
            max={23.9}
            step={0.1}
            value={hour}
            aria-label="Il-ħin"
            className="h-11 grow accent-ink"
            onChange={(e) => {
              setPlaying(false);
              setPick(Number(e.target.value));
            }}
          />
        </label>
        <button type="button" className={btn(pick === null)} onClick={() => { setPlaying(false); setPick(null); }}>
          Issa
        </button>
        <button type="button" className={btn(playing)} aria-pressed={playing} onClick={() => setPlaying(!playing)}>
          Ġurnata sħiħa
        </button>
        <button type="button" className={btn(asleep)} aria-pressed={asleep} onClick={() => setAsleep(!asleep)}>
          Rieqda
        </button>
      </div>
    </StreetMoodContext.Provider>
  );
}
