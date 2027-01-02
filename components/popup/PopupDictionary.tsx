"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { dayIndex, formatMaltaDate } from "@/lib/day-index";
import { FORM_LABEL, loadEntries, loadForms, searchBook, type Entry } from "@/lib/dizzjunarju-book";
import { dayEntry, homeBook, homeWord, wordsAfter, type HomeBook, type HomeWord, type WordKey } from "@/lib/home-book";
import { t, type Lang } from "@/lib/i18n";
import { MISSED_DELAY_MS, missedWord, reportMissed } from "@/lib/missed-searches";
import { rootLetters } from "@/lib/root-letters";
import { href } from "@/lib/routes";
import { BASE_PATH, asset } from "@/lib/site";
import { maltaSun } from "@/lib/street-time";
import { NEW_DAY_EVENT } from "@/lib/today";
import { wordHref } from "@/lib/word-href";
import type { WordOfDay } from "@/lib/word-of-day";
import { SaveRibbon } from "../mywords/Ribbon";
import ribbon from "../mywords/ribbon.module.css";
import { SayButton } from "../SayButton";
import { useStreetMood } from "../street-mood";
import type { PopChange, Popup, PopWord } from "./popup-scene";
import { plainMeaning } from "@/lib/plain-meaning";

/** The most letters that stand up; a longer word stands cut short, and whole on the page. */
const MAX = 20;
const caps = (s: string) => s.replaceAll("’", "'").toLocaleUpperCase("mt");
const same = (a: string, b: string) => a.trim().toLocaleLowerCase("mt") === b.trim().toLocaleLowerCase("mt");
const standing = (word: string, root = ""): PopWord => {
  const chars = [...word];
  const slots = root ? rootLetters(word, root) : [];
  return { rootKey: root, letters: chars.slice(0, MAX).flatMap((c, i) => [...caps(c)].map((u) => ({ c: u, root: slots[i] ?? -1 }))) };
};

let data: Promise<HomeBook> | null = null;
/** The word list (about 350 KB compressed), loaded once the reader reaches for it. After a lost connection, asked for again. */
const loadBook = () =>
  (data ??= Promise.all([loadEntries(), import("@/lib/sensitive-words"), import("@/data/source/sensitive-words.json"), import("@/data/dizzjunarju/related.json")])
    .then(([entries, { sensitive }, list, related]) => homeBook(entries, sensitive(list.default), related.default))
    .catch((e) => {
      data = null;
      throw e;
    }));

const Num = ({ hn }: { hn: number }) => (hn ? <sup className="ml-0.5 text-[0.55em] font-semibold">{hn}</sup> : null);
const More = ({ to, label, className }: { to: string; label: string; className: string }) => (
  <a href={to} className={`inline-flex min-h-11 items-center text-base font-bold text-book hover:text-book-deep ${className}`}>
    <span className="underline decoration-2 underline-offset-4">{label}</span>{" "}
    <span aria-hidden className="ml-1.5">
      →
    </span>
  </a>
);
const Forms = ({ forms, className }: { forms: HomeWord["forms"]; className: string }) => (
  <span lang="mt" className={`block text-base text-ink-soft ${className}`}>
    {forms.map(([k, f]) => (
      <span key={k} className="mr-3">
        {FORM_LABEL[k] ?? k} <span className="font-bold text-ink">{f}</span>
      </span>
    ))}
  </span>
);
/** The book drawn flat: until the 3D has loaded, and where there is none. It stands just where the 3D one does. */
const flatBook = "mx-auto w-[89%] max-w-[76rem] border-[6px] border-book max-sm:rounded-b-3xl sm:w-[86%]";
/** How wide the 3D letters are, for one as tall as 1 (rounded, from letters.json); the rest are about 0.66. */
const WIDTH: Record<string, number> = { "'": 0.25, "-": 0.35, I: 0.3, J: 0.41, F: 0.47, E: 0.49, L: 0.5, Z: 0.53, Ż: 0.53, T: 0.57, N: 0.73, M: 0.96, W: 1.01 };
const FlatWord = ({ word, onTap }: { word: PopWord; onTap: () => void }) => (
  <div aria-hidden className="pointer-events-none relative z-20 mx-auto mt-[1.375rem] h-25.5 w-[89%] max-w-[76rem] [container-type:inline-size] sm:mt-6 sm:h-41 sm:w-[86%]">
    <p className="display-caps absolute inset-x-0 bottom-[calc(-0.25rem-0.3em)] whitespace-nowrap text-center leading-none [--tall:11.5rem] sm:[--tall:18rem]" style={{ fontSize: `min(${(138 / word.letters.reduce((s, l) => s + (WIDTH[l.c] ?? 0.66) + 0.055, 0)).toFixed(1)}cqw, var(--tall))` }}>
      <span onClick={onTap} className="pointer-events-auto cursor-pointer">
        {word.letters.map((l, i) => (
          <span key={i} className={`flat-letter ${l.root >= 0 ? "text-book" : "text-limestone-50"}`}>
            {l.c}
          </span>
        ))}
      </span>
    </p>
  </div>
);
const headword = "font-[family-name:var(--font-plex-serif)] font-bold";

