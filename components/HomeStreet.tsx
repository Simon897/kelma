"use client";

import { useEffect, useState } from "react";
import { maltaSun } from "@/lib/street-time";
import { useAllDone } from "./DoneForToday";
import type { StreetLight } from "./street-light";
import { StreetScene } from "./StreetScene";
import { useStreetMood } from "./street-mood";

/**
 * The home page's street, in Malta's light at this hour (checked each minute), with Daisy walking the
 * pavement; she naps on her doorstep once all of today's games are done.
 */
export function HomeStreet() {
  const mood = useStreetMood();
  // noon until the clock is read in the browser: the street isn't drawn before then
  const [light, setLight] = useState<StreetLight>({ hour: 12, sunrise: 6, sunset: 18 });
  useEffect(() => {
    const tick = () => {
      const { hour, sunrise, sunset } = maltaSun();
      setLight({ hour, sunrise, sunset });
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  const done = useAllDone();
  return <StreetScene fill asleep={mood.asleep ?? done} light={mood.light ?? light} />;
}
