"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PaperScene } from "./paper-stage";
import s from "./malti.module.css";

/** One of the page's two paper scenes. A tap plays it again. `children`: the flat picture for a device without 3D. */
export function PaperStage({ scene, children }: { scene: "cards" | "text"; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef<PaperScene | null>(null);
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = async () => {
      const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (saving || !document.createElement("canvas").getContext("webgl2")) return setFlat(true);
      try {
        // the words are drawn on the paper, so their letters load first (the first name only: the fallback after it may not exist here)
        const font = (name: string) => getComputedStyle(el).getPropertyValue(name).split(",")[0].trim() || "sans-serif";
        const [make] = await Promise.all([
          scene === "cards" ? import("./cards-scene").then((m) => m.createCards) : import("./text-scene").then((m) => m.createText),
          document.fonts.load(`800 40px ${font("--font-bricolage")}`, "aħżġ").catch(() => {}),
          document.fonts.load(`700 40px ${font("--font-plex-serif")}`, "aħżġ").catch(() => {}),
        ]);
        if (gone) return;
        now.current?.dispose();
        now.current = make({ canvas: el, still: motion.matches });
        seen.observe(el);
      } catch {
        if (!gone) setFlat(true);
      }
    };
    const seen = new IntersectionObserver(([e]) => now.current?.setVisible(e.isIntersecting), { threshold: 0.35 });
    const size = new ResizeObserver(() => now.current?.resize());
    size.observe(el);
    start();
    motion.addEventListener("change", start);
    return () => {
      gone = true;
      motion.removeEventListener("change", start);
      seen.disconnect();
      size.disconnect();
      now.current?.dispose();
      now.current = null;
    };
  }, [scene]);
  return (
    <div className={s.stage} aria-hidden>
      {flat ? (
        children
      ) : (
        <canvas
          ref={canvas}
          className={s.canvas}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            now.current?.tap(e.clientX - r.left, e.clientY - r.top);
          }}
        />
      )}
    </div>
  );
}
