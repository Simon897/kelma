"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { GAMES, type GameKey } from "@/lib/carousel";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { NEW_DAY_EVENT, gamesToday, type Progress } from "@/lib/today";
import { HalfMark, MiniBoard, MiniFamily, MiniLadder, MiniThread, RAIL } from "./GameCarousel";
import { TickIcon } from "./Icons";

const MARK: Record<GameKey, ReactNode> = { gherq: <MiniFamily />, kelma: <MiniBoard />, sellum: <MiniLadder />, fil: <MiniThread /> };

/** Today's games on phones and tablets: all four in view at once, each tile one link. Laptops keep the four cards. */
export function GameTiles({ lang }: { lang: Lang }) {
  const d = t(lang);
  const [progress, setProgress] = useState<Partial<Record<GameKey, Progress>>>({});
  useEffect(() => {
    const refresh = () => setProgress(gamesToday());
    refresh();
    window.addEventListener(NEW_DAY_EVENT, refresh);
    return () => window.removeEventListener(NEW_DAY_EVENT, refresh);
  }, []);
  return (
    <section aria-labelledby="home-tiles" className="mx-auto w-full max-w-[44rem] px-4 lg:hidden">
      <h2 id="home-tiles" className="display-caps mb-3 text-center text-lg leading-none sm:text-2xl">
        {d.homeGames}
      </h2>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {GAMES.map((g) => (
          <li key={g}>
            <Link href={href(g, lang)} className={`stone relative flex flex-col items-center gap-2.5 rounded-tile border-2 border-t-[6px] border-ink/60 bg-limestone-50 pb-3.5 pt-3 text-ink shadow-block hover:bg-limestone-200 ${RAIL[g]}`}>
              <span className="display-caps flex h-5 items-center gap-1.5 text-lg leading-none">
                {d.wordGames[g]}
                {progress[g] === "done" && <TickIcon className="size-5" />}
                {progress[g] === "partial" && <HalfMark />}
              </span>
              {MARK[g]}
              {(progress[g] === "done" || progress[g] === "partial") && <span className="sr-only">{progress[g] === "done" ? d.doneToday : d.startedToday}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
