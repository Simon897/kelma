"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { plexSerif } from "@/lib/fonts-serif";
import { t, type Lang } from "@/lib/i18n";
import { loadReader } from "@/lib/reader-data";
import type { Reader } from "@/lib/reader";
import { href } from "@/lib/routes";
import { SITE_NAME } from "@/lib/site";
import { KEYS, readJSON } from "@/lib/storage";
import { cleanBook, commas } from "@/lib/word-test";
import { LangToggle } from "../LangToggle";
import { Logo } from "../Logo";
import { MyWordsMenu } from "../mywords/Ribbon";
import { useCounterBook } from "../wordtest/useCounterBook";
import { Reading } from "./Reading";
import s from "./malti.module.css";

/** Marks the reading in the address, so that Back returns to the box. */
const READING = "#aqra";

/**
 * "Your Maltese" (/malti, /en/maltese): the word test, and a box to paste a Maltese text into (the user, 2026-12-26: a page of its own
 * for both, reached by one line at the foot of the home page, and only pasted text in the reader for now). A pasted text opens in the
 * same page (Reading.tsx) and is never sent or saved.
 */
export function MaltiPage({ lang }: { lang: Lang }) {
  const d = t(lang);
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [reader, setReader] = useState<Reader | null>(null);
  const [reading, setReading] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const wasReading = useRef(false);

  const read = async (now: string) => {
    if (!now.trim()) {
      setNote(d.rdEmpty);
      return field.current?.focus();
    }
    setNote("");
    setBusy(true);
    try {
      setReader(await loadReader());
      setReading(true);
      window.history.pushState(null, "", READING);
      window.scrollTo(0, 0);
    } catch {
      setNote(d.wtFailed);
    }
    setBusy(false);
  };
  useEffect(() => {
    // an address copied while reading has no text with it
    if (window.location.hash === READING) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    const onBack = () => window.location.hash !== READING && setReading(false);
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);
  useEffect(() => {
    if (wasReading.current && !reading) field.current?.focus();
    wasReading.current = reading;
  }, [reading]);
  const back = useCallback((clear: boolean) => {
    if (clear) setText("");
    window.history.back();
  }, []);

  return (
    <div className={`${s.root} ${plexSerif.variable}`}>
      <header className={s.header}>
        <Link href={href("home", lang)} aria-label={d.homeAria} className="mr-auto inline-flex min-h-11 items-center gap-2">
          <Logo className="size-9" />
          <span className="display-caps logo-caps text-xl max-[359px]:sr-only">{SITE_NAME}</span>
        </Link>
        <MyWordsMenu lang={lang} />
        <LangToggle lang={lang} page="malti" />
      </header>
      {reading && reader ? (
        <Reading text={text} reader={reader} lang={lang} onBack={back} />
      ) : (
        <>
          <h1 className={s.title}>{d.mlTitle}</h1>
          <main className={s.halves}>
            <TestHalf lang={lang} />
            <section className={s.read} aria-labelledby="aqra">
              <Sample />
              <form
                className={s.words}
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  read(text);
                }}
              >
                <h2 id="aqra">{d.rdTitle}</h2>
                <p id="aqra-info">{d.rdInfo}</p>
                <textarea
                  ref={field}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onFocus={() => void loadReader().catch(() => {})}
                  aria-label={d.rdField}
                  aria-describedby="aqra-info aqra-private"
                  placeholder={d.rdField}
                  rows={4}
                  maxLength={20000}
                  lang="mt"
                  spellCheck={false}
                  autoCapitalize="off"
                  className={s.field}
                />
                <button type="submit" className={`btn-block ${s.button}`} aria-busy={busy}>
                  {busy ? d.dictLoading : d.rdGo}
                </button>
                <p role="alert" className={s.note}>
                  {note}
                </p>
                <p id="aqra-private" className={s.small}>
                  {d.rdPrivate}
                </p>
              </form>
            </section>
          </main>
        </>
      )}
    </div>
  );
}

/** The word test's half: its notepad, standing on the question or on the reader's own number. */
function TestHalf({ lang }: { lang: Lang }) {
  const d = t(lang);
  const { canvas, page, flat, stand, fill } = useCounterBook();
  const [n, setN] = useState<number>();
  useEffect(() => {
    const read = () => setN(cleanBook(readJSON(KEYS.wordTest)).rounds.at(-1)?.n);
    read();
    window.addEventListener("pageshow", read);
    return () => window.removeEventListener("pageshow", read);
  }, []);
  const word = n === undefined ? "Kemm?" : commas(n);
  useEffect(() => {
    fill(0.3);
    stand(word, true);
  }, [word, fill, stand]);
  return (
    <section className={s.test} aria-labelledby="kemm">
      <div className={s.stage} data-flat={flat || undefined} aria-hidden>
        {!flat && <canvas ref={canvas} className={s.canvas} />}
        <div ref={page} className={s.page}>
          {flat && word}
        </div>
      </div>
      <div className={s.words}>
        <h2 id="kemm">{n === undefined ? d.wtTitle : d.wtKnown(commas(n))}</h2>
        <p>{n === undefined ? d.wtIntro : d.wtRoundInfo}</p>
        <Link href={`${href("wordTest", lang)}?ibda`} className={`btn-block ${s.button} ${s.green}`}>
          {n === undefined ? d.wtStart : d.wtRound}
        </Link>
      </div>
    </section>
  );
}

/** What the reader does, shown: a line of Maltese with one word pressed. REVIEW: the sentence is Claude's. */
const Sample = () => (
  <div className={s.sheet} aria-hidden>
    <p lang="mt">
      Id-dar tan-nanna hija ħdejn il-<mark>baħar</mark>.
    </p>
    <span className={s.slip}>
      <b>baħar</b> <i>n.m.</i>
      <br />
      sea
    </span>
  </div>
);
