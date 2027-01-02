"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { t, type Lang } from "@/lib/i18n";
import type { Topic } from "@/lib/idioms";
import s from "./idioms.module.css";

/** The row of topics that stays at the top of the screen. It marks the one being read, and keeps that link in sight. */
export function TopicLinks({ lang, topics }: { lang: Lang; topics: Topic[] }) {
  const d = t(lang);
  const [here, setHere] = useState<Topic | null>(null);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 40;
      setHere(topics.findLast((x) => (document.getElementById(x)?.getBoundingClientRect().top ?? Infinity) < line) ?? null);
    };
    const later = () => (frame ||= requestAnimationFrame(look));
    look();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, [topics]);

  useEffect(() => {
    const row = bar.current?.firstElementChild;
    const link = row?.querySelector<HTMLElement>("[aria-current]");
    if (row) row.scrollLeft = link ? link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2 : 0;
  }, [here]);

  // no new step in the browser's history for each topic, so Back still leaves the page
  const jump = (e: MouseEvent, x: Topic) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(x)?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    document.getElementById(`${x}-t`)?.focus({ preventScroll: true });
  };

  return (
    <nav ref={bar} aria-label={d.idTopic} className={s.links}>
      <div>
        {topics.map((x) => (
          <a key={x} href={`#${x}`} aria-current={here === x || undefined} onClick={(e) => jump(e, x)}>
            {d.idTopics[x]}
          </a>
        ))}
      </div>
    </nav>
  );
}
