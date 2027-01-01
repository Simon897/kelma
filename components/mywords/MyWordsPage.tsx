"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { FORM_LABEL, loadEntries, type Entry } from "@/lib/dizzjunarju-book";
import { plexSerif } from "@/lib/fonts-serif";
import { t, type Dict, type Lang } from "@/lib/i18n";
import { asSaved, dropWords, findWords, keepWords, myWords, noWords, type MyWord } from "@/lib/my-words";
import { href } from "@/lib/routes";
import { SITE_NAME } from "@/lib/site";
import { wordHref } from "@/lib/word-href";
import { SiteFooter } from "../SiteFooter";
import { CloseIcon } from "../Icons";
import { IosTip } from "../IosTip";
import { LangToggle } from "../LangToggle";
import { Logo } from "../Logo";
import { SayButton } from "../SayButton";
import s from "./my-words.module.css";
import { Ribbon, useMyWords } from "./Ribbon";
import { plainMeaning } from "@/lib/plain-meaning";

/**
 * "My words" (/kliemi, /en/my-words): the words the reader has saved, as thick paper cards to turn over and leaf
 * through, and as a list. A personal word box, not a lesson (the user, 2026-12-24): no scores, no count of what is
 * left, only a × to remove a word, which can be undone. Saved with the ribbon (Ribbon.tsx), kept by lib/my-words.ts.
 */

/** As many of a word's meanings as fit on a card, the first ones: its own page has them all. */
function onCard(gloss: string): string[] {
  // not at a semicolon inside brackets: "composition (make-up of sth.; a piece of music)"
  const all = gloss.split(/;(?![^(]*\))/).map((m) => m.trim()).filter(Boolean);
  let room = 130;
  const some = all.filter((m, i) => (room -= m.length + 8) > 0 || i === 0).slice(0, 5);
  return some.length < all.length ? [...some, "…"] : some;
}
const id = (e: MyWord) => `${e.w}|${e.hn}`;
const same = (a: MyWord, b: MyWord) => id(a) === id(b);
const Num = ({ hn }: { hn: number }) => (hn > 0 ? <sup className={s.num}>{hn}</sup> : null);

/** One flashcard: two printed sides and a cut edge, so it has a thickness while it turns. */
function Flashcard({ e, back, english, d }: { e: MyWord; back: boolean; english: boolean; d: Dict }) {
  const size = Math.min(4, 17 / (e.w.length * 0.62));
  const senses = onCard(plainMeaning(e.gloss));
  const forms = e.forms.find((f) => f[0] === "pl") ?? e.forms[0];
  const maltese = (
    <>
      <span lang="mt" className={s.word} style={{ fontSize: `${size}rem` }}>
        {e.w}
        <Num hn={e.hn} />
      </span>
      <span lang="mt" className={s.pos}>
        {e.pos}
        {forms && ` · ${FORM_LABEL[forms[0]] ?? forms[0]} `}
        {forms && <b>{forms[1]}</b>}
      </span>
    </>
  );
  const meaning = e.gone ? (
    <span className={s.pos}>{d.myGone}</span>
  ) : (
    <span lang="en" className={senses.length > 3 || senses.join().length > 90 ? `${s.meanings} ${s.many}` : s.meanings}>
      {senses.map((m, i) => (
        <span key={i}>{m}</span>
      ))}
    </span>
  );
  const root = e.root && (
    <span className={s.root}>
      {d.rootLabel}
      <span lang="mt">
        {e.root.split("-").map((r, i) => (
          <i key={i}>{r}</i>
        ))}
      </span>
    </span>
  );
  return (
    <span className={s.card} data-back={back || undefined}>
      <span className={`${s.face} ${s.front}`} aria-hidden={back}>
        {english ? meaning : maltese}
      </span>
      <span className={`${s.face} ${s.rear}`} aria-hidden={!back}>
        {english ? maltese : meaning}
        {root}
      </span>
      <span aria-hidden className={`${s.edge} ${s.edgeL}`} />
      <span aria-hidden className={`${s.edge} ${s.edgeR}`} />
    </span>
  );
}

/** A card on its way: tucked under the stack ("next"), waiting while another comes over it ("stay"), or thrown away. */
type Moving = { e: MyWord; back: boolean; kind: "next" | "stay" | "away"; from: number; key: number };
/** The word just removed: its place among the words shown, and in the saved list. */
type Gone = { e: MyWord; at: number; index: number; from: "card" | "list" };

