"use client";

import { azHref, letterLabel } from "@/lib/az-href";
import { t } from "@/lib/i18n";
import { wordHref } from "@/lib/word-href";
import type { AzLetter, AzPageData } from "@/lib/word-index";
import { azIndexJsonLd, azJsonLd } from "@/lib/word-seo";
import { Frame, useLang, Word } from "./WordPage";

/**
 * The Dizzjunarju's A–Z index (lib/word-index.ts): the letters, and each letter's words as plain links to
 * their pages, in book order. Linked from every page's footer, so every word page is a few plain links
 * from the home page. Same frame as the word pages (WordPage.tsx); styles in az.css.
 */

const count = (n: number) => n.toLocaleString("en-GB");

/** The letters, each linking to its (first) page; the current one marked. */
function Strip({ letters, here }: { letters: AzLetter[]; here?: string }) {
  return (
    <nav aria-label="A–Z" className="az-strip">
      <ul lang="mt">
        {letters.map(({ letter }) => (
          <li key={letter}>
            <a href={azHref(letter)} aria-current={letter === here ? "page" : undefined}>
              {letterLabel(letter)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** /dizzjunarju/a-z: every letter with how many words it has. */
export function AzIndexPage({ letters }: { letters: AzLetter[] }) {
  const [lang, setLang] = useLang();
  const d = t(lang);
  const head = (
    <>
      <h1 className="wp-h1">{d.allWords}</h1>
    </>
  );
  return (
    <Frame lang={lang} setLang={setLang} d={d} crumbs={[{ label: "A–Z" }]} wide={false} head={head} ld={azIndexJsonLd()}>
      <div className="wp-w wp-body">
        <ul className="az-letters" lang="mt">
          {letters.map(({ letter, count: n, pages }) => (
            <li key={letter}>
              <a href={azHref(letter)}>
                <strong>{letterLabel(letter)}</strong>
                <small>{count(n)}</small>
              </a>
              {pages > 1 && (
                // a split letter's pages, each one link from here, so no word is more than three from home
                <span className="az-pages">
                  {Array.from({ length: pages }, (_, i) => (
                    <a key={i} href={azHref(letter, i + 1)} aria-label={`${letterLabel(letter)} (${i + 1}/${pages})`}>
                      {i + 1}
                    </a>
                  ))}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}

/** /dizzjunarju/a-z/<letter>(/<page>): the letter's words, each a link to its page. */
export function AzLetterPage({ data }: { data: AzPageData }) {
  const [lang, setLang] = useLang();
  const d = t(lang);
  const label = letterLabel(data.letter);
  const part = data.pages > 1 ? ` (${data.page}/${data.pages})` : "";
  const head = (
    <>
      <h1 lang="mt" className="wp-h1">
        {label}
        {part && <small className="az-part">{part}</small>}
      </h1>
      <p className="wp-pos">
        <span>{d.allWords}</span>
        <span>{data.pages > 1 ? `${count(data.from + 1)}–${count(data.from + data.items.length)} / ${count(data.count)}` : count(data.count)}</span>
      </p>
      <Strip letters={data.letters} here={data.letter} />
    </>
  );
  const step = (to: [string, number] | null, text: string, end = false) =>
    to ? (
      <a href={azHref(...to)} className={end ? "wp-nb wp-next" : "wp-nb"}>
        <span>
          <small>{text}</small>
          <strong lang="mt">
            {letterLabel(to[0])}
            {to[1] > 1 || (to[0] === data.letter && data.pages > 1) ? ` (${to[1]})` : ""}
          </strong>
        </span>
      </a>
    ) : (
      <span />
    );
  return (
    <Frame lang={lang} setLang={setLang} d={d} crumbs={[{ label: "A–Z", href: azHref() }, { label: label + part }]} wide head={head} ld={azJsonLd(data)}>
      <div className="wp-w wp-wide wp-body">
        <ul className="az-list" lang="mt">
          {data.items.map(([w, hn]) => (
            <li key={w + hn}>
              <a href={wordHref(w, hn)}>
                <Word w={w} hn={hn} />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <nav aria-label="A–Z" className="wp-w wp-wide wp-nav">
        {step(data.prev, d.dictPrev)}
        {step(data.next, d.dictNext, true)}
      </nav>
    </Frame>
  );
}
