"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GAMES, type GameKey } from "@/lib/carousel";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { NEW_DAY_EVENT, gamesToday } from "@/lib/today";
import { DoneForToday } from "./DoneForToday";
import { ArrowIcon } from "./Icons";

/** The games' names, the same in both languages. */
export const GAME_NAME: Record<GameKey, string> = { gherq: "Għerq", kelma: "Kelma", sellum: "Sellum", fil: "Kobba" };

/**
 * On a game's result: a link to every other game not finished today (started ones included), in the
 * home carousel's order; once all are finished, the "done for today" line with the countdown instead.
 * Reads today's progress after mount (it lives in localStorage), so nothing shows before then.
 */
export function PlayNext({ lang, current }: { lang: Lang; current: GameKey }) {
  const d = t(lang);
  const [left, setLeft] = useState<GameKey[] | null>(null);
  useEffect(() => {
    const check = () => {
      const p = gamesToday();
      setLeft(GAMES.filter((g) => g !== current && p[g] !== "done"));
    };
    check();
    window.addEventListener(NEW_DAY_EVENT, check);
    return () => window.removeEventListener(NEW_DAY_EVENT, check);
  }, [current]);

  if (!left) return null;
  if (!left.length) return <DoneForToday lang={lang} />;
  return (
    <div className="grid gap-2">
      {left.map((g) => (
        <Link
          key={g}
          href={href(g, lang)}
          className="flex min-h-11 items-center justify-between rounded-tile border-2 border-ink px-4 py-2 font-bold hover:bg-limestone-200"
        >
          {d.playGame(GAME_NAME[g])}
          <ArrowIcon className="size-5" />
        </Link>
      ))}
    </div>
  );
}
