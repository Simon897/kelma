"use client";

import { useEffect, useState } from "react";
import { maltaPhase, type Phase } from "@/lib/street-time";
import { useAllDone } from "./DoneForToday";
import { StreetScene } from "./StreetScene";
import { useStreetMood } from "./street-mood";

/**
 * The home page's street, at Malta's time of day (checked each minute), with Daisy walking the
 * pavement (Codex's walking street, live since 2026-12-19); she naps on her doorstep once all of
 * today's games are done.
 */
export function HomeStreet() {
  const mood = useStreetMood();
  const [phase, setPhase] = useState<Phase>("day");
  useEffect(() => {
    const tick = () => setPhase(maltaPhase());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  const done = useAllDone();
  return <StreetScene fill asleep={mood.asleep ?? done} phase={mood.phase ?? phase} lively={mood.lively ?? true} walk={mood.walk ?? true} />;
}
