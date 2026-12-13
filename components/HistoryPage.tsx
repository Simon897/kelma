"use client";

/**
 * The game history (/storja, /en/history), chosen from prototype A on 2026-12-13: a month calendar where
 * each day is a 2×2 block of the four games in their home-card colours (filled: finished, half: tried,
 * faint: not played). Tap a day and its words open underneath (beside, on wide screens), each linked to
 * the Dizzjunarju. Today's words stay hidden until that game is finished. Results live in localStorage
 * (lib/history.ts); the words come from the puzzle data by date (lib/history-days.ts).
 *
 * Phones first: swipe the calendar for another month and the day cards for another day; tapping a day
 * scrolls its cards into view; every control is at least 44px.
 */
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { formatMaltaDate, monthName } from "@/lib/day-index";
import { type History, type HistoryGame, addDays, isoDate, loadHistory, makeBackup, mergeHistory, parseBackup, saveHistory, todayDate } from "@/lib/history";
import { type DayPuzzles, HISTORY_GAMES, gherqFound, outcome, puzzlesOn, streak, withSavedGames, wordsMet } from "@/lib/history-days";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { SITE_NAME } from "@/lib/site";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { ArrowIcon } from "./Icons";
import { LangToggle } from "./LangToggle";
import { Logo } from "./Logo";
import { GAME_NAME } from "./PlayNext";

const FILL: Record<HistoryGame, string> = { gherq: "bg-soil", kelma: "bg-tile-correct", sellum: "bg-sea", fil: "bg-luzzu" };
const RING: Record<HistoryGame, string> = { gherq: "border-soil", kelma: "border-tile-correct", sellum: "border-sea", fil: "border-luzzu" };
const RAIL: Record<HistoryGame, string> = { gherq: "border-t-soil", kelma: "border-t-tile-correct", sellum: "border-t-sea", fil: "border-t-luzzu" };
const COLOR: Record<HistoryGame, string> = { gherq: "var(--color-soil)", kelma: "var(--color-tile-correct)", sellum: "var(--color-sea)", fil: "var(--color-luzzu)" };
const half = (g: HistoryGame) => ({ background: `linear-gradient(135deg, ${COLOR[g]} 50%, transparent 50%)` });

/** How many Għerq words show before "Show all". */
const GHERQ_SHORT = 5;

const noon = (date: string) => new Date(`${date}T11:00:00Z`);
const longDate = (lang: Lang, date: string) => formatMaltaDate(lang, noon(date), { year: false });

/** Horizontal swipes on an element: left = next, right = previous. Vertical scrolling is left alone. */
function useSwipe(onPrev: () => void, onNext: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const p = e.touches[0];
      start.current = { x: p.clientX, y: p.clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const p = e.changedTouches[0];
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0) onNext();
      else onPrev();
    },
  };
}

/** A word as a row of small tiles; GĦ and IE are two tiles, as in the games. */
function Tiles({ letters, tone = "plain", size = "sm" }: { letters: string[]; tone?: "plain" | "correct" | "absent" | "soil"; size?: "sm" | "md" }) {
  const fill = {
    plain: "border-ink-soft/60 bg-limestone-50 text-ink",
    correct: "border-tile-correct bg-tile-correct text-tile-correct-fg",
    absent: "border-tile-absent bg-tile-absent text-tile-absent-fg",
    soil: "border-soil bg-soil text-limestone-50",
  }[tone];
  const box = size === "md" ? "size-9 text-lg" : "size-7 text-sm";
  return (
    <span className="inline-flex gap-[3px]" aria-label={letters.join("")}>
      {letters.map((l, i) => (
        <span key={i} aria-hidden className={`flex items-center justify-center rounded-tile border font-bold leading-none ${box} ${fill}`}>
          {l}
        </span>
      ))}
    </span>
  );
}
const letters = (word: string) => Array.from(word.toLocaleUpperCase("mt"));

