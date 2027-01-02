"use client";

import { useRef, useState } from "react";
import { t, type Lang } from "@/lib/i18n";
import type { IdiomRow } from "@/lib/idioms";
import { href } from "@/lib/routes";
import { asset, BASE_PATH } from "@/lib/site";
import s from "./idioms.module.css";
import { Keep } from "./Keep";

/**
 * The home page's and the dictionary's die, here for an expression (the user's idea, 2027-01-02). It shows one under the search, so the
 * reader can roll again, and none comes back before all the others have been shown.
 */
export function Dice({ lang, rows }: { lang: Lang; rows: IdiomRow[] }) {
  const d = t(lang);
  const [shown, setShown] = useState<IdiomRow | null>(null);
  const left = useRef<IdiomRow[]>([]);

  const roll = () => {
    if (!left.current.length) left.current = rows.filter((r) => r !== shown);
    const [next] = left.current.splice(Math.floor(Math.random() * left.current.length), 1);
    setShown(next);
  };

  return (
    <>
      <button type="button" onClick={roll} aria-label={d.idRoll} title={d.idRoll} className={`dict-dice ${s.dice}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/media/dizzjunarju-dice.webp")} alt="" width={56} height={56} draggable={false} />
      </button>
      <div aria-live="polite" className={s.pick}>
        {shown && (
          <a key={shown.slug} href={`${BASE_PATH}${href("idioms", lang)}/${shown.slug}`}>
            <b lang="mt">
              <Keep>{shown.mt}</Keep>
            </b>
            <p>{shown.meaning[lang === "mt" ? 0 : 1]}</p>
            <svg aria-hidden viewBox="0 0 24 24">
              <path d="M4 12h15M13 5l7 7-7 7" />
            </svg>
          </a>
        )}
      </div>
    </>
  );
}
