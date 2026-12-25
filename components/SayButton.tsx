"use client";

import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/i18n";
import { canSay, fetchSound, say } from "@/lib/say";
import s from "./say.module.css";

/**
 * Says a word aloud. The voice is a computer's, and visitors have to be told: the button's name says it, and so does
 * the about page. "tile" is the green button of a word's own page, "plain" the bare speaker beside a word in the home
 * page's book and on a card. If the sound can't be fetched, a paper label says so; "above" puts it over the button,
 * clear of the text under it, starting at the button or, late in a line, ending there.
 */
export function SayButton({ w, d, look = "tile", above, className = "" }: { w: string; d: Dict; look?: "tile" | "plain"; above?: "start" | "end"; className?: string }) {
  const [state, setState] = useState<"idle" | "wait" | "on" | "failed">("idle");
  const turn = useRef(0);
  useEffect(() => {
    // another word in the same place starts afresh
    turn.current++;
    setState("idle");
  }, [w]);
  useEffect(() => {
    if (state !== "failed") return;
    const t = setTimeout(() => setState("idle"), 5000);
    return () => clearTimeout(t);
  }, [state]);

  if (!canSay(w)) return null;
  const play = async () => {
    const mine = ++turn.current;
    const set = (to: typeof state) => mine === turn.current && setState(to);
    set("wait");
    try {
      await say(w, () => set("on"));
      set("idle");
    } catch {
      set("failed");
    }
  };
  const early = () => void fetchSound(w).catch(() => {});
  return (
    <span className={`${s.say} ${s[look]} ${className}`} data-state={state}>
      <button type="button" aria-label={d.say(w)} title={d.say(w)} onPointerEnter={(e) => e.pointerType === "mouse" && early()} onPointerDown={early} onClick={play}>
        <svg aria-hidden viewBox="0 0 24 24">
          <path d="M3 9.5h4.5L13 5v14l-5.5-4.5H3Z" />
          <path d="M16.5 9.5q1.6 2.5 0 5" />
          <path d="M19.5 7q3.2 5 0 10" />
        </svg>
      </button>
      <span role="status" className={above ? `${s.label} ${s[above]}` : s.label} >
        {state === "failed" && d.sayFailed}
      </span>
    </span>
  );
}
