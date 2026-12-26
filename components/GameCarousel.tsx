"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { GAMES, defaultSlide, type GameKey } from "@/lib/carousel";
import { gherqDayIndex } from "@/lib/day-index";
import { rootLabel } from "@/lib/gherq/game";
import { getGherqPuzzle } from "@/lib/gherq/puzzles";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { KEYS, readJSON, writeJSON } from "@/lib/storage";
import { NEW_DAY_EVENT, gamesToday, type Progress } from "@/lib/today";
import { DoneBadge, playButton } from "./HomeClient";
import { TickIcon } from "./Icons";

/**
 * Each game's painted rail, like the top rail of a gallarija, in a colour the game already uses:
 * Għerq's soil (its root tiles), Kelma's green (a right letter), Sellum's Grotto blue, Fil's luzzu red.
 */
export const RAIL: Record<GameKey, string> = { gherq: "border-t-soil", kelma: "border-t-tile-correct", sellum: "border-t-sea", fil: "border-t-luzzu" };
/** Each game's dot in its rail colour: an outline, filled while its card is showing. */
const DOT: Record<GameKey, { on: string; off: string }> = {
  gherq: { on: "border-soil bg-soil", off: "border-soil bg-transparent" },
  kelma: { on: "border-tile-correct bg-tile-correct", off: "border-tile-correct bg-transparent" },
  sellum: { on: "border-sea bg-sea", off: "border-sea bg-transparent" },
  fil: { on: "border-luzzu bg-luzzu", off: "border-luzzu bg-transparent" },
};

