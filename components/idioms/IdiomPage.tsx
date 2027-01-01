import type { ReactNode } from "react";
import { plexSerifBold, plexSerifMedium } from "@/lib/fonts-serif-word";
import { t, type Lang } from "@/lib/i18n";
import { idiomPath, type IdiomPageData, type IdiomRow } from "@/lib/idioms";
import { BASE_PATH } from "@/lib/site";
import { wordHref } from "@/lib/word-href";
import { SiteFooter } from "../SiteFooter";
import { DraftNotice, IdiomHeader } from "./IdiomHeader";
import { Keep } from "./Keep";
import s from "./idioms.module.css";

/** An idiom that begins "he has" can be said of anyone. */
const PERSONS = [["Għandi", "I"], ["Għandek", "you"], ["Għandu", "he"], ["Għandha", "she"], ["Għandna", "we"], ["Għandkom", "you (plural)"], ["Għandhom", "they"]];

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** One expression: what it means, word by word, in a sentence, and where it comes from when that is known. */
export function IdiomPage({ lang, data }: { lang: Lang; data: IdiomPageData }) {
  const d = t(lang);
  const me = lang === "mt" ? 0 : 1;
  const other = 1 - me;
  const langs = ["mt", "en"] as const;
  const link = (x: IdiomRow) => (
    <a href={BASE_PATH + idiomPath(x.slug, lang)} lang="mt">
      {x.mt}
    </a>
  );
  return (
    <div className={`${s.root} ${plexSerifBold.variable} ${plexSerifMedium.variable}`}>
      <DraftNotice lang={lang} />
      <header className={s.sand}>
        <div className={s.in}>
          <IdiomHeader lang={lang} slug={data.slug} />
        </div>
      </header>
      <main>
        <div className={s.sand}>
          <div className={s.in}>
            <h1 lang="mt" className={s.expression}>
              <Keep>{data.mt}</Keep>
            </h1>
            <p className={s.kind}>
              {data.kind === "idiom" ? d.idIdiom : d.idProverb} · {d.idTopics[data.topic]}
            </p>
          </div>
        </div>
        <div className={`${s.in} ${s.parts}`}>
          <div>
            <Part title={d.idMeaning}>
              <p className={s.big}>{data.meaning[me]}</p>
              <p lang={langs[other]} className={s.soft}>
                {data.meaning[other]}
              </p>
            </Part>
            <Part title={d.idLiteral}>
              <p lang="en" className={s.big}>
                {data.literal}
              </p>
            </Part>
            <Part title={d.idExample}>
              <p lang="mt" className={s.example}>
                {data.example[0]}
              </p>
              <p lang="en" className={s.soft}>
                {data.example[1]}
              </p>
            </Part>
            {data.english && (
              <Part title={d.idEnglish}>
                <p lang="en" className={s.big}>
                  “{data.english}”
                </p>
              </Part>
            )}
          </div>
          <div>
            {data.words.length > 0 && (
              <Part title={d.idWords}>
                <ul className={s.words}>
                  {data.words.map((w) => (
                    <li key={w.w + w.hn}>
                      <a href={wordHref(w.w, w.hn)}>
                        <b lang="mt">{w.w}</b>
                        <span lang="en">{w.means}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </Part>
            )}
            {data.also && (
              <Part title={d.idAlso}>
                <p lang="mt" className={s.example}>
                  {data.also}
                </p>
              </Part>
            )}
            {(data.note || data.source) && (
              <Part title={d.idFrom}>
                {data.note && <p>{data.note[me]}</p>}
                {data.source && (
                  <p className={s.source}>
                    {d.idSource} <a href={data.source[1]}>{data.source[0]}</a>
                  </p>
                )}
              </Part>
            )}
            {data.mt.startsWith("Għandu ") && (
              <Part title={d.idPersons}>
                <ul className={s.persons}>
                  {PERSONS.map(([mt, en]) => (
                    <li key={mt}>
                      <span lang="mt">
                        <b>{mt}</b> {data.mt.slice(7)}
                      </span>
                      <span lang="en">{en}</span>
                    </li>
                  ))}
                </ul>
              </Part>
            )}
            {data.similar.length > 0 && (
              <Part title={d.idSimilar}>
                <ul className={s.similar}>
                  {data.similar.map((x) => (
                    <li key={x.slug}>{link(x)}</li>
                  ))}
                </ul>
              </Part>
            )}
          </div>
        </div>
        {data.next && (
          <p className={`${s.in} ${s.next}`}>
            <span>{d.idNext}</span> {link(data.next)}
          </p>
        )}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
