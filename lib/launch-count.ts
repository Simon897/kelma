import { SITE_URL, SUGGEST_URL, DRAFTS } from "./site";

/**
 * Visits from the links the user posts (their yes, 2026-12-26). Cloudflare's visitor counts leave out
 * everything after "?", so a post's link carries a name of its own, kelmtejn.mt/?from=facebook, and each
 * visit through it adds one to that name in the "Launch links" tab of the user's Google Sheet
 * (scripts/suggestion-box.gs). Only the name is sent, and nothing is kept on the device.
 */

/** A link's name: small letters, digits and hyphens. scripts/suggestion-box.gs has the same rule. */
const NAME = /^[a-z0-9-]{2,30}$/;

/**
 * Runs in the page's head, before React: takes the name out of the address, so that a reload, or the
 * address copied and passed on, isn't counted as another visit from the post.
 */
export const LAUNCH_SCRIPT = `try{var u=new URL(location.href),f=u.searchParams.get("from");if(f!==null){window.__launchFrom=f;u.searchParams.delete("from");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}}catch(e){}`;

/** The name as counted, or null if it can't be one. */
export function launchName(raw: unknown): string | null {
  const name = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return NAME.test(name) ? name : null;
}

/** Sends the visit once, and only from the real site. */
export function countLaunchVisit(): void {
  if (typeof window === "undefined") return;
  const w = window as Window & { __launchFrom?: string };
  const name = launchName(w.__launchFrom);
  delete w.__launchFrom;
  if (DRAFTS || !name || !SUGGEST_URL || window.location.host !== new URL(SITE_URL).host) return;
  try {
    // As in lib/analytics.ts: a "simple" request whose reply isn't needed.
    void fetch(SUGGEST_URL, { method: "POST", mode: "no-cors", keepalive: true, body: new URLSearchParams({ kind: "from", from: name }) }).catch(() => {});
  } catch {
    /* offline or blocked: ignore */
  }
}
