"use client";

import { useEffect, useState } from "react";
import { maltaPhase, type Phase } from "@/lib/street-time";
import { StreetMoodContext } from "./street-mood";

/**
 * PROTOTYPE (2026-12-19): the home page with Daisy walking the street, and a bar to try the street at
 * each time of day. "Now" follows Malta's clock, as the real page would. "Rieqda" (asleep) puts her to
 * sleep as if the day's games were done.
 */
const PHASES: { k: Phase | "now"; label: string }[] = [
  { k: "now", label: "Issa" },
  { k: "dawn", label: "Sebħ" },
  { k: "day", label: "Jum" },
  { k: "dusk", label: "Inżul ix-xemx" },
  { k: "night", label: "Lejl" },
];

export function DaisyWalkLab({ children }: { children: React.ReactNode }) {
  const [pick, setPick] = useState<Phase | "now">("now");
  const [asleep, setAsleep] = useState(false);
  const [now, setNow] = useState<Phase | undefined>(undefined);
  useEffect(() => {
    const tick = () => setNow(maltaPhase());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  const phase = pick === "now" ? now : pick;
  const btn = (on: boolean) =>
    `min-h-11 rounded-full border-2 border-ink px-3 text-sm font-bold ${on ? "bg-ink text-limestone-50" : "bg-limestone-50 text-ink"}`;
  return (
    <StreetMoodContext.Provider value={{ phase, lively: true, walk: true, asleep }}>
      {children}
      <div
        className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-ink bg-limestone-50 p-2 shadow-lg"
        style={{ position: "fixed", left: 8, right: 8, bottom: 8, zIndex: 50 }}
      >
        {PHASES.map((p) => (
          <button key={p.k} type="button" className={btn(pick === p.k)} onClick={() => setPick(p.k)}>
            {p.label}
          </button>
        ))}
        <button type="button" aria-pressed={asleep} className={btn(asleep)} onClick={() => setAsleep((a) => !a)}>
          Rieqda {/* REVIEW */}
        </button>
      </div>
    </StreetMoodContext.Provider>
  );
}
