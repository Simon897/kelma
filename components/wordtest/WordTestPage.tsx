"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import invented from "@/data/source/word-test-invented.json";
import sensitiveWords from "@/data/source/sensitive-words.json";
import { loadEntries, type Entry } from "@/lib/dizzjunarju-book";
import { plexSerif } from "@/lib/fonts-serif";
import { t, type Lang } from "@/lib/i18n";
import { firstMeaning } from "@/lib/my-words";
import { href } from "@/lib/routes";
import { sensitive } from "@/lib/sensitive-words";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { KEYS, readJSON, writeJSON } from "@/lib/storage";
import { wordHref } from "@/lib/word-href";
import { EMPTY, cleanBook, commas, deal, finish, makePool, type Card, type Pool, type Result, type WordBook } from "@/lib/word-test";
import { LangToggle } from "../LangToggle";
import { Logo } from "../Logo";
import { SaveRibbon } from "../mywords/Ribbon";
import { SayButton } from "../SayButton";
import { useCounterBook } from "./useCounterBook";
import s from "./word-test.module.css";

const rule = sensitive(sensitiveWords);
/** Copies text, also where the browser has no clipboard of its own. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const was = document.activeElement as HTMLElement | null;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    was?.focus({ preventScroll: true });
    return ok;
  }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** How many missed words show before "+ n". */
const SHOWN = 8;

/**
 * "How many Maltese words do you know?" (/kemm-taf, /en/how-many-words). The home page's paper book stands up one word at a time, and
 * the reader says whether they know it. At the end the book fills with pages while the number grows. The invented words that fooled the
 * reader come straight after the number, and sharing is one small button at the end (the user, 2026-12-26). The rules are in lib/word-test.ts.
 */
