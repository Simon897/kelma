"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { SeatedCat } from "./seated-cat";

export type CatHandle = Pick<SeatedCat, "look" | "lookAt" | "content" | "sleep" | "stir" | "perk">;

/** The seated cat. `className` gives her box: a square, with her feet at the middle, seven eighths of the way down. She is only a picture to a screen reader. */
export function Cat({ ref, className }: { ref?: Ref<CatHandle>; className: string }) {
  const host = useRef<HTMLDivElement>(null);
  const cat = useRef<SeatedCat>(null);
  useEffect(() => {
    cat.current = new SeatedCat(host.current!);
    return () => {
      cat.current?.dispose();
      cat.current = null;
    };
  }, []);
  useImperativeHandle(
    ref,
    () => ({
      look: (x, y) => cat.current?.look(x, y),
      lookAt: (el) => cat.current?.lookAt(el),
      content: () => cat.current?.content(),
      sleep: (asleep, already) => cat.current?.sleep(asleep, already),
      stir: () => cat.current?.stir(),
      perk: (seconds) => cat.current?.perk(seconds),
    }),
    [],
  );
  return <div ref={host} aria-hidden className={`pointer-events-none absolute aspect-square ${className}`} />;
}
