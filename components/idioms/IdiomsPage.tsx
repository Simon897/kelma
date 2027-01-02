"use client";

import { useState } from "react";
import { plexSerifBold } from "@/lib/fonts-serif-word";
import { t, type Lang } from "@/lib/i18n";
import { findIdioms } from "@/lib/idiom-search";
import type { IdiomRow, Topic } from "@/lib/idioms";
import { href } from "@/lib/routes";
import { BASE_PATH } from "@/lib/site";
import { SiteFooter } from "../SiteFooter";
import { Dice } from "./Dice";
import { DraftNotice, IdiomHeader } from "./IdiomHeader";
import { Keep } from "./Keep";
import { TopicLinks } from "./TopicLinks";
import s from "./idioms.module.css";

/**
 * "Idjomi u Qwiel": every expression with its literal translation and meaning, in a section for each topic (the user chose it among three,
 * 2027-01-02), with a row of links that stays on screen, a search in both languages and a die.
 */
export function IdiomsPage({ lang, rows, topics }: { lang: Lang; rows: IdiomRow[]; topics: Topic[] }) {
  const d = t(lang);
  const [typed, setTyped] = useState("");
  const found = typed.trim() ? findIdioms(rows, typed) : null;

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
          <div className={s.ways}>
            <search className={s.find}>
              <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={d.idFind} aria-label={d.idFind} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" />
              <svg aria-hidden viewBox="0 0 24 24">
                <circle cx="10" cy="10" r="6" />
                <path d="m15 15 6 6" />
              </svg>
            </search>
            <Dice lang={lang} rows={rows} />
          </div>
        </div>
      </div>
      {!found && <TopicLinks lang={lang} topics={topics} />}
      <main className={s.in}>
        <p role="status" className={found ? s.count : "sr-only"}>
          {found && (found.length ? d.idCount(found.length) : d.idNone)}
        </p>
        {found ? (
          found.length ? (
            <Rows lang={lang} rows={found} />
          ) : (
            <button type="button" onClick={() => setTyped("")} className={`btn-block ${s.all}`}>
              {d.idClear}
            </button>
          )
        ) : (
          topics.map((x) => {
            const here = rows.filter((r) => r.topic === x);
            return (
              <section key={x} id={x} aria-labelledby={`${x}-t`} className={s.topic}>
                <h2 id={`${x}-t`} tabIndex={-1}>
                  {d.idTopics[x]} <span aria-label={d.idCount(here.length)}>{here.length}</span>
                </h2>
                <Rows lang={lang} rows={here} />
              </section>
            );
          })
        )}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}

function Rows({ lang, rows }: { lang: Lang; rows: IdiomRow[] }) {
  return (
    <ul className={s.rows}>
      {rows.map((r) => (
        <li key={r.slug}>
          <a href={`${BASE_PATH}${href("idioms", lang)}/${r.slug}`}>
            <h3 lang="mt">
              <Keep>{r.mt}</Keep>
            </h3>
            <p lang="en" className={s.literal}>
              {r.literal}
            </p>
            <p className={s.means}>{r.meaning[lang === "mt" ? 0 : 1]}</p>
            <svg aria-hidden viewBox="0 0 24 24">
              <path d="M4 12h15M13 5l7 7-7 7" />
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