export function WordTestPage({ lang }: { lang: Lang }) {
  const d = t(lang);
  const { canvas, page, flat, waiting, stand, fill, flip, moves } = useCounterBook();
  const [view, setView] = useState<"start" | "ask" | "done">("start");
  const [book, setBook] = useState<WordBook>(EMPTY);
  const [pool, setPool] = useState<Pool | null>(null);
  const [failed, setFailed] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [counting, setCounting] = useState(false);
  const [all, setAll] = useState(false);
  const [copied, setCopied] = useState<boolean>();
  const title = useRef<HTMLHeadingElement>(null);
  /** counts what the reader starts, so that a number still growing stops when they move on */
  const turn = useRef(0);
  const last = book.rounds.at(-1);
  const at = answers.length;

  const load = useCallback(() => {
    setFailed(false);
    loadEntries().then(
      (entries) => setPool(makePool(entries, rule.never, invented.words)),
      () => setFailed(true),
    );
  }, []);
  useEffect(() => {
    setBook(cleanBook(readJSON(KEYS.wordTest)));
    load();
  }, [load]);

  /* what stands on the book at the start: the question, or the reader's number */
  useEffect(() => {
    if (view !== "start") return;
    const total = pool?.sizes.reduce((a, b) => a + b, 0);
    fill(last && total ? last.n / total : 0.3);
    stand(last ? commas(last.n) : "Kemm?", true);
  }, [view, last, pool, fill, stand]);

  const go = (to: typeof view) => {
    turn.current++;
    setView(to);
    window.scrollTo(0, 0);
    // the button that was pressed goes away, so the keyboard and screen readers carry on from the heading
    title.current?.focus({ preventScroll: true });
  };
  const start = () => {
    if (!pool) return load();
    const next = deal(pool, book);
    setCards(next);
    setAnswers([]);
    stand(next[0].w);
    go("ask");
  };

  // the button on the "Your Maltese" page has said what the test is, so the first word comes at once
  const straight = useRef(false);
  useEffect(() => {
    if (!pool || straight.current) return;
    straight.current = true;
    if (!new URLSearchParams(window.location.search).has("ibda")) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    start();
  });

  const end = async (given: boolean[]) => {
    // read again: another tab may have finished a round. Where nothing can be saved, this page's own book goes on.
    const saved = cleanBook(readJSON(KEYS.wordTest));
    const r = finish(cards, given, saved.rounds.length < book.rounds.length ? book : saved, pool!.sizes);
    setResult(r);
    setAll(false);
    setCopied(undefined);
    go("done");
    if (!r.number) return stand("?", true);
    setBook(r.book);
    writeJSON(KEYS.wordTest, r.book);
    const { n, total, before = 0 } = r.number;
    const mine = turn.current;
    if (moves()) {
      setCounting(true);
      fill(before / total);
      stand(commas(before), true);
      await wait(450);
      const steps = 9;
      for (let i = 1; i < steps; i++) {
        if (mine !== turn.current) return setCounting(false);
        const shown = before + (n - before) * (1 - (1 - i / steps) ** 1.7);
        fill(shown / total);
        flip(0.3);
        stand(commas(Math.round(shown / 100) * 100), true);
        await wait(230 + (90 * i) / steps);
      }
      setCounting(false);
      if (mine !== turn.current) return;
    }
    fill(n / total);
    stand(commas(n), true);
  };

  const pressed = useRef(0);
  const answer = (yes: boolean) => {
    // a double tap is one answer
    const now = performance.now();
    if (view !== "ask" || now - pressed.current < 160) return;
    pressed.current = now;
    const given = [...answers, yes];
    if (given.length === cards.length) return void end(given);
    setAnswers(given);
    stand(cards[given.length].w);
  };
  const undo = () => {
    if (!at) return;
    setAnswers(answers.slice(0, -1));
    stand(cards[at - 1].w);
  };
  const keys = useRef(answer);
  useEffect(() => {
    keys.current = answer;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") keys.current(true);
      if (e.key === "ArrowLeft") keys.current(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const share = async () => {
    setCopied(await copyText(`${d.wtMessage(commas(result!.number!.n), result!.fooled.length)}\n${SITE_URL}${href("wordTest", lang)}`));
  };

  const number = view === "done" ? result?.number : null;
  const lost = view === "done" && !result?.number;
  let onPage: ReactNode = null;
  if (view === "ask")
    onPage = (
      <p lang="mt" className={s.word}>
        {cards[at]?.w}
      </p>
    );
  else if (view === "start" && last)
    onPage = (
      <p className={s.lead}>
        {flat && <b className={s.figure}>{commas(last.n)}</b>} {d.wtWords}
      </p>
    );
  else if (view === "start" && flat)
    onPage = (
      <p lang="mt" className={s.figure}>
        Kemm?
      </p>
    );
  else if (number && !counting)
    onPage = (
      <>
        <p className={s.lead}>
          <span className={flat ? s.figure : "sr-only"}>{commas(number.n)}</span> {d.wtWords}
        </p>
        <p className={s.small}>{d.wtRange(commas(number.low), commas(number.high))}</p>
        {number.before !== undefined && <p className={s.small}>{d.wtLast(commas(number.before))}</p>}
      </>
    );
  else if (lost) onPage = <p className={s.small}>{d.wtLost}</p>;

  const missed = result?.missed ?? [];
  const more = (
    <Link href={href("malti", lang)} className={`${s.link} inline-flex items-center`}>
      {d.mlTitle}
    </Link>
  );
  const fooledLine = d.wtFooled(result?.fooled.length ?? 0);
  return (
    <div className={`${s.root} ${plexSerif.variable}`} data-view={view} data-flat={flat || undefined} data-waiting={waiting || undefined}>
      <header className={s.header}>
        <Link href={href("home", lang)} aria-label={d.homeAria} className="mr-auto inline-flex min-h-11 items-center gap-2">
          <Logo className="size-9" />
          <span className="display-caps logo-caps text-xl max-[359px]:sr-only">{SITE_NAME}</span>
        </Link>
        {view === "ask" ? (
          <>
            <span className={s.count}>{d.wtOf(at + 1, cards.length)}</span>
            <button type="button" className={s.link} onClick={() => go("start")}>
              {d.wtStop}
            </button>
          </>
        ) : (
          <LangToggle lang={lang} page="wordTest" />
        )}
      </header>
      {view === "ask" && (
        <div className={s.track} aria-hidden>
          <i style={{ width: `${(at / cards.length) * 100}%` }} />
        </div>
      )}

      <main className={s.main}>
        <h1 ref={title} tabIndex={-1} className={view === "ask" ? "sr-only" : s.title}>
          {number ? d.wtAbout : view === "start" && last ? d.wtBook : d.wtTitle}
        </h1>
        <div className={s.stage}>
          {!flat && <canvas ref={canvas} aria-hidden className={s.canvas} />}
          <div ref={page} aria-live="polite" className={s.page}>
            {onPage}
          </div>
        </div>

        {view === "start" && (
          <section className={s.dock}>
            <p>{failed ? d.wtFailed : last ? d.wtRoundInfo : d.wtIntro}</p>
            <button type="button" className={`btn-block ${s.big} ${s.yes}`} onClick={start} disabled={!pool && !failed}>
              {failed ? d.wtAgain : last ? d.wtRound : d.wtStart}
            </button>
            {more}
          </section>
        )}
        {view === "ask" && (
          <section className={s.dock}>
            <div className={s.pair}>
              <button type="button" className={`btn-block ${s.big}`} onClick={() => answer(false)}>
                {d.wtNo}
              </button>
              <button type="button" className={`btn-block ${s.big} ${s.yes}`} onClick={() => answer(true)}>
                {d.wtYes}
              </button>
            </div>
            <button type="button" className={s.link} onClick={undo} disabled={!at}>
              {d.wtUndo}
            </button>
          </section>
        )}
        {view === "done" && result && (
          <div className={s.done}>
            <section className={s.fooled} data-none={!result.fooled.length || undefined}>
              <h2>
                <b>
                  {result.fooled.length}
                  {/* Maltese numbers over 10 end in -il, which stays with the figure */}
                  {fooledLine.startsWith("-il ") && <em>-il</em>}
                </b>
                <span>
                  {result.fooled.length ? fooledLine.replace(/^-il /, "") : d.wtClean}
                  <small>
                    {d.wtOutOf(result.invented)} {number && result.fooled.length > 0 && d.wtLowered}
                  </small>
                </span>
              </h2>
              {result.fooled.length > 0 && (
                <ul lang="mt">
                  {result.fooled.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </section>

            {result.met.length > 0 && (
              <section>
                <h2>{d.wtMetTitle}</h2>
                <p>{d.wtMet}</p>
                <p lang="mt" className={s.met}>
                  {result.met.join(", ")}
                </p>
              </section>
            )}

            {number && missed.length > 0 && (
              <section>
                <h2>{d.wtMissedTitle}</h2>
                <p>{d.wtMissed}</p>
                <ul className={s.words}>
                  {(all ? missed : missed.slice(0, SHOWN)).map((e) => (
                    <Missed key={e.w} e={e} lang={lang} />
                  ))}
                </ul>
                {!all && missed.length > SHOWN && (
                  <button type="button" className={s.link} aria-label={`${d.wtMissedTitle}: + ${missed.length - SHOWN}`} onClick={() => setAll(true)}>
                    + {missed.length - SHOWN}
                  </button>
                )}
              </section>
            )}

            <section className={s.next}>
              {number && <p>{d.wtRoundInfo}</p>}
              <button type="button" className={`btn-block ${s.big} ${s.yes}`} onClick={start}>
                {number ? d.wtRound : d.wtAgain}
              </button>
              {number && (
                <button type="button" className={s.share} onClick={share}>
                  {d.wtShare}
                </button>
              )}
              <p role="status" className={s.said}>
                {copied === undefined ? "" : copied ? d.copied : d.copyFailed}
              </p>
              {more}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function Missed({ e, lang }: { e: Entry; lang: Lang }) {
  const d = t(lang);
  return (
    <li>
      <SayButton w={e.w} d={d} look="plain" />
      <div>
        <a href={wordHref(e.w, e.hn)} lang="mt">
          {e.w}
        </a>{" "}
        <i lang="mt">{e.pos}</i>
        <p lang="en">{rule.clean(e.w, e.gloss)}</p>
      </div>
      <SaveRibbon w={e.w} hn={e.hn} pos={e.pos} gloss={firstMeaning(e.gloss)} d={d} />
    </li>
  );
}
