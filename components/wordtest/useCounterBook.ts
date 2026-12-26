"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { maltaSun } from "@/lib/street-time";
import type { Popup, PopWord } from "../popup/popup-scene";

/** The home page's 3D book as the word test's notepad. `flat`: no 3D here, so the page is drawn as a plain sheet. */
export function useCounterBook() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const popup = useRef<Popup | null>(null);
  const [flat, setFlat] = useState(false);
  /** until the book has loaded, the word stands in the middle of its place */
  const [waiting, setWaiting] = useState(true);
  /** what stands and how full it is, for the book to pick up when it has loaded */
  const now = useRef<{ word: PopWord; full: number }>({ word: { letters: [], rootKey: "" }, full: 0.3 });
  const still = useRef(false);

  useEffect(() => {
    let gone = false;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const flatten = () => {
      popup.current?.dispose();
      popup.current = null;
      page.current?.removeAttribute("style");
      setWaiting(false);
      setFlat(true);
    };
    const start = async () => {
      still.current = motion.matches;
      const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (saving || !document.createElement("canvas").getContext("webgl2")) return flatten();
      try {
        const { createPopup } = await import("../popup/popup-scene");
        if (gone || popup.current || !canvas.current || !page.current) return;
        const p = createPopup({ canvas: canvas.current, page: page.current, still: motion.matches, onTap: () => {}, onLost: flatten, counter: { top: 18 } });
        const { hour, sunrise, sunset } = maltaSun();
        p.setLight({ hour, sunrise, sunset });
        p.fill(now.current.full);
        p.setWord(now.current.word, "type");
        p.resize();
        popup.current = p;
        setWaiting(false);
      } catch {
        if (!gone) flatten();
      }
    };
    start();
    const again = () => {
      popup.current?.dispose();
      popup.current = null;
      start();
    };
    motion.addEventListener("change", again);
    const size = new ResizeObserver(() => popup.current?.resize());
    if (canvas.current) size.observe(canvas.current);
    const seen = new IntersectionObserver(([e]) => popup.current?.setVisible(e.isIntersecting));
    if (canvas.current) seen.observe(canvas.current);
    return () => {
      gone = true;
      motion.removeEventListener("change", again);
      size.disconnect();
      seen.disconnect();
      popup.current?.dispose();
      popup.current = null;
    };
  }, []);

  /** Stands a word up. `green`: in the cover's green, for the number. */
  const stand = useCallback((text: string, green = false) => {
    const word: PopWord = { rootKey: "", letters: [...text.toLocaleUpperCase("mt")].map((c) => ({ c, root: green ? 0 : -1 })) };
    now.current.word = word;
    popup.current?.setWord(word, "type");
  }, []);
  const fill = useCallback((share: number) => {
    now.current.full = share;
    popup.current?.fill(share);
  }, []);
  const flip = useCallback((seconds: number) => popup.current?.flip(seconds), []);
  const moves = useCallback(() => !!popup.current && !still.current, []);
  return { canvas, page, flat, waiting, stand, fill, flip, moves };
}
