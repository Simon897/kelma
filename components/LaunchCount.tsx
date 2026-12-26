"use client";

import { useEffect } from "react";
import { countLaunchVisit } from "@/lib/launch-count";

/** Counts a visit that came through a link the user posted (lib/launch-count.ts). Shows nothing. */
export function LaunchCount() {
  useEffect(countLaunchVisit, []);
  return null;
}
