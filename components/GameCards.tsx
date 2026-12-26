"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { GAMES, type GameKey } from "@/lib/carousel";
import { gherqDayIndex } from "@/lib/day-index";
import { rootLabel } from "@/lib/gherq/game";
import { getGherqPuzzle } from "@/lib/gherq/puzzles";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { KEYS, readJSON } from "@/lib/storage";
import { NEW_DAY_EVENT, gamesToday, type Progress } from "@/lib/today";
import { DoneBadge, playButton } from "./HomeClient";

/**
 * Each game's painted rail, like the top rail of a gallarija, in a colour the game already uses:
 * Għerq's soil (its root tiles), Kelma's green (a right letter), Sellum's Grotto blue, Fil's luzzu red.
 */
export const RAIL: Record<GameKey, string> = { gherq: "border-t-soil", kelma: "border-t-tile-correct", sellum: "border-t-sea", fil: "border-t-luzzu" };

/** Sellum's mark: three tiny rows of tiles, one letter changing each row, the last one green. */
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

/** Għerq's mark: three words from one root, the root's letters picked out in soil brown. */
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

/** Fil's mark: a corner of a board, four family words found in green. */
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

/** Kelma's mark: two guesses scored against KELMA, then the solved row. */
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

/** Each card's picture sits in the same box, so taglines and buttons line up across cards. */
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

/**
 * Today's games on a laptop, under the dictionary: the four cards side by side. Phones and tablets show GameTiles
 * instead. A card's tile picture plays its game once per visit, on hover or focus (see .mini-flip in globals.css).
 */
export function GameCards({ lang }: { lang: Lang }) {
  const d = t(lang);
  const [progress, setProgress] = useState<Record<GameKey, Progress>>({ gherq: "none", kelma: "none", sellum: "none", fil: "none" });
  const [gherqPreview, setGherqPreview] = useState<string | null>(null);
  const [played, setPlayed] = useState<Record<GameKey, boolean>>({ gherq: false, kelma: false, sellum: false, fil: false });
  const play = (g: GameKey) => setPlayed((p) => (p[g] ? p : { ...p, [g]: true }));

  useEffect(() => {
    const refresh = () => setProgress(gamesToday());
    refresh();
    // Today's root is previewed only once the player has been to Għerq.
    const gPuzzle = getGherqPuzzle(gherqDayIndex());
    if (gPuzzle && readJSON<boolean>(KEYS.gherqVisited)) setGherqPreview(rootLabel(gPuzzle.root));
    window.addEventListener(NEW_DAY_EVENT, refresh);
    return () => window.removeEventListener(NEW_DAY_EVENT, refresh);
  }, []);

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
    <section aria-labelledby="home-games" className="relative z-10 mx-auto hidden w-full max-w-[76rem] lg:block">
      <h2 id="home-games" className="display-caps mb-2 text-center text-2xl leading-none">
        {d.homeGames}
      </h2>
      <div className="grid grid-cols-4 gap-4 px-4 py-2">
        {GAMES.map((g) => (
          <div
            key={g}
            onPointerEnter={() => play(g)}
            onFocus={() => play(g)}
            className={`stone relative flex flex-col rounded-tile border-2 border-t-[6px] border-ink/60 bg-limestone-50 px-4 pb-4 pt-3 shadow-block ${RAIL[g]}`}
          >
            <h3 className="display-caps mb-1.5 text-center text-lg leading-none text-ink">{d.wordGames[g]}</h3>
            {content[g]}
          </div>
        ))}
      </div>
    </section>
  );
}
