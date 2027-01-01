"use client";

import { t, type Lang } from "@/lib/i18n";
import { startsAgain, useLeft } from "@/lib/left";
import s from "./malti.module.css";

/** How many new recordings and translations are left today, once the service has said so, and when they start again if one has run out. */
export function LeftToday({ lang }: { lang: Lang }) {
  const d = t(lang);
  const { listen, translate } = useLeft();
  if (listen === undefined && translate === undefined) return null;
  return (
    <p className={s.left}>
      <b>{d.mlLeft}</b>
      {listen !== undefined && (
        <span>
          {d.mlListens}: <b>{listen}</b>
        </span>
      )}
      {translate !== undefined && (
        <span>
          {d.mlTranslation}: <b>{translate}</b>
        </span>
      )}
      {(listen === 0 || translate === 0) && <span>{d.mlAgain(startsAgain())}</span>}
    </p>
  );
}
