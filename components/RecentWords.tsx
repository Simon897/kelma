"use client";

import { useEffect, useRef, useState } from "react";
import { t, type Lang } from "@/lib/i18n";
import type { RecentWord } from "@/lib/recent-words";
import { wordHref } from "@/lib/word-href";
import s from "./RecentWords.module.css";

/**
 * "New in the dictionary" under the Dizzjunarju book on the home page: the five words added most recently
 * (lib/recent-words.ts), in Codex's "Index" design (chosen by the user 2026-12-21 from three
 * prototypes): serif headwords in book green, underlined, straight on the sand, with gold diamonds between
 * them and the part of speech and meaning underneath. No boxes.
 *
 * The row rolls left by scrolling, so it can also be swiped: it rests 1.5 s, then moves 23 px a second.
 * It stops while a mouse is over it, a word has focus, the page is hidden or the row is off screen, and
 * for 3 s after a swipe; the button beside the heading pauses it for good. The list is drawn twice so the
 * loop has no seam; the second copy is hidden from screen readers and the keyboard. With reduced motion
 * it is one still row to scroll by hand, without the button. On phones it runs to the screen's edges.
 */
function Row({ words, paused }: { words: RecentWord[]; paused: boolean }) {
  const rail = useRef<HTMLDivElement>(null);
  const holdUntil = useRef(0);

  useEffect(() => {
    const el = rail.current;
    const group = el?.querySelector("ul");
    if (!el || !group) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let position = 0;
    let width = 0;
    let hovered = false;
    let touching = false;
    let visible = false;
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    visibility.observe(el);
    const resize = new ResizeObserver(() => {
      width = group.getBoundingClientRect().width;
    });
    resize.observe(group);

    // keeps fractional progress between frames, even where browsers round scrollLeft
    function tick(now: number) {
      if (previous && width && now > holdUntil.current) {
        position = (position + Math.min(now - previous, 50) * 0.023) % width;
        el!.scrollLeft = position;
      } else {
        position = el!.scrollLeft;
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !paused && !reduced.matches && !document.hidden && !hovered && !touching && !el!.matches(":focus-within")) {
        frame = requestAnimationFrame(tick);
      }
    }
    const enter = (e: PointerEvent) => {
      hovered = e.pointerType === "mouse";
      sync();
    };
    const leave = () => {
      hovered = false;
      sync();
    };
    const start = () => {
      touching = true;
      sync();
    };
    const end = () => {
      if (!touching) return;
      touching = false;
      holdUntil.current = performance.now() + 3000;
      sync();
    };
    // a word reached with the keyboard is brought fully into view
    const focus = (e: FocusEvent) => {
      sync();
      const link = e.target as HTMLElement;
      if (!link.matches("a:focus-visible")) return;
      const box = link.getBoundingClientRect();
      const view = el.getBoundingClientRect();
      if (box.left < view.left + 8 || box.right > view.right - 8) el.scrollLeft += box.left - view.left - (view.width - box.width) / 2;
    };
    const events = new AbortController();
    const options = { signal: events.signal };
    el.addEventListener("pointerenter", enter, options);
    el.addEventListener("pointerleave", leave, options);
    el.addEventListener("touchstart", start, { ...options, passive: true });
    el.addEventListener("touchend", end, options);
    el.addEventListener("touchcancel", end, options);
    el.addEventListener("focusin", focus, options);
    el.addEventListener("focusout", () => requestAnimationFrame(() => !events.signal.aborted && sync()), options);
    document.addEventListener("visibilitychange", sync, options);
    reduced.addEventListener("change", sync, options);
    holdUntil.current = performance.now() + 1500;
    sync();
    return () => {
      events.abort();
      visibility.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused]);

  return (
    <div className={s.rail} ref={rail} tabIndex={-1}>
      {[false, true].map((copy) => (
        <ul key={String(copy)} aria-hidden={copy || undefined}>
          {words.map(({ word, hn, meaning, pos }) => (
            <li key={word + hn}>
              {/* a plain link: word pages are built without Next's navigation files (lib/word-href.ts) */}
              <a href={wordHref(word, hn)} tabIndex={copy ? -1 : undefined}>
                <strong lang="mt">{word}</strong>
                <span className={s.gloss}>
                  <i>{pos}</i> <span lang="en">{meaning}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export function RecentWords({ lang, words }: { lang: Lang; words: RecentWord[] }) {
  const d = t(lang);
  const [paused, setPaused] = useState(false);
  if (words.length === 0) return null;
  return (
    <section aria-labelledby="recent-words-title" className={s.panel}>
      <div className={s.title}>
        <h2 id="recent-words-title">{d.homeRecentWords}</h2>
        <button type="button" aria-label={paused ? d.homeRecentPlay : d.homeRecentPause} onClick={() => setPaused(!paused)}>
          <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d={paused ? "M4 1 15 8 4 15Z" : "M3 2h4v12H3zM9 2h4v12H9z"} />
          </svg>
        </button>
      </div>
      <Row words={words} paused={paused} />
    </section>
  );
}
