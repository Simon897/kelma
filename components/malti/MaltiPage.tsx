"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { plexSerifBold, plexSerifMedium } from "@/lib/fonts-serif-word";
import { t, type Lang } from "@/lib/i18n";
import { loadReader } from "@/lib/reader-data";
import { readLines, tidyText, type ReadWord } from "@/lib/read-words";
import { letters, spelt, type Letters, type Spelt } from "@/lib/reader-letters";
import { href } from "@/lib/routes";
import { SITE_NAME } from "@/lib/site";
import { SiteFooter } from "../SiteFooter";
import { canListen } from "@/lib/listen";
import { EXAMPLES, canSpeak, stopSpeaking } from "@/lib/speak";
import { Cat, type CatHandle } from "../cat/Cat";
import { LangToggle } from "../LangToggle";
import { Logo } from "../Logo";
import { MyWordsMenu } from "../mywords/Ribbon";
import { LeftToday } from "./LeftToday";
import { PlayIcon, WordsIcon } from "./icons";
import { Words } from "./Words";
import s from "./malti.module.css";

/** Marks the words in the address, so that Back returns to the box. */
const READING = "#aqra";

/** What is being read: the text as typed, the letters it lacks, the spellings picked, and what came of them. */
interface Read {
  typed: string;
  found: Letters[];
  chosen: Record<number, string>;
  text: string;
  words: Spelt[];
  lines: ReadWord[][];
  listen: boolean;
  n: number;
}

/**
 * "Read and hear Maltese" (/malti, /en/maltese), "Word by word" in the dictionary's green (chosen by the user from three, 2026-12-31): a box to
 * paste a sentence into, which turns into its words, each standing over its meaning (Words.tsx). The words are looked up on the reader's
 * device; the text leaves it only for the voice, when Listen is pressed.
 */
export function MaltiPage({ lang }: { lang: Lang }) {
  const d = t(lang);
  const field = useRef<HTMLTextAreaElement>(null);
  const cat = useRef<CatHandle>(null);
  const [text, setText] = useState("");
  const [read, setRead] = useState<Read | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"listen" | "words" | "example" | null>(null);
  const example = useRef(0);
  const wasReading = useRef(false);
  const reading = !!read;

  const open = async (raw: string, how: "listen" | "words" | "example") => {
    const now = tidyText(raw);
    if (!/[\p{L}]/u.test(now)) {
      setNote(d.rdEmpty);
      return field.current?.focus();
    }
    setNote("");
    // a quick answer shouldn't flash another label
    const slow = setTimeout(() => setBusy(how), 250);
    try {
      const reader = await loadReader();
      const found = letters(reader, now);
      const spelling = spelt(now, found);
      const lines = readLines(reader, spelling.text);
      setText(raw);
      setRead((r) => ({ typed: now, found, chosen: {}, ...spelling, lines, listen: how === "listen", n: (r?.n ?? 0) + 1 }));
      if (window.location.hash !== READING) window.history.pushState(null, "", READING);
      window.scrollTo(0, 0);
    } catch {
      setNote(d.rdFailed);
    }
    clearTimeout(slow);
    setBusy(null);
  };
  /** Another spelling for some of the words, by their keys. */
  const spell = async (picked: Record<number, string>) => {
    const reader = await loadReader();
    setRead((r) => {
      if (!r) return r;
      const chosen = { ...r.chosen, ...picked };
      const spelling = spelt(r.typed, r.found, chosen);
      return { ...r, chosen, ...spelling, lines: readLines(reader, spelling.text) };
    });
  };
  const nextExample = () => open(EXAMPLES[example.current++ % EXAMPLES.length].text, "example");

  useEffect(() => {
    // an address copied while reading has no text with it
    if (window.location.hash === READING) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    const onMove = () => {
      stopSpeaking();
      if (window.location.hash !== READING) setRead(null);
    };
    window.addEventListener("popstate", onMove);
    return () => {
      window.removeEventListener("popstate", onMove);
      stopSpeaking();
    };
  }, []);
  useEffect(() => {
    // back from the words, the text is selected: typing or pasting replaces it, a tap puts the cursor in it
    if (wasReading.current && !reading) field.current?.select();
    wasReading.current = reading;
  }, [reading]);
  const back = useCallback(() => window.history.back(), []);

  /** She watches the writing: roughly where the line has got to. */
  const watch = () => {
    const el = field.current!;
    const r = el.getBoundingClientRect();
    const letter = parseFloat(getComputedStyle(el).fontSize) * 0.54;
    const across = Math.max(8, Math.floor((r.width - 40) / letter));
    cat.current?.look(r.left + 20 + (el.selectionEnd % across) * letter, r.top + 30);
  };

  return (
    <div className={`${s.root} ${plexSerifBold.variable} ${plexSerifMedium.variable}`}>
      <header className={s.header}>
        <Link href={href("home", lang)} aria-label={d.homeAria} className="mr-auto inline-flex min-h-11 items-center gap-2">
          <Logo className="size-[36px]" />
          <span className="display-caps logo-caps text-[min(1.25rem,5.6vw)] max-[359px]:sr-only">{SITE_NAME}</span>
        </Link>
        <MyWordsMenu lang={lang} />
        <LangToggle lang={lang} page="malti" className="bg-limestone-50" />
      </header>
      <main className={s.page}>
        <h1 className={`display-caps logo-caps page-title ${s.title}`}>{d.mlTitle}</h1>
        <p className={s.sub}>{d.mlSub}</p>
        {read ? (
          <Words key={read.n} text={read.text} lines={read.lines} spelt={read.words} spell={spell} listen={read.listen} lang={lang} onNew={back} onExample={nextExample} />
        ) : (
          <>
            <form
              className={s.sheet}
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                const how = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
                open(text, how === "listen" ? "listen" : "words");
              }}
            >
              <Cat ref={cat} className={s.catOnBox} />
              <textarea
                ref={field}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setNote("");
                  watch();
                }}
                onFocus={() => void loadReader().catch(() => {})}
                onBlur={() => cat.current?.look()}
                aria-label={d.mlField}
                aria-describedby={canListen ? "malti-voice" : undefined}
                placeholder={d.mlField}
                rows={3}
                maxLength={5000}
                lang="mt"
                spellCheck={false}
                autoCapitalize="off"
                className={s.field}
              />
              <div className={s.buttons}>
                {canSpeak(text) && (
                  <button name="do" value="listen" className={`btn-block ${s.button} ${s.main}`} aria-busy={busy === "listen"}>
                    <PlayIcon />
                    {busy === "listen" ? d.mlWait : d.mlListen}
                  </button>
                )}
                <button name="do" value="words" className={s.button} aria-busy={busy === "words"}>
                  <WordsIcon />
                  {busy === "words" ? d.mlWait : d.mlExplain}
                </button>
              </div>
              <p role="alert" className={s.note}>
                {note}
              </p>
            </form>
            <p className={s.under}>
              <button type="button" onClick={nextExample} aria-busy={busy === "example"}>
                {busy === "example" ? d.mlWait : d.mlExample}
              </button>
            </p>
            <LeftToday lang={lang} />
            {canListen && (
              <p id="malti-voice" className={s.voice}>
                {d.mlVoice}
              </p>
            )}
          </>
        )}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
