"use client";

import { useState } from "react";
import { plexSerifBold } from "@/lib/fonts-serif-word";
import { t, type Lang } from "@/lib/i18n";
import { findIdioms } from "@/lib/idiom-search";
import type { IdiomRow, Topic } from "@/lib/idioms";
import { href } from "@/lib/routes";
import { BASE_PATH } from "@/lib/site";
import { SiteFooter } from "../SiteFooter";
import { DraftNotice, IdiomHeader } from "./IdiomHeader";
import { Keep } from "./Keep";
import s from "./idioms.module.css";

const KINDS = ["", "idiom", "proverb"] as const;

/** "Idjomi u Qwiel": every expression with its literal translation and meaning, a search in both languages, and filters. */
export function IdiomsPage({ lang, rows, topics, tries }: { lang: Lang; rows: IdiomRow[]; topics: Topic[]; tries: string[] }) {
  const d = t(lang);
  const me = lang === "mt" ? 0 : 1;
  const [typed, setTyped] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("");
  const [topic, setTopic] = useState<Topic | "">("");
  const shown = findIdioms(rows, typed).filter((r) => (!kind || r.kind === kind) && (!topic || r.topic === topic));
  const clear = () => {
    setTyped("");
    setKind("");
    setTopic("");
  };

  return (
    <div className={`${s.root} ${plexSerifBold.variable}`}>
      <DraftNotice lang={lang} />
      {/* not on the gold: the logo has a gold tile of its own */}
      <header className={s.sand}>
        <div className={s.in}>
          <IdiomHeader lang={lang} />
        </div>
      </header>
      <div className={s.band}>
        <div className={s.in}>
          <h1 className={`display-caps logo-caps page-title ${s.title}`}>{d.idTitle}</h1>
          <p className={s.sub}>{d.idSub}</p>
          <search>
            <div className={s.find}>
              <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={d.idFind} aria-label={d.idFind} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" />
              <svg aria-hidden viewBox="0 0 24 24">
                <circle cx="10" cy="10" r="6" />
                <path d="m15 15 6 6" />
              </svg>
            </div>
            <p className={s.tries}>
              {d.idTry}
              {tries.map((x) => (
                <button key={x} type="button" onClick={() => (clear(), setTyped(x))}>
                  {x}
                </button>
              ))}
            </p>
          </search>
        </div>
      </div>
      <main className={s.in}>
        <div className={s.filters}>
          <div role="group" aria-label={d.idTitle} className={s.kinds}>
            {KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k === "" ? d.idEvery : k === "idiom" ? d.idIdioms : d.idProverbs}
              </button>
            ))}
          </div>
          <select aria-label={d.idTopic} value={topic} onChange={(e) => setTopic(e.target.value as Topic | "")}>
            <option value="">{d.idAnyTopic}</option>
            {topics.map((x) => (
              <option key={x} value={x}>
                {d.idTopics[x]}
              </option>
            ))}
          </select>
          <p role="status" className={s.count}>
            {shown.length ? d.idCount(shown.length) : d.idNone}
          </p>
        </div>
        {shown.length ? (
          <ul className={s.rows}>
            {shown.map((r) => (
              <li key={r.slug}>
                <a href={`${BASE_PATH}${href("idioms", lang)}/${r.slug}`}>
                  <h2 lang="mt">
                    <Keep>{r.mt}</Keep>
                  </h2>
                  <p lang="en" className={s.literal}>
                    {r.literal}
                  </p>
                  <p className={s.means}>{r.meaning[me]}</p>
                  <svg aria-hidden viewBox="0 0 24 24">
                    <path d="M4 12h15M13 5l7 7-7 7" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <button type="button" onClick={clear} className={`btn-block ${s.all}`}>
            {d.idClear}
          </button>
        )}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
