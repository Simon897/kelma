"use client";

import { createContext, useContext } from "react";
import type { Phase } from "@/lib/street-time";

/**
 * How the home page's street looks: its time of day, and whether Daisy is livelier.
 * Prototype pages set it to try a time of day or a quieter Daisy; without it the home page follows
 * Malta's clock with a lively Daisy.
 */
export type StreetMood = { phase?: Phase; lively?: boolean; /** Daisy walks the street (the default). */ walk?: boolean;
  /** Prototype pages only: Daisy asleep as if the day's games were done. */ asleep?: boolean;
};

export const StreetMoodContext = createContext<StreetMood>({});
export const useStreetMood = () => useContext(StreetMoodContext);