/** A word that opens in the Dizzjunarju. */
function DictLink({ word, lang, className = "" }: { word: string; lang: Lang; className?: string }) {
  return (
    <Link
      href={`${href("dizzjunarju", lang)}?q=${encodeURIComponent(word)}`}
      lang="mt"
      className={`font-bold underline decoration-ink/30 underline-offset-4 hover:decoration-ink ${className}`}
    >
      {word}
    </Link>
  );
}

function DayBlock({ h, date, p }: { h: History; date: string; p: DayPuzzles }) {
  return (
    <span aria-hidden className="grid grid-cols-2 gap-[2px]">
      {HISTORY_GAMES.map((g) => {
        const o = outcome(h[date], g, p);
        if (o === "none" && !p[g]) return <span key={g} className="size-[11px] sm:size-3.5" />; // no puzzle that day
        return (
          <span
            key={g}
            style={o === "tried" ? half(g) : undefined}
            className={`size-[11px] rounded-[1px] border-[1.5px] sm:size-3.5 ${RING[g]} ${o === "won" ? FILL[g] : o === "none" ? "opacity-35" : ""}`}
          />
        );
      })}
    </span>
  );
}

function Month({ lang, year, month, h, selected, today, onPick }: { lang: Lang; year: number; month: number; h: History; selected: string; today: string; onPick: (d: string) => void }) {
  const d = t(lang);
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return (
    <div className="grid grid-cols-7 gap-1">
      {d.historyWeekdays.map((w, i) => (
        <span key={i} aria-hidden className="pb-1 text-center text-xs font-bold text-ink-soft">
          {w}
        </span>
      ))}
      {Array.from({ length: lead }, (_, i) => (
        <span key={`x${i}`} />
      ))}
      {Array.from({ length: days }, (_, i) => {
        const date = isoDate(year, month, i + 1);
        const future = date > today;
        const on = date === selected;
        const played = HISTORY_GAMES.filter((g) => h[date]?.[g]).map((g) => GAME_NAME[g]).join(", ");
        return (
          <button
            key={date}
            type="button"
            disabled={future}
            onClick={() => onPick(date)}
            aria-pressed={on}
            aria-label={d.historyDayAria(longDate(lang, date), played)}
            className={`flex aspect-square min-h-11 flex-col items-center justify-center gap-1 rounded-tile border-2 transition-colors ${
              on ? "border-ink bg-limestone-50 shadow-block-sm" : date === today ? "border-ink/40 bg-limestone-50/60" : "border-transparent hover:border-ink/20"
            } ${future ? "opacity-30" : ""}`}
          >
            <span className={`text-xs leading-none ${date === today ? "font-extrabold" : "font-semibold"}`}>{i + 1}</span>
            {!future && <DayBlock h={h} date={date} p={puzzlesOn(date)} />}
          </button>
        );
      })}
    </div>
  );
}

