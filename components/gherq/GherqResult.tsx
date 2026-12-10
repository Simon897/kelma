"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  averageStars,
  bonusWords,
  byLengthThenAlpha,
  coreFound,
  coreWords,
  displayGherqStreak,
  isBonus,
  type GherqPuzzle,
  type GherqStats,
  type GherqWord,
} from "@/lib/gherq/game";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { Countdown } from "../Countdown";
import { ArrowIcon } from "../Icons";
import { CarobScene } from "./Art";
import type { CatPose } from "./Cat";
import { PodIcon, Pods, PointsBadge, RootTiles, Stars } from "./Parts";

const POS_ORDER = ["VERB", "NOUN", "ADJ"];

export function GherqResult({
  open,
  catState,
  lang,
  puzzle,
  found,
  stars,
  earned,
  total,
  stats,
  day,
  finished,
  hideUnfoundBonus = false,
  newDay,
  onElapsed,
  onGiveUp,
  onContinue,
  shareButton,
}: {
  /** The panel is showing: the tree's finale plays each time it opens. */
  open: boolean;
  catState: CatPose;
  lang: Lang;
  puzzle: GherqPuzzle;
  found: ReadonlySet<string>;
  stars: number;
  earned: number;
  total: number;
  stats: GherqStats;
  day: number;
  finished: boolean;
  /** The bonus round is on: bonus words not found yet stay hidden. */
  hideUnfoundBonus?: boolean;
  newDay: boolean;
  onElapsed: () => void;
  onGiveUp: () => void;
  /** Closes the panel to carry on with the bonus round. */
  onContinue?: () => void;
  shareButton: ReactNode;
}) {
  const d = t(lang);
  const [confirm, setConfirm] = useState(false);
  const bonusAll = bonusWords(puzzle);
  const bonusLeft = bonusAll.filter((w) => !found.has(w.word)).length;
  const posLabel: Record<string, string> = { VERB: d.posVerb, NOUN: d.posNoun, ADJ: d.posAdj };
  const sorted = (ws: GherqWord[]) => [...ws].sort((a, b) => byLengthThenAlpha(a.word, b.word));
  const groups = [
    ...POS_ORDER.map((pos) => ({ key: pos, title: posLabel[pos], bonus: false, words: sorted(puzzle.words.filter((w) => w.pos === pos && !isBonus(w))) })),
    // Bonus words last: the found ones first, the rest muted (never "missed", since no star needs them).
    // During the bonus round the rest stay hidden behind a count (since 2026-12-10).
    {
      key: "bonus",
      title: d.bonusTitle,
      bonus: true,
      words: [...sorted(puzzle.words.filter((w) => isBonus(w) && found.has(w.word))), ...(hideUnfoundBonus ? [] : sorted(puzzle.words.filter((w) => isBonus(w) && !found.has(w.word))))],
    },
  ].filter((g) => g.words.length || (g.bonus && hideUnfoundBonus && bonusLeft > 0));
  const maxBucket = Math.max(1, ...stats.stars);

  return (
    <div className="space-y-5">
      {finished && open && (
        <CarobScene
          variant="result"
          coreFound={coreFound(puzzle, found)}
          coreTotal={coreWords(puzzle).length}
          bonus={bonusWords(puzzle).filter((w) => found.has(w.word)).length}
          catState={catState}
          root={puzzle.root}
        />
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Stars stars={stars} d={d} />
          <Pods found={bonusAll.length - bonusLeft} total={bonusAll.length} d={d} />
        </div>
        <p className="text-sm font-semibold">{d.pointsOf(earned, total)}</p>
      </div>

      {hideUnfoundBonus && bonusLeft > 0 && onContinue && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-ink-soft">{d.bonusCluesTitle(bonusAll.length - bonusLeft, bonusAll.length)}</p>
          <button
            type="button"
            onClick={onContinue}
            className="btn-block inline-flex h-12 shrink-0 items-center gap-2 rounded-tile bg-sea px-5 font-bold text-limestone-50 hover:bg-sea-deep"
          >
            {d.keepPlaying}
            <ArrowIcon className="size-5" />
          </button>
        </div>
      )}

      {finished && (
        <section className="stone rounded-tile border-2 border-ink bg-limestone-100 px-4 py-3 shadow-block-sm">
          <RootTiles root={puzzle.root} size="sm" />
          {groups.map((g) => (
            <div key={g.key} className="mt-3">
              <h3 className="mb-1 text-sm font-bold text-ink-soft">{g.title}</h3>
              <ul className="space-y-1.5">
                {g.words.map((w) => {
                  const got = found.has(w.word);
                  const missed = !got && !g.bonus;
                  return (
                    <li key={w.word} className={`flex items-start justify-between gap-2 ${got ? "" : "text-ink-soft"}`}>
                      <span className="min-w-0">
                        <span
                          lang="mt"
                          className={`font-bold tracking-wide ${got ? "text-ink" : missed ? "text-ink-soft line-through decoration-1" : "text-ink-soft"}`}
                        >
                          {w.word}
                        </span>
                        {missed && <span className="ml-1.5 rounded-tile border border-ink-soft px-1 text-xs font-semibold">{d.missed}</span>}
                        <span className="block text-sm leading-snug">{w.gloss}</span>
                      </span>
                      {g.bonus ? <PodIcon filled={got} /> : <PointsBadge points={w.points} d={d} muted={!got} />}
                    </li>
                  );
                })}
              </ul>
              {g.bonus && hideUnfoundBonus && bonusLeft > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="text-sm leading-snug text-ink-soft">{d.bonusLeft(bonusLeft)}</p>
                  <button
                    type="button"
                    onClick={onGiveUp}
                    className="inline-flex min-h-11 items-center text-sm font-bold text-sea-deep underline underline-offset-2"
                  >
                    {d.showBonus}
                  </button>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <div>
        <h3 className="mb-2 text-sm font-bold">{d.statsFor("Għerq")}</h3>
        {stats.played === 0 ? (
          <div className="rounded-tile border-2 border-dashed border-limestone-400 px-4 py-5 text-center">
            <p className="font-bold">{d.emptyStats}</p>
            <p className="mt-1 text-sm text-ink-soft">{d.gherqEmptyStatsBody}</p>
          </div>
        ) : (
          <>
            <dl className="grid grid-cols-4 gap-2 text-center">
              {(
                [
                  [d.played, String(stats.played)],
                  [d.streak, String(displayGherqStreak(stats, day))],
                  [d.maxStreak, String(stats.maxStreak)],
                  [d.avgStars, averageStars(stats).toFixed(1)],
                ] as [string, string][]
              ).map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dt className="text-xs leading-tight text-ink-soft">{label}</dt>
                  <dd className="text-3xl font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
            <h4 className="mb-2 mt-5 text-sm font-bold">{d.starsDist}</h4>
            <ol className="space-y-1">
              {stats.stars.map((n, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-7 shrink-0 whitespace-nowrap font-bold" aria-label={d.starsOf(i + 1)}>
                    <span aria-hidden>{`${i + 1}★`}</span>
                  </span>
                  <span className="flex-1">
                    <span
                      className="flex h-6 min-w-7 items-center justify-end rounded-tile bg-tile-absent px-2 font-bold tabular-nums text-tile-absent-fg"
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

      {finished ? (
        <>
          <div className="flex items-center justify-between gap-3 border-t-2 border-limestone-300 pt-4">
            <div>
              <p className="text-xs font-semibold text-ink-soft">{newDay ? d.gherqNewRootReady : d.nextRootIn}</p>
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
          <div className="grid gap-2">
            <Link
              href={href("kelma", lang)}
              className="flex min-h-11 items-center justify-between rounded-tile border-2 border-ink px-4 py-2 font-bold hover:bg-limestone-200"
            >
              {d.playKelma}
              <ArrowIcon className="size-5" />
            </Link>
            <Link
              href={href("sellum", lang)}
              className="flex min-h-11 items-center justify-between rounded-tile border-2 border-ink px-4 py-2 font-bold hover:bg-limestone-200"
            >
              {d.playSellum}
              <ArrowIcon className="size-5" />
            </Link>
          </div>
        </>
      ) : (
        <div className="border-t-2 border-limestone-300 pt-4">
          {confirm ? (
            <div className="space-y-3">
              <p className="text-sm">{d.giveUpConfirm}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onGiveUp}
                  className="btn-block inline-flex min-h-11 items-center rounded-tile border-2 border-ink bg-ink px-4 font-bold text-limestone-50"
                >
                  {d.giveUpYes}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirm(false)}
                  className="inline-flex min-h-11 items-center rounded-tile border-2 border-ink px-4 font-bold hover:bg-limestone-200"
                >
                  {d.cancel}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirm(true)}
              className="inline-flex min-h-11 items-center rounded-tile border-2 border-ink px-4 font-bold hover:bg-limestone-200"
            >
              {d.giveUp}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
