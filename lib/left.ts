/**
 * How many new recordings and translations the visitor has left today, as the Listen service last said (services/listen/, X-Left).
 * Kept only while the page is open. Nothing is known until the service has answered once, so a page that asked for nothing shows nothing.
 */
import { useSyncExternalStore } from "react";

export type Left = { listen?: number; translate?: number };

let day = "";
let left: Left = {};
const listeners = new Set<() => void>();
// the service counts by days that turn at midnight UTC
const today = () => new Date().toISOString().slice(0, 10);

let asked = 0;
/** The request each count came from. */
const from = { listen: 0, translate: 0 };

/** Call this before a request: what it returns takes in the X-Left of the answer, "listen=37;translate=52" or one of the two. */
export function askingLeft(): (header: string | null) => void {
  const mine = ++asked;
  return (header) => {
    if (!header) return;
    const next: Left = day === today() ? { ...left } : {};
    for (const [, what, n] of header.matchAll(/\b(listen|translate)=(\d+)/g)) {
      const k = what as keyof Left;
      // answers can come back out of order: the latest request knows best
      if (mine < from[k]) continue;
      from[k] = mine;
      next[k] = Number(n);
    }
    day = today();
    left = next;
    for (const f of listeners) f();
  };
}

/** When the counts start again, as the visitor's clock shows it: "01:00" in Malta's winter. */
export function startsAgain(now = new Date()): string {
  const at = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  return at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

const NONE: Left = {};
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const useLeft = (): Left => useSyncExternalStore(subscribe, () => (day === today() ? left : NONE), () => NONE);