/** One game's card for the chosen day. */
function GameDay({ lang, game, date, h, today }: { lang: Lang; game: HistoryGame; date: string; h: History; today: string }) {
  const d = t(lang);
  const [all, setAll] = useState(false);
  const p = puzzlesOn(date);
  const day = h[date];
  const o = outcome(day, game, p);
  const hidden = date === today && o === "none";

  let result = d.historyNotPlayed;
  if (day?.kelma && game === "kelma") result = day.kelma.won ? d.historyKelmaWon(day.kelma.tries) : d.historyKelmaLost;
  if (day?.sellum && game === "sellum") result = day.sellum.won ? d.historySellumWon(day.sellum.lives) : d.historySellumLost;
  if (day?.gherq && game === "gherq") result = day.gherq.revealed && o !== "won" ? d.historyGherqRevealed : d.historyGherq(gherqFound(day, p), p.gherq?.words.length ?? 0);
  if (day?.fil && game === "fil") result = day.fil.solved ? d.historyFilSolved : d.historyFilPart(day.fil.found, day.fil.total);

  let body: ReactNode;
  if (!p[game]) body = <p className="text-ink-soft">{d.historyNoPuzzle}</p>;
  else if (hidden) {
    body = (
      <p className="text-ink-soft">
        {d.historyHidden}{" "}
        <Link href={href(game, lang)} className="inline-flex min-h-11 items-center font-bold text-ink underline underline-offset-4">
          {d.historyPlay}
        </Link>
      </p>
    );
  } else if (game === "kelma" && p.kelma) {
    body = (
      <>
        <Tiles letters={letters(p.kelma.word)} tone={o === "won" ? "correct" : o === "tried" ? "absent" : "plain"} size="md" />
        <p>
          <DictLink word={p.kelma.word} lang={lang} />: {p.kelma.gloss}
        </p>
      </>
    );
  } else if (game === "sellum" && p.sellum) {
    body = (
      <>
        <div className="flex flex-wrap items-center gap-1.5">
          <Tiles letters={letters(p.sellum.start)} />
          <ArrowIcon className="size-4" />
          <Tiles letters={letters(p.sellum.target)} tone={o === "won" ? "correct" : "plain"} />
        </div>
        <p className="leading-loose text-ink-soft">
          {d.historySellumRoute}{" "}
          {p.sellum.route.map((w, i) => (
            <span key={`${w}${i}`}>
              {i > 0 && " → "}
              <DictLink word={w} lang={lang} className="text-ink" />
            </span>
          ))}
        </p>
      </>
    );
  } else if (game === "gherq" && p.gherq) {
    const found = new Set(day?.gherq?.found.map((w) => w.toLocaleLowerCase("mt")) ?? []);
    const words = all ? p.gherq.words : p.gherq.words.slice(0, GHERQ_SHORT);
    body = (
      <>
        <Tiles letters={p.gherq.tiles} tone="soil" />
        <ul className="space-y-1">
          {words.map((w) => (
            <li key={w.word} className={found.has(w.word) || !day?.gherq ? "" : "text-ink-soft"}>
              <DictLink word={w.word} lang={lang} className={found.has(w.word) || !day?.gherq ? "" : "font-semibold"} />: {w.gloss}
            </li>
          ))}
        </ul>
        {p.gherq.words.length > GHERQ_SHORT && (
          <button type="button" onClick={() => setAll(!all)} aria-expanded={all} className="min-h-11 text-sm font-bold underline underline-offset-4">
            {all ? d.historyShowFewer : d.historyShowAll(p.gherq.words.length)}
          </button>
        )}
      </>
    );
  } else if (game === "fil" && p.fil) {
    body = (
      <>
        <p className="font-bold" lang="mt">
          {p.fil.theme.mt} {lang === "mt" && <span className="font-normal text-ink-soft">({p.fil.theme.en})</span>}
        </p>
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          {p.fil.words.map((w) => (
            <DictLink key={w.word} word={w.word} lang={lang} />
          ))}
        </p>
      </>
    );
  }

  return (
    <section className={`stone border-2 border-ink border-t-[6px] ${RAIL[game]} p-3 shadow-block-sm ${o === "none" && !hidden ? "opacity-85" : ""}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="display-caps text-sm" lang="mt">
          {GAME_NAME[game]}
        </h3>
        {p[game] && <span className="text-right text-xs font-semibold text-ink-soft">{result}</span>}
      </div>
      <div className="mt-2 space-y-2 text-[15px] leading-snug">{body}</div>
    </section>
  );
}

/** Save the history to a file, or join in one from another device. */
function Backup({ lang, h, onLoad }: { lang: Lang; h: History; onLoad: (h: History) => void }) {
  const d = t(lang);
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<string | null>(null);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    // Safari on iPhone/iPad (not added to the home screen) clears a site's storage after 7 days unused
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const iOS = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && nav.maxTouchPoints > 1);
    setIos(iOS && !nav.standalone && !window.matchMedia("(display-mode: standalone)").matches);
  }, []);

  const save = () => {
    const blob = new Blob([JSON.stringify(makeBackup(h))], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kelmtejn-${lang === "mt" ? "storja" : "history"}-${todayDate()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setNote(d.historyBackupSaved);
  };

  return (
    <section aria-labelledby="backup" className="mt-8 border-t-2 border-ink/15 pt-5">
      <h2 id="backup" className="display-caps text-lg">
        {d.historyBackupTitle}
      </h2>
      <p className="mt-1 max-w-prose text-[15px] text-ink-soft">{d.historyBackupBody}</p>
      {ios && <p className="mt-2 max-w-prose text-[15px] font-semibold">{d.historyIosTip}</p>}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:flex">
        <button type="button" onClick={save} className="btn-block button-caps min-h-12 border-2 border-ink bg-ink px-3 text-sm text-limestone-50 sm:px-4">
          {d.historyBackupSave}
        </button>
        <button type="button" onClick={() => input.current?.click()} className="btn-block button-caps min-h-12 border-2 border-ink bg-limestone-50 px-3 text-sm sm:px-4">
          {d.historyBackupLoad}
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const theirs = parseBackup(await f.text());
            if (!theirs) return setNote(d.historyBackupBad);
            const { history, added } = mergeHistory(h, theirs);
            onLoad(history);
            setNote(added ? d.historyBackupAdded(added) : d.historyBackupNothing);
          }}
        />
      </div>
      {note && (
        <p role="status" className="mt-2 text-sm font-semibold">
          {note}
        </p>
      )}
    </section>
  );
}

function HistoryView({ lang }: { lang: Lang }) {
  const d = t(lang);
  const today = useMemo(() => todayDate(), []);
  const [h, setH] = useState<History>(() => withSavedGames(loadHistory()));
  const [selected, setSelected] = useState(today);
  const [ym, setYm] = useState({ y: +today.slice(0, 4), m: +today.slice(5, 7) });
  const reduced = usePrefersReducedMotion();
  const dayRef = useRef<HTMLElement>(null);

  // keep games found in older saves, so they show next time too
  useEffect(() => saveHistory(h), [h]);

  const dates = Object.keys(h).sort();
  const first = (dates[0] ?? today).slice(0, 7);
  const key = `${ym.y}-${String(ym.m).padStart(2, "0")}`;
  const atFirst = key <= first;
  const atLatest = key >= today.slice(0, 7);

  const move = (n: number) => {
    if ((n < 0 && atFirst) || (n > 0 && atLatest)) return;
    setYm(({ y, m }) => ({ y: m + n > 12 ? y + 1 : m + n < 1 ? y - 1 : y, m: ((m + n + 11) % 12) + 1 }));
  };
  const pick = (date: string, scroll: boolean) => {
    if (date > today) return;
    setSelected(date);
    setYm({ y: +date.slice(0, 4), m: +date.slice(5, 7) });
    // on a phone the cards are below the calendar: bring them up
    if (scroll && window.matchMedia("(max-width: 1023px)").matches) {
      requestAnimationFrame(() => dayRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" }));
    }
  };
  const monthSwipe = useSwipe(() => move(-1), () => move(1));
  const daySwipe = useSwipe(() => pick(addDays(selected, -1), false), () => pick(addDays(selected, 1), false));

  return (
    <main className="mx-auto max-w-5xl px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-2">
      <h1 className="display-caps text-4xl leading-none sm:text-5xl">{d.historyTitle}</h1>
      {!dates.length && <p className="mt-3 max-w-prose text-[15px] text-ink-soft">{d.historyEmpty}</p>}

      {/* streaks: one stone block per game */}
      <h2 className="mt-5 text-xs font-bold uppercase tracking-wide text-ink-soft">{d.historyStreaks}</h2>
      <div className="mt-1.5 grid grid-cols-4 gap-2">
        {HISTORY_GAMES.map((g) => (
          <div key={g} className={`stone border-2 border-ink border-t-[6px] ${RAIL[g]} px-1 py-2 text-center shadow-block-sm`}>
            <p className="text-2xl font-extrabold leading-none tabular-nums">{streak(h, g, today)}</p>
            <p className="mt-1 text-[11px] font-bold uppercase leading-tight" lang="mt">
              {GAME_NAME[g]}
            </p>
          </div>
        ))}
      </div>
      {dates.length > 0 && <p className="mt-2 text-center text-sm text-ink-soft">{d.historySummary(dates.length, wordsMet(h))}</p>}

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,26rem)_1fr] lg:items-start">
        <section aria-labelledby="month" className="stone touch-pan-y border-2 border-ink p-2 shadow-block sm:p-3" {...monthSwipe}>
          <div className="mb-1 flex items-center justify-between">
            <button type="button" onClick={() => move(-1)} disabled={atFirst} aria-label={d.historyPrevMonth} className="flex size-11 items-center justify-center disabled:opacity-30">
              <ArrowIcon className="size-5 rotate-180" />
            </button>
            <h2 id="month" aria-live="polite" className="display-caps text-lg">
              {monthName(lang, ym.m)} {ym.y}
            </h2>
            <button type="button" onClick={() => move(1)} disabled={atLatest} aria-label={d.historyNextMonth} className="flex size-11 items-center justify-center disabled:opacity-30">
              <ArrowIcon className="size-5" />
            </button>
          </div>
          <Month lang={lang} year={ym.y} month={ym.m} h={h} selected={selected} today={today} onPick={(date) => pick(date, true)} />
          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 border-t-2 border-ink/10 pt-2 text-xs text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[1px] border-[1.5px] border-tile-correct bg-tile-correct" /> {d.historyKeyDone}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[1px] border-[1.5px] border-tile-correct" style={half("kelma")} /> {d.historyKeyTried}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[1px] border-[1.5px] border-tile-correct opacity-35" /> {d.historyKeyNone}
            </span>
          </div>
        </section>

        <section ref={dayRef} aria-labelledby="day" className="scroll-mt-2 touch-pan-y" {...daySwipe}>
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => pick(addDays(selected, -1), false)} aria-label={d.historyPrevDay} className="flex size-11 items-center justify-center">
              <ArrowIcon className="size-5 rotate-180" />
            </button>
            <h2 id="day" aria-live="polite" className="text-center text-lg font-bold">
              {selected === today ? d.historyToday : longDate(lang, selected)}
            </h2>
            <button type="button" onClick={() => pick(addDays(selected, 1), false)} disabled={selected >= today} aria-label={d.historyNextDay} className="flex size-11 items-center justify-center disabled:opacity-30">
              <ArrowIcon className="size-5" />
            </button>
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {HISTORY_GAMES.map((g) => (
              <GameDay key={`${selected}-${g}`} lang={lang} game={g} date={selected} h={h} today={today} />
            ))}
          </div>
        </section>
      </div>

      <Backup lang={lang} h={h} onLoad={setH} />
    </main>
  );
}

export function HistoryPage({ lang }: { lang: Lang }) {
  // the history is this device's and today's: render it in the browser only
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div className="min-h-svh" lang={lang}>
      <header className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link href={href("home", lang)} aria-label={lang === "mt" ? "Lura għal Kelmtejn" : "Back to Kelmtejn"} className="inline-flex min-h-11 items-center gap-2">
          <Logo className="size-9" />
          <span className="display-caps logo-caps text-lg">{SITE_NAME}</span>
        </Link>
        <LangToggle lang={lang} page="history" />
      </header>
      {ready ? <HistoryView lang={lang} /> : <div className="min-h-svh" />}
    </div>
  );
}