function Cards({ list, d, lang }: { list: MyWord[]; d: Dict; lang: Lang }) {
  const [at, setAt] = useState(0);
  const [back, setBack] = useState(false);
  const [english, setEnglish] = useState(false);
  const [turned, setTurned] = useState(false);
  const [moving, setMoving] = useState<Moving[]>([]);
  const [enter, setEnter] = useState(false);
  const [move, setMove] = useState(0);
  const [gone, setGone] = useState<Gone | null>(null);
  const [drag, setDrag] = useState(0);
  const start = useRef<{ x: number; id: number } | null>(null);
  const moved = useRef(false);
  const top = useRef<HTMLButtonElement>(null);
  const none = useRef<HTMLHeadingElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const rows = useRef<HTMLUListElement>(null);
  const count = useRef(0);
  const here = Math.min(at, list.length - 1);
  const now: MyWord | undefined = list[here];

  // where the keyboard goes when what it was on has left the page: each card is a new button, and so is each row
  const goal = useRef<"card" | "undo" | number | null>(null);
  useEffect(() => {
    const to = goal.current;
    goal.current = null;
    if (to === "card") (top.current ?? none.current)?.focus({ preventScroll: true });
    else if (to === "undo") undoButton.current?.focus();
    else if (to !== null) rows.current?.children[to]?.querySelector("button")?.focus();
  }, [move, gone]);

  const show = (to: number, how: "next" | "prev" | "away" | "none") => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (now && !still && how !== "none") setMoving((m) => [...m, { e: now, back, kind: how === "prev" ? "stay" : how, from: drag, key: ++count.current }]);
    if (document.activeElement?.closest(`.${s.holder}`)) goal.current = "card";
    setEnter(how === "prev" && !still);
    setAt(to);
    setMove(move + 1);
    setBack(false);
    setDrag(0);
  };
  const step = (by: 1 | -1) => {
    if (list.length < 2) return setDrag(0);
    setGone(null);
    show((here + by + list.length) % list.length, by > 0 ? "next" : "prev");
  };
  const remove = (e: MyWord, from: Gone["from"]) => {
    const i = list.findIndex((o) => same(o, e));
    if (i < 0) return;
    const index = myWords().indexOf(e.from[0]);
    dropWords(e.from);
    if (myWords().includes(e.from[0])) return; // the browser can't save just now
    setGone({ e, at: i, index: Math.max(index, 0), from });
    if (from === "card") show(i === list.length - 1 ? 0 : i, "away");
    else if (i <= here) show(i === here ? (i === list.length - 1 ? 0 : i) : here - 1, "none");
    if (from === "list") goal.current = "undo";
  };
  const undo = () => {
    if (!gone) return;
    keepWords(gone.e.from, gone.index);
    show(gone.at, "none");
    goal.current = gone.from === "list" ? gone.at : "card";
    setGone(null);
  };

  const down = (e: PointerEvent) => {
    start.current = { x: e.clientX, id: e.pointerId };
    moved.current = false;
  };
  const slide = (e: PointerEvent) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    if (!moved.current && Math.abs(dx) > 8) {
      moved.current = true;
      top.current!.setPointerCapture(start.current.id);
    }
    if (moved.current) setDrag(dx);
  };
  const up = () => {
    if (start.current && moved.current) {
      if (Math.abs(drag) > 60) step(drag < 0 ? 1 : -1);
      else setDrag(0);
    }
    start.current = null;
  };

  const undoLine = gone && (
    <>
      <span>
        {d.myRemoved} <b lang="mt">{gone.e.w}</b>
      </span>
      <button ref={undoButton} type="button" onClick={undo}>
        {d.myUndo}
      </button>
    </>
  );
  const toDictionary = (
    <Link href={href("dizzjunarju", lang)} className={s.more}>
      <span>{d.homeDictOpen}</span> <span aria-hidden>→</span>
    </Link>
  );
  // always on the page, so a screen reader hears what is written into it
  const said = (
    <span role="status" className="sr-only">
      {gone && `${d.myRemoved} ${gone.e.w}`}
      {back && now && <span lang={english ? "mt" : "en"}>{english ? now.w : plainMeaning(now.gloss) || d.myGone}</span>}
    </span>
  );
  const empty = !now && (
    <div className={s.empty}>
      <Ribbon on={false} large />
      <h2 ref={none} tabIndex={-1}>
        {d.myEmpty}
      </h2>
      <p>{d.myEmptyBody}</p>
      {toDictionary}
      <div className={s.note}>{undoLine}</div>
    </div>
  );
  return (
    <>
      {said}
      {empty}
      {now && (
        <>
          <section
            aria-label={d.myTitle}
            className={s.cards}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              step(e.key === "ArrowRight" ? 1 : -1);
            }}
          >
            <div className={s.bar}>
              <button type="button" onClick={() => (setEnglish(!english), setBack(false))} className={s.dir}>
                <svg aria-hidden viewBox="0 0 24 24">
                  <path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />
                </svg>
                {d.myFirst[Number(english)]}
              </button>
              {list.length > 1 && (
                <span>
                  <button type="button" aria-label={d.myPrev} onClick={() => step(-1)}>
                    <svg aria-hidden viewBox="0 0 24 24">
                      <path d="M19 12H6M11 6l-6 6 6 6" />
                    </svg>
                  </button>
                  <button type="button" aria-label={d.myNext} onClick={() => step(1)}>
                    <svg aria-hidden viewBox="0 0 24 24">
                      <path d="M5 12h13M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </span>
              )}
            </div>

            <div className={s.deck}>
              {/* the other cards, under this one */}
              {Array.from({ length: Math.min(list.length - 1, 4) }, (_, i) => (
                <span key={i} aria-hidden className={s.under} style={{ transform: `translate(${(i % 2 ? -1 : 1) * (i + 1)}px, ${(i + 1) * 4}px) rotate(${(i % 2 ? 0.5 : -0.4) * (i + 1)}deg)`, zIndex: -i - 1 }} />
              ))}
              <div key={move} className={enter ? `${s.holder} ${s.enter}` : s.holder} style={{ transform: `translateX(${drag}px) rotate(${drag / 22}deg)`, transition: drag ? "none" : undefined }}>
                <button
                  ref={top}
                  type="button"
                  className={s.turn}
                  onPointerDown={down}
                  onPointerMove={slide}
                  onPointerUp={up}
                  onPointerCancel={() => ((start.current = null), setDrag(0))}
                  onClick={() => (moved.current ? (moved.current = false) : (setBack(!back), setTurned(true)))}
                >
                  <Flashcard e={now} back={back} english={english} d={d} />
                  <span className="sr-only">{d.myTurn}</span>
                </button>
                {/* a new × for each side, so it waits until the card has turned */}
                <button key={String(back)} type="button" aria-label={d.myDrop(now.w)} onClick={() => remove(now, "card")} className={turned ? `${s.cross} ${s.late}` : s.cross}>
                  <CloseIcon />
                </button>
                {/* on the side with the Maltese word, so it doesn't give the answer away */}
                {back === english && <SayButton key={`say${back}`} w={now.w} d={d} look="plain" className={turned ? `${s.listen} ${s.late}` : s.listen} />}
              </div>
              {moving.map((m) => (
                <span key={m.key} aria-hidden className={`${s.moving} ${s[m.kind]}`} style={{ "--from": `${m.from}px` } as CSSProperties} onAnimationEnd={(e) => e.target === e.currentTarget && setMoving((all) => all.filter((o) => o.key !== m.key))}>
                  <Flashcard e={m.e} back={m.back} english={english} d={d} />
                </span>
              ))}
            </div>

            <div className={s.note}>{gone?.from === "card" ? undoLine : !turned && <span>{d.myTurn}</span>}</div>
          </section>

          <section className={s.list}>
            <h2>{d.myList}</h2>
            <ul ref={rows}>
              {Array.from({ length: list.length + 1 }, (_, i) => [
                gone?.from === "list" && gone.at === i && (
                  <li key="gone" className={`${s.row} ${s.gone}`}>
                    {undoLine}
                  </li>
                ),
                list[i] && (
                  <li key={id(list[i])} className={s.row}>
                    <Word e={list[i]} d={d} />
                    <button type="button" aria-label={d.myDrop(list[i].w)} onClick={() => remove(list[i], "list")} className={s.rowCross}>
                      <CloseIcon />
                    </button>
                  </li>
                ),
              ])}
            </ul>
            <p>{d.myDevice}</p>
            {toDictionary}
            <IosTip text={d.myIosTip} />
          </section>
        </>
      )}
    </>
  );
}

