"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import s from "./switch.module.css";

/**
 * An iPhone's switch (the user, 2026-12-31): a tap turns it over, and so does sliding a finger across it, which can still be slid back
 * before letting go. The knob widens while it is pressed. `set` is called once, on letting go.
 * With `row` it is a setting: the label on the left, the switch at the end of the row.
 */
export function Switch({ on, set, label, row }: { on: boolean; set: (on: boolean) => void; label: ReactNode; row?: boolean }) {
  const [held, setHeld] = useState<boolean | null>(null);
  const from = useRef(0);
  const slid = useRef(false);
  const shown = held ?? on;
  const move = (e: PointerEvent) => {
    if (held === null) return;
    const by = e.clientX - from.current;
    if (Math.abs(by) < 10) return;
    slid.current = true;
    from.current = e.clientX;
    setHeld(by > 0);
  };
  const stop = () => setHeld(null);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className={row ? `${s.switch} ${s.row}` : s.switch}
      data-on={shown || undefined}
      data-held={held !== null || undefined}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = e.clientX;
        slid.current = false;
        setHeld(on);
      }}
      onPointerMove={move}
      onPointerUp={() => {
        if (slid.current && held !== null && held !== on) set(held);
        stop();
      }}
      onPointerCancel={() => {
        slid.current = true;
        stop();
      }}
      // a tap, or the space bar; a slide has done its work already
      onClick={(e) => {
        const done = e.detail && slid.current;
        slid.current = false;
        if (done) return;
        set(!on);
      }}
    >
      <span aria-hidden className={s.track} />
      {label}
    </button>
  );
}
