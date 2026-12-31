"use client";

import { useEffect, useState } from "react";
import { t, type Lang } from "@/lib/i18n";
import { asset } from "@/lib/site";
import { translate, type Translated } from "@/lib/translate";
import s from "./malti.module.css";

/** The whole text in English, under its words. The text is the corrected one, so the English matches what is on the screen. */
export function Whole({ text, lang }: { text: string; lang: Lang }) {
  const d = t(lang);
  const [got, setGot] = useState<{ text: string; is: Translated } | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    translate(text, stop.signal).then(
      (is) => setGot({ text, is }),
      () => {},
    );
    return () => stop.abort();
  }, [text]);
  const now = got?.text === text ? got.is : null;
  return (
    <section className={s.whole} aria-label={d.mlWhole} aria-live="polite" aria-busy={!now}>
      {!now ? (
        <p className={s.english}>…</p>
      ) : now.ok ? (
        <>
          {/* Google asks for this language tag on its translations */}
          <p className={s.english} lang={now.by === "google" ? "en-x-mtfrom-mt" : "en"}>
            {now.english}
          </p>
          {now.by === "google" && (
            <p className={s.by}>
              <span>{d.mlAuto}</span>
              <a href="https://translate.google.com" target="_blank" rel="noopener">
                {/* Google's own badge, unchanged, as its rules ask */}
                <img src={asset("/media/google-translate.png")} alt="Powered by Google Translate" width={176} height={16} />
              </a>
            </p>
          )}
        </>
      ) : (
        <p className={s.by}>{now.why === "long" ? d.mlLongEnglish : d.mlNoEnglish}</p>
      )}
    </section>
  );
}