/**
 * The dictionary on the home page, as an open pop-up book (the user, 2026-12-23): words stand up in paper letters,
 * and a word's root stays standing while its family changes round it. The word changes only when the reader taps it
 * (the user, 2026-12-23), or taps another one, or types: nothing plays by itself.
 *
 * The search box and the words are ordinary HTML, there before the 3D loads and without it; before any script runs
 * the form opens the dictionary on the word. `built` is the word of the day the page was built with: on another day
 * the reader's own date decides, like everywhere else.
 */
export function PopupDictionary({ lang, built }: { lang: Lang; built: { word: HomeWord; after: HomeWord[]; day: number; date: string } }) {
  const d = t(lang);
  const router = useRouter();
  const dictionary = href("dizzjunarju", lang);
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const popup = useRef<Popup | null>(null);

  const [mode, setMode] = useState<"waiting" | "3d" | "flat">("waiting");
  const [q, setQ] = useState("");
  /** what was typed to find the word that stands: it stays in the box (the user, 2027-01-01), so that a slip can be put right */
  const [kept, setKept] = useState("");
  /** today's word, and the date beside it */
  const [today, setToday] = useState(built);
  const [word, setWord] = useState<HomeWord>(built.word);
  const [hits, setHits] = useState<HomeWord[]>([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  /** the family being looked through, and the word of it that stands; `near`: words like it, where there is no family */
  const [tour, setTour] = useState<{ line: HomeWord[]; at: number; near: boolean } | null>(null);
  const swap = useRef(0);
  /** what is in the box, for answers that arrive later */
  const asked = useRef("");
  /** counts what the reader asks for, so an answer that arrives after they have moved on is dropped */
  const asking = useRef(0);
  /** the hits are only words with the same consonants as the one typed */
  const [guess, setGuess] = useState(false);
  const typed = !!q.trim();

  /* what stands on the page: kept for the book to pick up when it loads */
  const stood = useRef<{ word: PopWord; change: PopChange }>({ word: standing(built.word.w, built.word.root), change: "turn" });
  const stand = useCallback((w: PopWord, change: PopChange) => {
    stood.current = { word: w, change };
    popup.current?.setWord(w, change);
  }, []);

  const show = useCallback(
    (w: HomeWord, change: PopChange, before?: HomeWord) => {
      asking.current++;
      setTour(null);
      setQ("");
      setKept("");
      asked.current = "";
      setHits([]);
      setFailed(false);
      stand(standing(w.w, w.root), change);
      // the words on the page change while the paper covers them
      window.clearTimeout(swap.current);
      const covered = change === "turn" && popup.current;
      if (covered && before) setWord(before);
      if (covered) swap.current = window.setTimeout(() => setWord(w), 260);
      else setWord(w);
    },
    [stand],
  );

  /* ---------- the book ---------- */

  const onTap = useRef<() => void>(() => {});
  useEffect(() => {
    let gone = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    /** No 3D, or the browser has dropped it: the same words on a flat page, without the size and tilt the book gave it. */
    const flatten = () => {
      popup.current?.dispose();
      popup.current = null;
      page.current?.removeAttribute("style");
      setMode("flat");
    };
    const start = async () => {
      if (gone || popup.current || !canvas.current || !page.current) return;
      // no 3D on this device, or the reader is saving data: don't fetch it
      const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      // text set larger than 125%: the 3D page has one size and would cut it, the flat one grows
      const large = parseFloat(getComputedStyle(document.documentElement).fontSize) > 20;
      if (saving || large || !document.createElement("canvas").getContext("webgl2")) return flatten();
      try {
        const { createPopup } = await import("./popup-scene");
        if (gone || popup.current) return;
        const p = createPopup({ canvas: canvas.current, page: page.current, still: still.matches, onTap: () => onTap.current(), onLost: flatten });
        const { hour, sunrise, sunset } = maltaSun();
        p.setLight({ hour, sunrise, sunset });
        p.setWord(stood.current.word, "type");
        p.resize();
        popup.current = p;
        setMode("3d");
      } catch {
        flatten(); // no WebGL
      }
    };
    // after the page has settled, or at once when the reader reaches for the search
    const idle = () => (typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300));
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    const el = section.current!;
    el.addEventListener("focusin", start, { once: true });
    const restart = () => {
      popup.current?.dispose();
      popup.current = null;
      start();
    };
    still.addEventListener("change", restart);
    return () => {
      gone = true;
      window.removeEventListener("load", idle);
      el.removeEventListener("focusin", start);
      still.removeEventListener("change", restart);
      popup.current?.dispose();
      popup.current = null;
    };
  }, []);

  /* it sleeps out of sight and follows the size of the screen */
  useEffect(() => {
    const el = section.current!;
    const seen = new IntersectionObserver(([e]) => popup.current?.setVisible(e.isIntersecting && !document.hidden));
    seen.observe(el);
    const hidden = () => popup.current?.setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < window.innerHeight);
    document.addEventListener("visibilitychange", hidden);
    const size = new ResizeObserver(() => popup.current?.resize());
    size.observe(el);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      seen.disconnect();
      size.disconnect();
    };
  }, [mode]);

  /* Malta's light, checked each minute (or set by the test page) */
  const mood = useStreetMood();
  useEffect(() => {
    const set = () => {
      const { hour, sunrise, sunset } = maltaSun();
      popup.current?.setLight(mood.light ?? { hour, sunrise, sunset });
    };
    set();
    const id = window.setInterval(set, 60_000);
    return () => window.clearInterval(id);
  }, [mode, mood.light]);

  /* ---------- looking up ---------- */

  /** Enter was pressed on this before its answer had arrived */
  const wanted = useRef("");
  /** plurals, feminines and verb forms arrive after the words; until then "kotba" isn't known to be ktieb */
  const formsIn = useRef(false);
  const missed = useRef(0);
  const look = (v: string) => {
    asking.current++;
    setTour(null);
    window.clearTimeout(swap.current);
    window.clearTimeout(missed.current);
    setQ(v);
    setKept("");
    setFailed(false);
    setGuess(false);
    asked.current = v;
    wanted.current = "";
    const text = v.trim();
    if (!text) {
      setHits([]);
      setSearching(false);
      setWord(today.word);
      stand(standing(today.word.w, today.word.root), "type");
      return;
    }
    stand(standing(text), "type");
    setSearching(true);
    loadBook()
      .then(async (all) => {
        const find = () => {
          const r = searchBook(all.entries, text, 6);
          const guessed = !r.hits.length && formsIn.current ? (r.vowel ?? []) : [];
          const found = [...r.hits, ...guessed].map((i): HomeWord => {
            const e = all.entries[i];
            const means = r.means?.[i];
            return { ...homeWord(e, all, true), ...(means && { typed: { form: r.via[i] ?? e.w, means } }) };
          });
          setHits(found);
          setGuess(guessed.length > 0);
          // typed in full: its root turns green
          if (found[0] && same(found[0].w, text)) stand(standing(found[0].w, found[0].root), "type");
          return { r, best: guessed.length ? undefined : found[0], none: !found.length };
        };
        if (asked.current !== v) return;
        if (!formsIn.current) {
          find();
          await loadForms(all.entries).then(
            () => (formsIn.current = true),
            () => {},
          );
          if (asked.current !== v) return;
        }
        const { r, best, none } = find();
        setSearching(false);
        if (wanted.current === v && best) return open(best, v);
        if (!formsIn.current) return setFailed(none);
        const nothing = missedWord(r);
        if (nothing) missed.current = window.setTimeout(() => reportMissed(nothing, lang), MISSED_DELAY_MS);
      })
      .catch(() => {
        if (asked.current !== v) return;
        setSearching(false);
        setFailed(true);
      });
  };
  const open = (w: HomeWord, typedAs: string) => {
    show(w, same(w.w, typedAs) ? "type" : "turn", w);
    setKept(typedAs);
    input.current?.blur();
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!typed) return;
    if (searching) wanted.current = q;
    else if (hits[0]) open(hits[0], q);
    // nothing here: the dictionary itself also finds words by meaning
    else router.push(`${dictionary}?q=${encodeURIComponent(q.trim())}`);
  };
  /** The words for something the reader pressed; if they can't be fetched, the page says so. */
  const withBook = (then: (all: HomeBook) => void) => {
    const mine = ++asking.current;
    setFailed(false);
    return loadBook().then(
      (all) => {
        if (asking.current === mine) then(all);
      },
      () => {
        if (asking.current === mine) setFailed(true);
      },
    );
  };
  const dice = () => {
    withBook((all) => {
      let e: Entry;
      do e = all.entries[Math.floor(Math.random() * all.entries.length)];
      while (all.rule.never(e.w) || e.w === word.w || e.w.length > 11);
      show(homeWord(e, all), "turn", shown);
    });
  };

  /* ---------- the day ---------- */

  /* The site is rebuilt just after midnight in Malta. A page built on another day, or left open overnight, takes
     today's word from the list (its own download), unless the reader has gone on to another word. */
  const now = useRef({ today, word, tour });
  useEffect(() => {
    now.current = { today, word, tour };
  });
  useEffect(() => {
    let live = true;
    const check = () => {
      const day = dayIndex();
      if (document.hidden || day === now.current.today.day) return;
      Promise.all([import("@/data/kelma/word-of-day.json"), import("@/data/game-links/word-of-day.json"), import("@/lib/answers"), import("@/lib/word-of-day"), loadBook()])
        .then(([list, numbers, { allAnswerWords }, { wordOfDayOn }, all]) => {
          const { today: old, word: open, tour: family } = now.current;
          const shown = wordOfDayOn(list.default as WordOfDay[], numbers.default, day, allAnswerWords());
          const e = shown && dayEntry(all, shown.link, shown.gloss);
          if (!live || !e || old.day === day) return;
          const next = homeWord(e, all);
          setToday({ word: next, after: wordsAfter(next, all), day, date: formatMaltaDate(lang, new Date(), { year: false }) });
          if (open !== old.word || family) return;
          setWord(next);
          if (!asked.current) stand(standing(next.w, next.root), "turn");
        })
        .catch(() => {}); // offline: the word the page came with stays
    };
    check();
    window.addEventListener(NEW_DAY_EVENT, check);
    document.addEventListener("visibilitychange", check);
    return () => {
      live = false;
      window.clearTimeout(swap.current);
      window.clearTimeout(missed.current);
      window.removeEventListener(NEW_DAY_EVENT, check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [lang, stand]);

  /* ---------- the family ---------- */

  const shown = typed ? hits[0] : (tour?.line[tour.at] ?? word);
  const visit = (line: HomeWord[], at: number, near: boolean) => {
    setTour({ line, at, near });
    stand(standing(line[at].w, line[at].root), "family");
  };
  /** Another word of the family (or, where there is none, a word like it): the one tapped, or the next in line. */
  const another = (key?: WordKey) => {
    if (tour) return visit(tour.line, (tour.at + 1) % tour.line.length, tour.near);
    if (!shown) return;
    const of = shown;
    const start = (after: HomeWord[]) => {
      const line = [of, ...after];
      const at = key ? line.findIndex((o) => o.w === key[0] && o.hn === key[1]) : 1;
      if (!line[at]) return;
      setQ("");
      setKept("");
      asked.current = "";
      setHits([]);
      setWord(of);
      visit(line, at, !of.family.length);
    };
    if (of === today.word) start(today.after);
    else withBook((all) => start(wordsAfter(of, all)));
  };
  useEffect(() => {
    onTap.current = another;
  });
  /* the word being shown stays in sight in the row (without moving the page) */
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const now = row.current?.children[tour?.at ?? 0] as HTMLElement | undefined;
    if (now) row.current!.scrollLeft = now.offsetLeft - 60;
  }, [tour]);

  /* ---------- the page ---------- */

  const flat = mode !== "3d";
  const near = tour ? tour.near : !shown?.family.length;
  const line: WordKey[] = tour ? tour.line.map((o) => [o.w, o.hn]) : ((near ? shown?.related : shown?.family) ?? []);
  const ofToday = !typed && !tour && word === today.word;
  const label = typed && guess ? d.dictDidYouMean : tour && !near ? d.homeSameRoot : ofToday ? d.wordOfDayTitle : d.dictTitle;
  const forms = shown?.forms.slice(0, 2) ?? [];

  return (
    <section
      ref={section}
      aria-labelledby="popup-title"
      className={`relative w-full scroll-mt-1 text-left ${mode === "flat" ? "pb-6" : "h-[32.75rem] overflow-x-clip sm:h-[39rem]"}`}
    >
      <h2 id="popup-title" className="sr-only">
        {d.dictTitle}
      </h2>
      {mode !== "flat" && <canvas ref={canvas} aria-hidden className={`absolute inset-0 size-full touch-pan-y touch-pinch-zoom ${mode === "3d" ? "" : "opacity-0"}`} />}
      <div className="relative z-10 mx-auto flex w-full max-w-[44rem] items-center gap-[8px] px-[16px] pt-4 sm:gap-[16px]">
        <form role="search" action={`${BASE_PATH}${dictionary}`} onSubmit={submit} className="relative min-w-0 flex-1">
          <label htmlFor="popup-q" className="sr-only">
            {d.dictSearch}
          </label>
          <input
            ref={input}
            id="popup-q"
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={40}
            value={q || kept}
            placeholder={d.dictSearch}
            onFocus={(e) => {
              // the next word can be typed straight over the last one
              if (kept) e.currentTarget.select();
              // asked for again when the reader types, if the connection is lost
              loadBook()
                .then((all) => loadForms(all.entries))
                .then(() => (formsIn.current = true))
                .catch(() => {});
              if (section.current!.getBoundingClientRect().top > 40) section.current!.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
            }}
            onChange={(e) => look(e.target.value)}
            className={`h-[56px] w-full text-ellipsis rounded-tile border-2 border-ink bg-field pl-[12px] ${q || kept ? "pr-[92px] sm:pr-[116px]" : "pr-[52px] sm:pr-[68px]" /* room for the × only while it shows, or the prompt is cut */} text-base font-semibold text-ink shadow-[0_3px_0_rgb(46_38_24/0.35)] placeholder:font-medium placeholder:text-ink-soft sm:h-[64px] sm:pl-[20px] sm:text-xl [&::-webkit-search-cancel-button]:hidden`}
          />
          {(q || kept) && (
            <button
              type="button"
              aria-label={d.filClear}
              onClick={() => {
                look("");
                input.current?.focus();
              }}
              className="absolute inset-y-0 right-[48px] flex w-[44px] items-center justify-center text-ink-soft hover:text-ink sm:right-[64px] sm:w-[52px]"
            >
              <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" className="size-[20px]">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          )}
          <button type="submit" aria-label={d.homeDictGo} className="absolute inset-y-0 right-0 flex w-[48px] items-center justify-center rounded-r-tile border-2 border-ink bg-book text-limestone-50 hover:bg-book-deep sm:w-[64px]">
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" className="size-[24px]">
              <rect x="4" y="4" width="11" height="11" />
              <path d="M15.5 15.5 20 20" />
            </svg>
          </button>
        </form>
        <button type="button" onClick={dice} aria-label={d.dictRandom} title={d.dictRandom} className="dict-dice shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser */}
          <img src={asset("/media/dizzjunarju-dice.webp")} alt="" width={56} height={56} draggable={false} className="block size-[44px] sm:size-[60px]" />
        </button>
      </div>

      {flat && <FlatWord onTap={() => another()} word={typed ? standing(q.trim(), hits[0] && same(hits[0].w, q) ? hits[0].root : "") : standing(shown!.w, shown!.root)} />}
      <div
        ref={page}
        className={
          flat
            ? `felt-page relative z-10 border-t-0 min-h-[18.125rem] px-3 pb-4 pt-11 text-left sm:min-h-[20.75rem] sm:px-10 sm:pt-15 ${flatBook}`
            : `absolute left-0 top-0 z-[5] origin-top-left text-left`
        }
      >
        {/* the notepad's rings on a phone, the book's fold on a larger screen */}
        {flat && (
          <>
            <span aria-hidden className="absolute inset-x-1.5 -top-2 flex justify-between sm:hidden">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} className="h-6 w-2 rounded-full border-x-[3px] border-soil/75" />
              ))}
            </span>
            <span aria-hidden className="flat-fold absolute inset-y-0 left-1/2 w-20 -translate-x-1/2 max-sm:hidden" />
          </>
        )}
        <div className="relative grid h-full content-start gap-x-12 sm:grid-cols-2 lg:gap-x-20">
          <div aria-live="polite" className="min-w-0">
            <p className={`flex items-center justify-between gap-3 text-sm font-bold text-book sm:text-base ${flat ? "flex-wrap" : ""}`}>
              <span>
                {label}
                {ofToday && <span suppressHydrationWarning className="font-medium text-ink-soft max-lg:hidden"> · {today.date}</span>}
              </span>
              {shown && <More to={wordHref(shown.w, shown.hn)} label={d.homeFullPage} className="-my-3 shrink-0 sm:hidden" />}
            </p>
            {shown ? (
              <>
                <p className={`mt-0.5 flex items-baseline gap-2.5 ${flat ? "flex-wrap" : ""}`}>
                  <a href={wordHref(shown.w, shown.hn)} lang="mt" className={`${headword} ${shown.w.length > 13 ? "text-xl" : "text-[1.75rem]"} [overflow-wrap:anywhere] leading-tight underline decoration-ink/25 decoration-2 underline-offset-4 hover:decoration-ink sm:text-4xl lg:text-5xl`}>
                    {shown.w}
                    <Num hn={shown.hn} />
                  </a>
                  <SayButton w={shown.w} d={d} look="plain" above={shown.w.length > 9 ? "end" : "start"} className="self-center" />
                  <span lang="mt" className="text-base font-semibold italic text-ink-soft">
                    {shown.pos}
                  </span>
                  {/* on a phone the other forms share the headword's line */}
                  {forms.length > 0 && <Forms forms={forms} className="min-w-0 truncate sm:hidden" />}
                  <SaveRibbon w={shown.w} hn={shown.hn} pos={shown.pos} gloss={shown.meanings[0] ?? ""} d={d} className={ribbon.headline} />
                </p>
                {/* the form's own meaning takes one of the meaning's two lines, so nothing below it moves */}
                {shown.typed && (
                  <p className="mt-1 line-clamp-2 text-base font-bold leading-snug sm:mt-2 sm:text-xl">
                    <span lang="mt">{shown.typed.form}</span>: {shown.typed.means}
                  </p>
                )}
                <p className={`mt-1 ${shown.typed ? "line-clamp-1" : "line-clamp-2"} text-base font-medium leading-snug sm:mt-2 sm:text-xl lg:text-2xl`}>{plainMeaning(shown.meanings.join("; "))}</p>
                {forms.length > 0 && <Forms forms={forms} className="mt-1 truncate max-sm:hidden" />}
              </>
            ) : (
              <p className="mt-2 text-lg font-medium sm:text-2xl">{searching ? "…" : failed ? d.homeFailed : d.homeNone}</p>
            )}
            {!shown && !searching && !failed && <More to={`${BASE_PATH}${dictionary}?q=${encodeURIComponent(q.trim())}`} label={d.homeNoneMore} className="" />}
            {shown && failed && <p className="mt-1 text-base font-semibold text-luzzu-deep">{d.homeFailed}</p>}
          </div>

          <div className="min-w-0 max-sm:mt-1.5">
            {shown?.root && shown.family.length > 0 && (
              <p className={`flex min-h-11 items-center gap-2.5 ${flat ? "flex-wrap" : ""}`}>
                <span className="text-base text-ink-soft">{d.rootLabel}</span>
                <span lang="mt" className="flex gap-1">
                  {shown.root.split("-").map((r, i) => (
                    <span key={i} className="display-caps flex h-8 min-w-8 items-center justify-center rounded-tile bg-book px-1.5 text-base text-limestone-50 shadow-[0_2px_0_var(--color-ink)]">
                      {r}
                    </span>
                  ))}
                </span>
              </p>
            )}
            {typed && hits.length > 1 ? (
              <p className="flex h-11 flex-wrap items-center gap-x-4 overflow-hidden text-base sm:h-auto sm:max-h-22">
                <span className="text-ink-soft">{d.homeAlso}</span>
                {hits.slice(1, 5).map((o) => (
                  <button key={`${o.w}${o.hn}`} type="button" lang="mt" onClick={() => show(o, "turn", shown)} className={`${headword} inline-flex min-h-11 items-center text-lg underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink sm:text-xl lg:min-h-8`}>
                    {o.w}
                    <Num hn={o.hn} />
                  </button>
                ))}
              </p>
            ) : (
              <>
                {near && line.length > 0 && <p className="text-base text-ink-soft max-sm:-mb-1.5 max-sm:mt-2">{d.wordNear}</p>}
                {line.length > 0 && (
                  <ul ref={row} className="relative flex items-center gap-x-4 overflow-x-auto [scrollbar-width:none] lg:flex-wrap lg:overflow-visible">
                    {line.map(([w, hn], i) => (
                      <li key={`${w}${hn}`} className="shrink-0">
                        <button
                          type="button"
                          lang="mt"
                          aria-current={tour?.at === i || undefined}
                          onClick={() => (tour ? visit(tour.line, i, near) : another([w, hn]))}
                          className={`${headword} inline-flex min-h-11 items-center text-lg underline underline-offset-4 sm:text-xl lg:min-h-8 ${tour?.at === i ? "text-book decoration-book decoration-4" : "decoration-ink/30 decoration-2 hover:decoration-ink"}`}
                        >
                          {w}
                          <Num hn={hn} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
            {shown && <More to={wordHref(shown.w, shown.hn)} label={d.homeFullPage} className="max-sm:hidden lg:min-h-10" />}
          </div>
        </div>
      </div>
    </section>
  );
}
