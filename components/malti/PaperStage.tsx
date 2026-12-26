"use client";

import { useEffect, useRef, useState } from "react";
import type { PaperScene } from "./paper-stage";
import s from "./malti.module.css";

/** One of the page's two paper scenes. A tap plays it again. A device without 3D gets a picture of it (public/media/malti-*.webp). */
export function PaperStage({ scene }: { scene: "cards" | "text" }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef<PaperScene | null>(null);
  const [flat, setFlat] = useState(false);
  const [run, setRun] = useState(0); // a fresh canvas each time, because a used one has lost its 3D
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = async () => {
      const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      const probe = document.createElement("canvas").getContext("webgl2");
      probe?.getExtension("WEBGL_lose_context")?.loseContext();
      if (saving || !probe) return setFlat(true);
      try {
        // the words are drawn on the paper, so their letters load first (the first name only: the fallback after it may not exist here)
        const font = (name: string) => getComputedStyle(el).getPropertyValue(name).split(",")[0].trim() || "sans-serif";
        const [make] = await Promise.all([
          scene === "cards" ? import("./cards-scene").then((m) => m.createCards) : import("./text-scene").then((m) => m.createText),
          document.fonts.load(`800 40px ${font("--font-bricolage")}`, "aħżġ").catch(() => {}),
          document.fonts.load(`700 40px ${font("--font-plex-serif")}`, "aħżġ").catch(() => {}),
        ]);
        if (gone) return;
        now.current = make({ canvas: el, still: motion.matches });
        seen.observe(el);
      } catch {
        if (!gone) setFlat(true);
      }
    };
    const seen = new IntersectionObserver(([e]) => now.current?.setVisible(e.isIntersecting), { threshold: 0.35 });
    const size = new ResizeObserver(() => now.current?.resize());
    size.observe(el);
    // the phone took the 3D back: the picture stands in for it
    const lost = () => {
      now.current?.dispose();
      now.current = null;
      setFlat(true);
    };
    const again = () => setRun((n) => n + 1);
    el.addEventListener("webglcontextlost", lost);
    start();
    motion.addEventListener("change", again);
    return () => {
      gone = true;
      motion.removeEventListener("change", again);
      el.removeEventListener("webglcontextlost", lost);
      seen.disconnect();
      size.disconnect();
      now.current?.dispose();
      now.current = null;
    };
  }, [scene, run]);
  return (
    <div className={s.stage} aria-hidden>
      {flat ? (
        // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser
        <img src={`/media/malti-${scene}.webp`} alt="" className={s.flat} />
      ) : (
        <canvas
          key={run}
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