/** A word in the list: a link to its page, while it has one. */
function Word({ e, d }: { e: MyWord; d: Dict }) {
  const text = (
    <>
      <span>
        <strong lang="mt">
          {e.w}
          <Num hn={e.hn} />
        </strong>{" "}
        <small lang="mt">{e.pos}</small>
      </span>
      {e.gone ? <span>{d.myGone}</span> : <span lang="en">{plainMeaning(e.gloss)}</span>}
    </>
  );
  return e.gone ? <div>{text}</div> : <a href={wordHref(e.w, e.hn)}>{text}</a>;
}

export function MyWordsPage({ lang }: { lang: Lang }) {
  const d = t(lang);
  const saved = useMyWords();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadEntries().then(setEntries, () => setFailed(true));
  }, []);
  // the built page has no words, and mustn't say so; then they show as they were saved, until the dictionary is in
  const list = useMemo(() => (saved === noWords() ? null : entries ? findWords(saved, entries) : saved.map(asSaved)), [saved, entries]);

  return (
    <div className={`${plexSerif.variable} ${s.site}`} lang={lang}>
      <header className="mx-auto flex min-h-[64px] w-full max-w-[1080px] items-center justify-between px-4">
        <Link href={href("home", lang)} aria-label={d.homeAria} className="inline-flex min-h-11 items-center gap-2">
          <Logo className="size-[36px]" />
          <span className="display-caps logo-caps text-[min(1.25rem,5.6vw)]">{SITE_NAME}</span>
        </Link>
        <LangToggle lang={lang} page="myWords" />
      </header>
      <main className={s.words}>
        <h1 className="display-caps page-title">{d.myTitle}</h1>
        {failed && <p className={s.failed}>{d.homeFailed}</p>}
        {list && <Cards list={list} d={d} lang={lang} />}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