/** Sellum's slide mark: three tiny rows of tiles, one letter changing each row, the last one green. */
export function MiniLadder() {
  const rows = ["KELMA", "KALMA", "PALMA"];
  return (
    <div aria-hidden className="mx-auto grid gap-[3px]">
      {rows.map((w, r) => (
        <div key={w} className="flex justify-center gap-[3px]">
          {Array.from(w).map((l, i) => {
            const changed = r > 0 && l !== rows[r - 1][i];
            const last = r === rows.length - 1;
            return (
              <span
                key={i}
                style={{ "--d": `${r * 260 + (last ? i * 60 : 0)}ms` } as CSSProperties}
                className={`${changed || last ? "mini-flip " : ""}flex size-[15px] items-center justify-center rounded-[2px] border text-[9px] font-bold leading-none ${
                  r === rows.length - 1 ? "border-tile-correct bg-tile-correct text-tile-correct-fg" : changed ? "border-ink bg-limestone-50 text-ink" : "border-ink-soft/60 bg-limestone-50 text-ink"
                }`}
              >
                {l}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Għerq's slide mark: three words from one root, the root's letters picked out in soil brown. */
export function MiniFamily() {
  const root = new Set(["K", "T", "B"]);
  const rows = ["KITEB", "KTIEB", "KITBA"];
  return (
    <div aria-hidden className="mx-auto grid gap-[3px]">
      {rows.map((w, r) => (
        <div key={w} className="flex justify-center gap-[3px]">
          {Array.from(w).map((l, i) => (
            <span
              key={i}
              style={{ "--d": `${r * 220 + i * 50}ms` } as CSSProperties}
              className={`${root.has(l) ? "mini-flip " : ""}flex size-[15px] items-center justify-center rounded-[2px] border text-[9px] font-bold leading-none ${
                root.has(l) ? "border-soil bg-soil text-limestone-50" : "border-ink-soft/60 bg-limestone-50 text-ink"
              }`}
            >
              {l}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Fil's slide mark: a corner of a board, four family words found in green. */
export function MiniThread() {
  const rows = ["NANNUZ", "OMMAJI", "TIFELK"];
  // found tiles: NANNU, ZIJA (Z, then down and back: I, J, A), OMM and TIFEL; the K is still to find
  const found = new Set([0, 1, 2, 3, 4, 5, 11, 10, 9, 6, 7, 8, 12, 13, 14, 15, 16]);
  return (
    <div aria-hidden className="mx-auto grid gap-[3px]">
      {rows.map((w, r) => (
        <div key={w} className="flex justify-center gap-[3px]">
          {Array.from(w).map((l, k) => {
            const i = r * 6 + k;
            const fill = found.has(i) ? "border-tile-correct bg-tile-correct text-tile-correct-fg" : "border-ink-soft/60 bg-limestone-50 text-ink";
            return (
              <span
                key={k}
                style={{ "--d": `${r * 200 + k * 50}ms` } as CSSProperties}
                className={`${found.has(i) ? "mini-flip " : ""}flex size-[15px] items-center justify-center rounded-full border text-[9px] font-bold leading-none ${fill}`}
              >
                {l}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Kelma's slide mark: two guesses scored against KELMA, then the solved row. */
export function MiniBoard() {
  const answer = "KELMA";
  const rows = ["BAĦAR", "KALMA", "KELMA"];
  const fill = { correct: "border-tile-correct bg-tile-correct text-tile-correct-fg", present: "border-tile-present bg-tile-present text-tile-present-fg", absent: "border-tile-absent bg-tile-absent text-tile-absent-fg" };
  const score = (w: string) => Array.from(w).map((l, i) => (l === answer[i] ? "correct" : answer.includes(l) ? "present" : "absent") as keyof typeof fill);
  return (
    <div aria-hidden className="mx-auto grid gap-[3px]">
      {rows.map((w, r) => (
        <div key={w} className="flex justify-center gap-[3px]">
          {score(w).map((c, i) => (
            <span key={i} style={{ "--d": `${r * 300 + i * 60}ms` } as CSSProperties} className={`mini-flip flex size-[15px] items-center justify-center rounded-[2px] border text-[9px] font-bold leading-none ${fill[c]}`}>
              {Array.from(w)[i]}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Each slide's picture sits in the same box, so taglines and buttons line up across slides. */
const Mark = ({ children, play }: { children: ReactNode; play?: boolean }) => (
  <div className="flex h-[51px] items-center justify-center [perspective:200px]" data-play={play || undefined}>
    {children}
  </div>
);

/** A half-filled mark: today's game started but not finished (Għerq with at least one star). */
export const HalfMark = () => (
  <svg viewBox="0 0 16 16" className="size-4 text-ink" aria-hidden focusable="false">
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
    <path d="M8 2a6 6 0 0 0 0 12Z" fill="currentColor" />
  </svg>
);

const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <svg viewBox="0 0 24 24" className="size-6" aria-hidden fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="square">
    <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);

/**
 * Today's games on the home page, under the dictionary: one slide per game, Kelma in the middle. Discovery cues: neighbouring slides peek in on both
 * sides, labelled dots with done (and Għerq's started) marks, arrows on desktop, a counter and a
 * one-time nudge on the first visit. Native scroll-snap for swiping; no auto-rotation, ever.
 */
export function GameCarousel({ lang }: { lang: Lang }) {
  const d = t(lang);
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(1);
  const [progress, setProgress] = useState<Record<GameKey, Progress>>({ gherq: "none", kelma: "none", sellum: "none", fil: "none" });
  const [gherqPreview, setGherqPreview] = useState<string | null>(null);
  const reduced = useRef(true);
  // Each card's tile picture plays its game once per visit (see .mini-flip in globals.css).
  const [played, setPlayed] = useState<Record<GameKey, boolean>>({ gherq: false, kelma: false, sellum: false, fil: false });
  const [ready, setReady] = useState(false);
  const allShowing = useRef(false);
  const play = useCallback((g: GameKey) => setPlayed((p) => (p[g] ? p : { ...p, [g]: true })), []);

  const go = useCallback((i: number, instant = false) => {
    const el = track.current;
    const slide = slides.current[i];
    if (!el || !slide) return;
    el.scrollTo({ left: slide.offsetLeft - (el.clientWidth - slide.offsetWidth) / 2, behavior: instant || reduced.current ? "auto" : "smooth" });
  }, []);

  // After mount: today's progress, the default slide and Għerq's preview.
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gPuzzle = getGherqPuzzle(gherqDayIndex());
    const state = gamesToday();
    setProgress(state);
    // Today's root is previewed only once the player has been to Għerq.
    if (gPuzzle && readJSON<boolean>(KEYS.gherqVisited)) setGherqPreview(rootLabel(gPuzzle.root));
    const start = defaultSlide(GAMES.map((g) => state[g] === "done"));
    setActive(start);
    // Layout already exists here, so scroll now; the frame callback is a backup for late layout
    // (and browsers skip animation frames in hidden tabs, so it can't be the only call).
    go(start, true);
    requestAnimationFrame(() => go(start, true));

    // The games are below the dictionary, so nothing plays or nudges until they are on screen.
    // On wide screens all four show at once: no nudge needed.
    allShowing.current = window.matchMedia("(min-width: 1024px)").matches;
    let nudge = 0;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        setReady(true);
        if (readJSON<boolean>(KEYS.seenCarousel) || allShowing.current) return;
        writeJSON(KEYS.seenCarousel, true);
        if (reduced.current || start === GAMES.length - 1) return;
        nudge = window.setTimeout(() => {
          rail.current?.animate(
            [{ transform: "translateX(0)" }, { transform: "translateX(-40px)" }, { transform: "translateX(0)" }],
            { duration: 700, easing: "cubic-bezier(0.45, 0, 0.2, 1)" },
          );
        }, 1500);
      },
      { threshold: 0.5 },
    );
    seen.observe(section.current!);
    return () => {
      seen.disconnect();
      window.clearTimeout(nudge);
    };
  }, [go]);

  useEffect(() => {
    const refresh = () => setProgress(gamesToday());
    window.addEventListener(NEW_DAY_EVENT, refresh);
    return () => window.removeEventListener(NEW_DAY_EVENT, refresh);
  }, []);

  // Phones and tablets: the card in view plays. Wide screens show all four, so cards play on
  // hover or focus instead (below) and nothing moves by itself on load.
  useEffect(() => {
    if (ready && !allShowing.current) play(GAMES[active]);
  }, [active, play, ready]);

  // Which slide is showing: the one whose centre is nearest the viewport's centre.
  const onScroll = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    slides.current.forEach((s, i) => {
      if (!s) return;
      const dist = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    setActive(best);
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const next = e.key === "ArrowLeft" ? active - 1 : active + 1;
    if (next < 0 || next >= GAMES.length) return;
    e.preventDefault();
    setActive(next);
    go(next);
  };

  const doneTick = (g: GameKey) => progress[g] === "done" && <DoneBadge label={d.doneToday} />;

  const content: Record<GameKey, ReactNode> = {
    gherq: (
      <>
        <Mark play={played.gherq}>
          <MiniFamily />
        </Mark>
        <p className="mt-1 text-balance text-center text-base font-medium leading-snug">{d.gherqTagline}</p>
        {gherqPreview && <p className="mt-1 text-center text-sm font-bold">{d.gherqTodayRoot(gherqPreview)}</p>}
        <div className="mt-auto pt-3">
          <Link href={href("gherq", lang)} className={`${playButton.gherq} w-full`}>
            <span className="button-caps text-[clamp(0.95rem,4.8vw,1.125rem)] leading-none">{d.sellumPlay}</span>
            {doneTick("gherq")}
          </Link>
        </div>
      </>
    ),
    kelma: (
      <>
        <Mark play={played.kelma}>
          <MiniBoard />
        </Mark>
        <p className="mt-1 text-balance text-center text-base font-medium leading-snug">{d.tagline}</p>
        <div className="mt-auto pt-3">
          <Link href={href("kelma", lang)} className={`${playButton.kelma} w-full`}>
            <span className="button-caps text-[clamp(0.95rem,4.8vw,1.125rem)] leading-none">{d.sellumPlay}</span>
            {doneTick("kelma")}
          </Link>
        </div>
      </>
    ),
    sellum: (
      <>
        <Mark play={played.sellum}>
          <MiniLadder />
        </Mark>
        <p className="mt-1 text-balance text-center text-base font-medium leading-snug">{d.sellumTagline}</p>
        <div className="mt-auto pt-3">
          <Link href={href("sellum", lang)} className={`${playButton.sellum} w-full`}>
            <span className="button-caps text-[clamp(0.95rem,4.8vw,1.125rem)] leading-none">{d.sellumPlay}</span>
            {doneTick("sellum")}
          </Link>
        </div>
      </>
    ),
    fil: (
      <>
        <Mark play={played.fil}>
          <MiniThread />
        </Mark>
        <p className="mt-1 text-balance text-center text-base font-medium leading-snug">{d.filTagline}</p>
        <div className="mt-auto pt-3">
          <Link href={href("fil", lang)} className={`${playButton.fil} w-full`}>
            <span className="button-caps text-[clamp(0.95rem,4.8vw,1.125rem)] leading-none">{d.sellumPlay}</span>
            {doneTick("fil")}
          </Link>
        </div>
      </>
    ),
  };

  return (
    <section
      ref={section}
      aria-roledescription="carousel"
      aria-labelledby="home-games"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="relative z-10 mx-auto w-full max-w-[64rem] outline-offset-4 lg:max-w-[76rem]"
    >
      <h2 id="home-games" className="display-caps mb-1 text-center text-lg leading-none sm:mb-2 sm:text-2xl">
        {d.homeGames}
      </h2>
      <div className="relative">
        {/* Arrows: tablet widths only (phones swipe; wide screens show every game), hidden at each end. */}
        {active > 0 && (
          <button
            type="button"
            aria-label={d.prevGame}
            onClick={() => go(active - 1)}
            className="btn-block absolute left-3 top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-tile border-2 border-ink bg-limestone-50 text-ink hover:bg-limestone-200 md:inline-flex lg:hidden"
          >
            <Chevron dir="left" />
          </button>
        )}
        {active < GAMES.length - 1 && (
          <button
            type="button"
            aria-label={d.nextGame}
            onClick={() => go(active + 1)}
            className="btn-block absolute right-3 top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-tile border-2 border-ink bg-limestone-50 text-ink hover:bg-limestone-200 md:inline-flex lg:hidden"
          >
            <Chevron dir="right" />
          </button>
        )}
        <div
          ref={track}
          onScroll={onScroll}
          className="snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:[mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)] lg:overflow-visible lg:[mask-image:none] [&::-webkit-scrollbar]:hidden"
        >
          {/* Centred slides, so both neighbours peek in at the sides (fading out under the arrows on
              tablets); on wide screens, one row of four. */}
          <div ref={rail} className="flex w-max gap-3 px-[calc(50vw-min(38vw,10.5rem))] py-2 md:px-[calc(50vw-13rem)] lg:grid lg:w-full lg:grid-cols-4 lg:gap-4 lg:px-4">
            {GAMES.map((g, i) => (
              <div
                key={g}
                ref={(el) => {
                  slides.current[i] = el;
                }}
                onPointerEnter={() => play(g)}
                onFocus={() => play(g)}
                role="group"
                aria-roledescription="slide"
                aria-label={d.gameOf(i + 1, GAMES.length, d.wordGames[g])}
                className={`stone relative flex w-[min(76vw,21rem)] shrink-0 snap-center flex-col rounded-tile border-2 border-t-[6px] border-ink/60 bg-limestone-50 px-3 shadow-block pb-4 pt-3 sm:px-4 md:w-[26rem] lg:w-auto ${RAIL[g]}`}
              >
                <h3 className="display-caps mb-1.5 text-center text-lg leading-none text-ink">{d.wordGames[g]}</h3>
                {content[g]}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Labelled dots (names on every screen, so all four games are named), done and started marks.
          The slides themselves still announce "game 2 of 3" to screen readers. */}
      <div className="mt-1 flex items-center justify-center gap-1 lg:hidden">
        {GAMES.map((g, i) => (
          <button
            key={g}
            type="button"
            onClick={() => go(i)}
            aria-label={`${d.wordGames[g]}${progress[g] === "done" ? `, ${d.doneToday}` : progress[g] === "partial" ? `, ${d.startedToday}` : ""}`}
            aria-current={i === active ? "true" : undefined}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-tile px-2 text-sm font-semibold text-ink-soft hover:text-ink"
          >
            <span aria-hidden className={`size-3 rounded-full border-2 ${i === active ? DOT[g].on : DOT[g].off}`} />
            <span aria-hidden className={i === active ? "text-ink" : undefined}>
              {d.wordGames[g]}
            </span>
            {progress[g] === "done" && <TickIcon className="size-4 text-ink" />}
            {progress[g] === "partial" && <HalfMark />}
          </button>
        ))}
      </div>
    </section>
  );
}
