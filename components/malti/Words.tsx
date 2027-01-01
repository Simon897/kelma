"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { t, type Dict, type Lang } from "@/lib/i18n";
import { firstMeaning } from "@/lib/my-words";
import type { Entry, ReadWord } from "@/lib/read-words";
import type { Spelt } from "@/lib/reader-letters";
import { canSpeak, speak, stopSpeaking, type Speed, type Why } from "@/lib/speak";
import { canTranslate } from "@/lib/translate";
import { wordHref } from "@/lib/word-href";
import { Cat, type CatHandle } from "../cat/Cat";
import { SaveRibbon } from "../mywords/Ribbon";
import { SayButton } from "../SayButton";
import { NextIcon, PlayIcon, PrevIcon, StopIcon } from "./icons";
import { LeftToday } from "./LeftToday";
import { Switch } from "../Switch";
import { Whole } from "./Whole";
import s from "./malti.module.css";
import { plainMeaning } from "@/lib/plain-meaning";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const why = (d: Dict, w: Why) => ({ long: d.mlOffline, text: d.rdEmpty, busy: d.mlBusy, visitor: d.mlEnough, resting: d.mlResting, offline: d.mlOffline })[w];

/** The words of a text, each over its meaning. Listen lights them up as they are said, and a tapped word opens its card. */
export function Words({ text, lines, spelt, spell, listen, lang, onNew, onExample }: { text: string; lines: ReadWord[][]; spelt: Spelt[]; spell: (picked: Record<number, string>) => void; listen: boolean; lang: Lang; onNew: () => void; onExample: () => void }) {
  const d = t(lang);
  const words = lines.flat();
  const spellings = (w: ReadWord) => spelt.filter((x) => x.start >= w.start && x.start < w.end);
  const added = spelt.filter((x) => x.now !== x.typed);
  const respell = (picked: Record<number, string>) => {
    stopSpeaking();
    spell(picked);
  };
  const [chosen, setChosen] = useState(-1);
  const [heard, setHeard] = useState(-1);
  const [voice, setVoice] = useState<"idle" | "wait" | "on">("idle");
  const [speed, setSpeed] = useState<Speed>("normal");
  const [note, setNote] = useState("");
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const foot = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const cat = useRef<CatHandle>(null);
  const turn = useRef(0);
  const rest = useRef(-1);

  const play = useCallback(
    async (at: Speed, from = 0) => {
      const mine = ++turn.current;
      setNote("");
      setVoice("wait");
      const problem = await speak(
        text,
        lines.flat().map((w) => w.start),
        at,
        (i) => {
          if (mine !== turn.current) return;
          setHeard(i);
          const el = buttons.current[i];
          cat.current?.lookAt(el ?? buttons.current[rest.current]);
          if (!el) return cat.current?.content();
          // a long text follows the voice
          const r = el.getBoundingClientRect();
          if (r.top < 0 || r.bottom > foot.current!.getBoundingClientRect().top) el.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
        },
        () => mine === turn.current && setVoice("on"),
        from,
      );
      if (mine !== turn.current) return;
      setVoice("idle");
      if (problem) setNote(why(d, problem));
    },
    [text, lines, d],
  );
  useEffect(() => {
    list.current?.focus({ preventScroll: true });
    if (listen) play("normal");
    return stopSpeaking;
    // once, when the words appear
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (i: number) => {
    if (i < 0 || i >= words.length) return;
    rest.current = i;
    setChosen(i);
    if (voice === "idle") cat.current?.lookAt(buttons.current[i]);
  };
  // the card is brought into view, and never the word out of it
  useEffect(() => {
    if (chosen >= 0) card.current?.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
  }, [chosen]);
  const onKey = (e: KeyboardEvent) => {
    const to = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const from = buttons.current.indexOf(e.target as HTMLButtonElement);
    if (to && from >= 0) buttons.current[from + to]?.focus();
  };

  let n = 0;
  return (
    <>
      {added.length > 0 && (
        <p className={s.added}>
          {d.mlAdded(added.length)}{" "}
          <button type="button" onClick={() => respell(Object.fromEntries(added.map((x) => [x.key, x.typed])))}>
            {d.mlUndo}
          </button>
        </p>
      )}
      <div ref={list} tabIndex={-1} role="group" aria-label={d.rdYours} className={s.words} onKeyDown={onKey}>
        {lines.map((line, k) => (
          <ul key={k} className={s.line}>
            {line.map((word) => {
              const i = n++;
              const other = spellings(word)[0];
              return (
                <li key={i}>
                  <button
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    type="button"
                    aria-pressed={chosen === i}
                    data-on={heard === i || undefined}
                    onClick={() => pick(i)}
                  >
                    <b lang="mt">
                      {word.pre}
                      <span data-added={(other && other.now !== other.typed) || undefined}>{word.text}</span>
                      {word.post}
                    </b>
                    {word.phrase ? (
                      <span lang="en">{word.phrase}</span>
                    ) : word.entries.length ? (
                      <span lang="en">{word.entries[0].short + (word.kind === "guess" || (other && other.now === other.typed) ? " ?" : "")}</span>
                    ) : (
                      <span className={s.unknown}>{word.kind === "name" ? d.mlName : d.mlNone}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
      {canTranslate && <Whole text={text} lang={lang} />}
      <div ref={foot} className={s.foot}>
        <div className={s.controls}>
          {canSpeak(text, speed) && (
            <button type="button" className={`btn-block ${s.button}`} aria-busy={voice === "wait"} onClick={() => (voice === "idle" ? play(speed) : stopSpeaking())}>
              {voice === "idle" ? <PlayIcon /> : voice === "on" && <StopIcon />}
              {voice === "idle" ? d.mlListen : voice === "on" ? d.mlStop : d.mlWait}
            </button>
          )}
          {canSpeak(text, "slow") && (
            <Switch
              on={speed === "slow"}
              label={d.mlSlow}
              // it works at once: a text being read goes on at the new speed, from the sentence that was reached
              set={(slow) => {
                const at = slow ? "slow" : "normal";
                setSpeed(at);
                if (voice !== "idle") play(at, words[Math.max(0, heard)].start);
              }}
            />
          )}
        </div>
        <p role="alert" className={s.note}>
          {note}
        </p>
        <Cat ref={cat} className={s.catOnCard} />
      </div>
      <div ref={card} aria-live="polite" className={s.card}>
        {chosen < 0 ? <p className={s.hint}>{d.mlTap}</p> : <Card word={words[chosen]} spellings={spellings(words[chosen])} respell={respell} d={d} at={chosen} last={words.length - 1} pick={pick} />}
      </div>
      <p className={s.under}>
        <button type="button" onClick={onNew}>
          {d.mlNew}
        </button>
        <button type="button" onClick={onExample}>
          {d.mlAnother}
        </button>
      </p>
      <LeftToday lang={lang} />
    </>
  );
}

function Card({ word, spellings, respell, d, at, last, pick }: { word: ReadWord; spellings: Spelt[]; respell: (picked: Record<number, string>) => void; d: Dict; at: number; last: number; pick: (i: number) => void }) {
  const [first, ...others] = word.entries;
  /** several words that mean one thing together */
  const together = word.kind !== "english" && word.phrase && others.length > 0 && /\s/.test(word.text);
  return (
    <>
      <div className={s.top}>
        <h2 lang="mt">{word.text}</h2>
        {first && !together && word.kind !== "english" && (
          // a word being said ends the sentence
          <span className={s.listen} onClickCapture={stopSpeaking}>
            <SayButton w={first.w} d={d} look="plain" />
          </span>
        )}
        <span className={s.gap} />
        <button type="button" className={s.step} aria-label={d.rdPrev} aria-disabled={at === 0} onClick={() => pick(at - 1)}>
          <PrevIcon />
        </button>
        <button type="button" className={s.step} aria-label={d.rdNext} aria-disabled={at === last} onClick={() => pick(at + 1)}>
          <NextIcon />
        </button>
      </div>
      {spellings.map((spelling) => (
        <p key={spelling.key} className={s.spelling}>
          {spelling.now === spelling.typed ? d.mlMean : d.mlWrote(spelling.typed)}
          {(spelling.now === spelling.typed ? spelling.ways : [spelling.typed]).map((w) => (
            <button key={w} type="button" lang={spelling.now === spelling.typed ? "mt" : undefined} onClick={() => respell({ [spelling.key]: w })}>
              {spelling.now === spelling.typed ? w : d.mlKeep}
            </button>
          ))}
          {spelling.now === spelling.typed && <span className={s.ask}>?</span>}
        </p>
      ))}
      {together ? (
        <>
          <p lang="en" className={s.here}>
            {word.phrase}
          </p>
          {word.entries.map((e) => (
            <Meaning key={`${e.w} ${e.hn}`} entry={e} word={word} d={d} part />
          ))}
        </>
      ) : word.kind === "english" ? (
        <>
          <p className={s.how}>{d.mlEnglish}</p>
          {first && <Meaning entry={first} word={word} d={d} part from={d.mlInMaltese} />}
        </>
      ) : first ? (
        <>
          <Meaning entry={first} means={word.phrase} word={word} d={d} guess={word.kind === "guess"} />
          {others.length > 0 && (
            <details key={at}>
              <summary>{d.rdOthers(others.length)}</summary>
              {others.slice(0, 5).map((e) => (
                <Meaning key={`${e.w} ${e.hn}`} entry={e} word={word} d={d} />
              ))}
            </details>
          )}
        </>
      ) : (
        <p className={s.how}>{word.kind === "name" ? d.rdName : d.rdNone}</p>
      )}
    </>
  );
}

/** What the word means here, then the dictionary's own word and all it can mean. `part`: a word of a phrase, which only has the second. */
function Meaning({ entry, means, word, d, guess, part, from }: { entry: Entry; /** what the word means in its phrase */ means?: string; word: ReadWord; d: Dict; guess?: boolean; part?: boolean; /** what to say before the dictionary's word */ from?: string }) {
  const pos = d.dictLegend.find(([k]) => k === entry.pos)?.[1] ?? entry.pos;
  const own = word.text.replace(/[’‘]/g, "'").toLowerCase() === entry.w.toLowerCase();
  const here = means || entry.said.slice(0, 2).join(" / ") || entry.short;
  return (
    <div className={s.meaning}>
      {!part && (
        <div className={s.top}>
          <p lang="en" className={s.here}>
            {here}
          </p>
          <span className={s.gap} />
          <SaveRibbon w={entry.w} hn={entry.hn} pos={entry.pos} gloss={firstMeaning(entry.full)} d={d} />
        </div>
      )}
      {entry.written && <p className={s.how}>{d.rdWritten(entry.written)}.</p>}
      {guess && <p className={s.how}>{d.mlGuess}</p>}
      {own && here === plainMeaning(entry.full) ? (
        <p className={s.how}>
          <i>{pos}</i>
        </p>
      ) : (
        <p className={s.how}>
          {from ? `${from} ` : !own && !part && `${d.mlFrom} `}
          <b lang="mt">{entry.w}</b>
          {pos && (
            <>
              {" "}
              <i>{pos}</i>
            </>
          )}
          : <span lang="en">{plainMeaning(entry.full)}</span>
        </p>
      )}
      {/* a plain link: word pages are built without Next's navigation files (lib/word-href.ts) */}
      <a href={wordHref(entry.w, entry.hn)} aria-label={part ? `${d.mlPage}: ${entry.w}` : undefined}>{d.mlPage}</a>
    </div>
  );
}
