"use client";

import { t, type Lang } from "@/lib/i18n";
import { EXAMPLE_LADDER } from "@/lib/sellum/example";
import { tilesOf } from "@/lib/sellum/graph";
import { FILL, StateMark } from "../Tile";
import { LadderBoard } from "./LadderBoard";

/** A finished ladder for the how-to-play page, drawn with the real board. */
export function ExampleLadder({ lang }: { lang: Lang }) {
  const [start, a, b, c, target] = EXAMPLE_LADDER;
  return (
    <div role="img" aria-label={EXAMPLE_LADDER.join(", ")} className="mx-auto h-[340px] max-w-[300px]">
      <div aria-hidden className="pointer-events-none flex h-full">
        <LadderBoard
          start={start}
          target={target}
          rows={[
            { kind: "locked", word: a },
            { kind: "locked", word: b },
            { kind: "locked", word: c },
          ]}
          flip={null}
          shakeKey={0}
          celebrate
          d={t(lang)}
        />
      </div>
    </div>
  );
}

/** The same ladder, small, for the game's own help: one word turning into the next, with the letter that changed held up. */
export function SmallLadder({ caption }: { caption: string }) {
  const words = EXAMPLE_LADDER.map(tilesOf);
  const target = words[words.length - 1];
  return (
    <figure className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <div role="img" aria-label={EXAMPLE_LADDER.join(", ")} lang="mt" className="grid gap-[5px]">
        {words.map((w, r) => (
          <div key={r} aria-hidden className="flex gap-[4px]">
            {w.map((l, i) => (
              <span
                key={i}
                className={`relative flex size-[32px] items-center justify-center rounded-tile border-2 text-base font-bold leading-none ${FILL[l === target[i] ? "correct" : "tbd"]} ${
                  r > 0 && words[r - 1][i] !== l ? "outline-2 outline-offset-1 outline-ink" : ""
                }`}
              >
                {l}
                {l === target[i] && <StateMark state="correct" small />}
              </span>
            ))}
          </div>
        ))}
      </div>
      <figcaption className="min-w-[9rem] flex-1 text-sm text-ink-soft">{caption}</figcaption>
    </figure>
  );
}
