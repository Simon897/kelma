"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { plexSerifMedium } from "@/lib/fonts-serif-word";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { speak, stopSpeaking } from "@/lib/speak";
import { Cat, type CatHandle } from "../cat/Cat";
import { PlayIcon, StopIcon } from "./icons";
import s from "./home-malti.module.css";

/** The one sentence, with what each word or phrase means in it (tests/read-words.test.ts compares it with the page's own answer). Its sound is one of the ready examples (data/source/listen-examples.json). */
const WORDS = [
  ["Kemm", "how much"],
  ["jiswa", "it costs"],
  ["dan,", "this"],
  ["jekk jogħġbok?", "please"],
] as const;
const SENTENCE = WORDS.map(([w]) => w).join(" ");
const STARTS = WORDS.map((_, i) => WORDS.slice(0, i).reduce((n, [w]) => n + w.length + 1, 0));

/**
 * The learners page's own section of the home page, "She listens" (chosen by the user from three, 2026-12-31): the words light up one by one,
 * each with its meaning, and the cat's head follows them. It plays once without sound when it is first seen, and with the voice on "Hear it".
 */
export function HomeMalti({ lang }: { lang: Lang }) {
  const d = t(lang);
  const [at, setAt] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const words = useRef<(HTMLSpanElement | null)[]>([]);
  const cat = useRef<CatHandle>(null);
  /** the turn that may light words: a tap ends the silent one */
  const turn = useRef(0);

  const light = useCallback((i: number) => {
    setAt(i);
    cat.current?.lookAt(words.current[i]);
    if (i < 0) cat.current?.content();
  }, []);

  useEffect(() => {
    let timer = 0;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        if (turn.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const mine = ++turn.current;
        const step = (i: number) => {
          if (mine !== turn.current) return;
          light(i < WORDS.length ? i : -1);
          if (i < WORDS.length) timer = window.setTimeout(step, 900, i + 1);
        };
        timer = window.setTimeout(step, 800, 0);
      },
      { threshold: 0.6 },
    );
    if (stage.current) seen.observe(stage.current);
    return () => {
      seen.disconnect();
      clearTimeout(timer);
      stopSpeaking();
    };
  }, [light]);

  const hear = async () => {
    if (playing) return stopSpeaking();
    const mine = ++turn.current;
    setPlaying(true);
    setFailed(false);
    const why = await speak(SENTENCE, STARTS, "normal", (i) => mine === turn.current && light(i), () => {});
    if (mine !== turn.current) return;
    setPlaying(false);
    setFailed(!!why);
  };

  return (
    <section aria-labelledby="home-malti" className={`${s.band} ${plexSerifMedium.variable}`}>
      <div className={s.in}>
        <div className={s.intro}>
          <h2 id="home-malti" className={`display-caps logo-caps ${s.title}`}>
            {d.mlTitle}
          </h2>
          <p className={s.sub}>{d.mlSub}</p>
        </div>
        <div ref={stage} className={s.stage}>
          <p lang="mt" className={s.sentence}>
            {WORDS.map(([w], i) => (
              <span key={w}>
                <span
                  ref={(el) => {
                    words.current[i] = el;
                  }}
                  data-on={i === at || undefined}
                >
                  {w}
                </span>{" "}
              </span>
            ))}
          </p>
          <p lang="en" className={s.meaning}>
            {at >= 0 && WORDS[at][1]}
          </p>
          <Cat ref={cat} className={s.cat} />
        </div>
        <div className={s.go}>
          <button type="button" onClick={hear} className={`btn-block ${s.hear}`}>
            {playing ? <StopIcon /> : <PlayIcon />}
            {playing ? d.mlStop : d.mlHear}
          </button>
          <Link href={href("malti", lang)} className={s.own}>
            {d.mlOwn}
          </Link>
          <p role="alert" className={s.note}>
            {failed && d.sayFailed}
          </p>
        </div>
      </div>
    </section>
  );
}
