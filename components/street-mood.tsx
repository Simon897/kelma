"use client";

import { createContext, useContext } from "react";
import type { StreetLight } from "./street-light";

/**
 * Lets the test page (/prototip/triq) set the street's hour and put Daisy to sleep. Without it the home
 * page follows Malta's clock, and Daisy naps when the day's games are done.
 */
export type StreetMood = { light?: StreetLight; asleep?: boolean };

export const StreetMoodContext = createContext<StreetMood>({});
export const useStreetMood = () => useContext(StreetMoodContext);
