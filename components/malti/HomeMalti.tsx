"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { plexSerifMedium } from "@/lib/fonts-serif-word";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { speak, stopSpeaking } from "@/lib/speak";
import { Cat, type CatHandle } from "../cat/Cat";
import { PlayIcon, StopIcon } from "./icons";
import s from "./home-malti.module.css";

/** The one sentence, with what each word means in it (tests/read-words.test.ts compares it with the page's own answer). Its sound is one of the ready examples (data/source/listen-examples.json). */
const WORDS = [
  ["Il-qattusa", "the cat"],
  ["rieqda.", "asleep"],
  ["Tqajjimhiex!", "don't wake her"],
] as const;
/** the word that wakes her */
const WAKES = 2;
const SENTENCE = WORDS.map(([w]) => w).join(" ");
const STARTS = WORDS.map((_, i) => WORDS.slice(0, i).reduce((n, [w]) => n + w.length + 1, 0));

/** What the section asks of the cat. */
type Listener = Pick<CatHandle, "sleep" | "stir" | "perk">;

/**
 * The learners page's own section of the home page (chosen by the user from three, twice: "She listens", then this sentence, 2026-12-31).
 * The cat is asleep. "Hear it" makes her open one eye, the last word wakes her, and when all is quiet she falls asleep again. The words
 * light up as they are said, each with its meaning. Nothing plays by itself, because that would wake her before anyone asked.
 * `children`: where she sits.
 */
export function MaltiPanel({ lang, cat, children }: { lang: Lang; cat: RefObject<Listener | null>; children: ReactNode }) {
  const d = t(lang);
  const [at, setAt] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const doze = useRef(0);

  useEffect(
    () => () => {
      clearTimeout(doze.current);
      stopSpeaking();
    },
    [],
  );

  const light = (i: number) => {
    setAt(i);
    if (i === WAKES) {
      cat.current?.sleep(false);
      cat.current?.perk(1.3);
    }
    if (i < 0) doze.current = window.setTimeout(() => cat.current?.sleep(), 1500);
  };

  const hear = async () => {
    if (playing) return stopSpeaking();
    clearTimeout(doze.current);
    cat.current?.sleep();
    cat.current?.stir();
    setPlaying(true);
    setFailed(false);
    const why = await speak(SENTENCE, STARTS, "normal", light, () => {});
    setPlaying(false);
    setFailed(!!why);
  };

  return (
    <>
      <div className={s.intro}>
        <h2 id="home-malti" className={`display-caps logo-caps ${s.title}`}>
          {d.mlTitle}
        </h2>
        <p className={s.sub}>{d.mlSub}</p>
      </div>
      <div className={s.stage}>
        <p lang="mt" className={s.sentence}>
          {WORDS.map(([w], i) => (
            <span key={w}>
              <span data-on={i === at || undefined}>{w}</span>{" "}
            </span>
          ))}
        </p>
        <p lang="en" className={s.meaning}>
          {at >= 0 && WORDS[at][1]}
        </p>
        {children}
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
    </>
  );
}

/** That section alone, on green. With "Idjomi u Qwiel" beside it: HomeTabs.tsx. */
export function HomeMalti({ lang }: { lang: Lang }) {
  const cat = useRef<CatHandle>(null);
  useEffect(() => cat.current?.sleep(true, true), []);
  return (
    <section aria-labelledby="home-malti" className={`${s.band} ${plexSerifMedium.variable}`}>
      <div className={s.in}>
        <MaltiPanel lang={lang} cat={cat}>
          <Cat ref={cat} className={s.cat} />
        </MaltiPanel>
      </div>
    </section>
  );
}
