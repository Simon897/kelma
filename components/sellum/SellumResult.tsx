"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { sellumWord, type LinkNumbers, type SellumGloss } from "@/lib/game-links";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import type { SellumState } from "@/lib/sellum/game";
import { displaySellumStreak, type SellumStats } from "@/lib/sellum/stats";
import type { SellumPuzzle } from "@/lib/sellum/validate";
import { Countdown } from "../Countdown";
import { PlayNext } from "../PlayNext";
import { ArrowIcon } from "../Icons";
import { WordLink, linkedWord } from "../WordLink";

type Glosses = { glosses: Record<string, SellumGloss>; numbers: LinkNumbers };

/** The glosses (~450 KB), with the word-page numbers (~4 KB), load only once the panel is shown, as their own chunks. */
function useGlosses(enabled: boolean) {
  const [map, setMap] = useState<Glosses | null>(null);
  useEffect(() => {
    if (!enabled || map) return;
    let live = true;
    Promise.all([import("@/data/sellum/glosses.json"), import("@/data/game-links/sellum.json")]).then(
      ([g, n]) => live && setMap({ glosses: (g.default ?? g) as Record<string, SellumGloss>, numbers: (n.default ?? n) as LinkNumbers }),
    );
    return () => {
      live = false;
    };
  }, [enabled, map]);
  return map;
}

function WordList({ words, glosses, d }: { words: string[]; glosses: Glosses | null; d: ReturnType<typeof t> }) {
  return (
    <ol className="-mx-1.5">
      {words.map((w, i) => {
        const g = glosses?.glosses[w];
        const text = !g ? "" : typeof g === "string" ? g : `${d.formOf(g.lemma)}: ${g.gloss}`;
        // A form (KOTBA) links to its headword's page (ktieb). Links wait for the meanings, which say which.
        const link = glosses ? sellumWord(w, g, glosses.numbers) : null;
        return (
          <li key={`${w}-${i}`}>
            <WordLink to={link} className="grid grid-cols-[4.6rem_1fr] content-center items-baseline gap-2 px-1.5 py-1">
              <span lang="mt" className={`font-bold tracking-wide ${link ? linkedWord : ""}`}>
                {w}
              </span>
              <span className="text-sm leading-snug text-ink-soft">{text}</span>
            </WordLink>
          </li>
        );
      })}
    </ol>
  );
}

export function SellumResult({
  lang,
  puzzle,
  state,
  ladder,
  altRoute,
  stats,
  day,
  finished,
  newDay,
  onElapsed,
  shareButton,
}: {
  lang: Lang;
  puzzle: SellumPuzzle;
  state: SellumState;
  ladder: string[];
  altRoute: string[] | null;
  stats: SellumStats;
  day: number;
  finished: boolean;
  newDay: boolean;
  onElapsed: () => void;
  shareButton: ReactNode;
}) {
  const d = t(lang);
  const glosses = useGlosses(finished);
  const won = state.status === "won";
  const winPct = stats.played ? Math.round((stats.won / stats.played) * 100) : 0;
  const maxBucket = Math.max(1, ...stats.lives);
  const bucketLabels = ["3", "2", "1", d.livesLost];

  return (
    <div className="space-y-5">
      {finished && (
        <section className="stone rounded-tile border-2 border-ink bg-limestone-100 px-4 py-3 shadow-block-sm">
          {won ? (
            <h3 className="mb-2 text-sm font-bold text-ink-soft">{d.yourLadder}</h3>
          ) : (
            <h3 className="sr-only">{d.sellumLost}</h3>
          )}
          <WordList words={won ? ladder : puzzle.example} glosses={glosses} d={d} />
          <p className="mt-3 border-t border-limestone-300 pt-2 font-bold">{d.routesCount(puzzle.routes)}</p>
          {won && altRoute && (
            <div className="mt-2">
              <h3 className="mb-1.5 text-sm font-bold text-ink-soft">{d.otherRoute}</h3>
              <WordList words={altRoute} glosses={glosses} d={d} />
            </div>
          )}
        </section>
      )}

      <div>
        {finished && <h3 className="mb-2 text-sm font-bold">{d.statsFor("Sellum")}</h3>}
        {stats.played === 0 ? (
          <div className="rounded-tile border-2 border-dashed border-limestone-400 px-4 py-5 text-center">
            <p className="font-bold">{d.emptyStats}</p>
            <p className="mt-1 text-sm text-ink-soft">{d.emptyStatsBody}</p>
          </div>
        ) : (
          <>
            <dl className="grid grid-cols-4 gap-2 text-center">
              {(
                [
                  [d.played, stats.played],
                  [d.winPct, winPct],
                  [d.streak, displaySellumStreak(stats, day)],
                  [d.maxStreak, stats.maxStreak],
                ] as [string, number][]
              ).map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dt className="text-xs leading-tight text-ink-soft">{label}</dt>
                  <dd className="text-3xl font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <h4 className="mb-2 mt-5 text-sm font-bold">{d.livesDist}</h4>
            <ol className="space-y-1">
              {stats.lives.map((n, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-10 font-bold">{bucketLabels[i]}</span>
                  <span className="flex-1">
                    <span
                      className={`flex h-6 min-w-7 items-center justify-end rounded-tile px-2 font-bold tabular-nums ${
                        i < 3 ? "bg-tile-correct text-tile-correct-fg" : "bg-tile-absent text-tile-absent-fg"
                      }`}
                      style={{ width: `${Math.max(8, (n / maxBucket) * 100)}%` }}
                    >
                      {n}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      {finished && (
        <>
          <div className="flex items-center justify-between gap-3 border-t-2 border-limestone-300 pt-4">
            <div>
              <p className="text-xs font-semibold text-ink-soft">{newDay ? d.newWordReady : d.nextWordIn}</p>
              {newDay ? (
                <button type="button" onClick={() => window.location.reload()} className="mt-1 font-bold text-sea-deep underline underline-offset-2">
                  {d.playNew}
                </button>
              ) : (
                <Countdown onElapsed={onElapsed} className="text-2xl font-bold" />
              )}
            </div>
            {shareButton}
          </div>
          <PlayNext lang={lang} current="sellum" />
        </>
      )}
    </div>
  );
}
