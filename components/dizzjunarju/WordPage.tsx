"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { isOffered } from "@/lib/carousel";
import { monthName } from "@/lib/day-index";
import { FORM_LABEL } from "@/lib/dizzjunarju-book";
import type { GameKey } from "@/lib/game-days";
import type { SavedWord } from "@/lib/my-words";
import { t, type Dict, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { asset, BASE_PATH, SITE_NAME } from "@/lib/site";
import { canSay } from "@/lib/say";
import { KEYS, readJSON, writeJSON } from "@/lib/storage";
import { azHref } from "@/lib/az-href";
import { reportHref } from "@/lib/suggest-link";
import { englishHref, wordHref } from "@/lib/word-href";
import type { Day, SpellingPageData, WordPageData, WordRef } from "@/lib/word-page";
import { answerLead, ldJson, spellingJsonLd, wordJsonLd } from "@/lib/word-seo";
import { MyWordsMenu, SaveRibbon } from "../mywords/Ribbon";
import { SayButton } from "../SayButton";
import { WordSearch } from "./WordSearch";

/**
 * A Dizzjunarju word's own page (/dizzjunarju/<word>), from Codex's flat design
 * (prototypes/word-page/kitba-flat.html; brief: docs/design/2026-12-19-word-page.md), and the page of a
 * spelling shared by several words. One page serves both languages: the word is Maltese and its meanings
 * English; the labels follow the reader's saved language, and the header button switches them in place.
 *
 * Kept light, since there are ~12,000 of these: the styles are named classes in word-page.css (not long
 * utility strings repeated on every row), the page gets only the data it shows, and links to other words
 * are plain <a>, since word pages are built without Next's client-side navigation files.
 */

/** Set while the visit came through the site's Maltese pages, so that word after word stays in Maltese. */
const CAME_IN_MALTESE = "kelma:word-pages-mt";

/** Whether a reader with no saved choice came here from a Maltese page of the site. */
export function cameInMaltese(): boolean {
  try {
    const from = document.referrer ? new URL(document.referrer) : null;
    const path = from?.origin === location.origin ? from.pathname.slice(BASE_PATH.length) : null;
    // these pages serve both languages, and the pages of English words have no Maltese version
    if (path?.startsWith("/dizzjunarju/") || path?.startsWith("/en/in-maltese/")) return sessionStorage.getItem(CAME_IN_MALTESE) === "1";
    const mt = path !== null && path !== "/en" && !path.startsWith("/en/");
    if (mt) sessionStorage.setItem(CAME_IN_MALTESE, "1");
    else sessionStorage.removeItem(CAME_IN_MALTESE);
    return mt;
  } catch {
    return false;
  }
}

/**
 * The reader's language: English for the first render (as built, and as Google reads it), then their saved choice,
 * or Maltese if they came from a Maltese page (the user, 2026-12-28).
 */
export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    const chosen = readJSON<Lang>(KEYS.lang);
    if (chosen === "en" || chosen === "mt") setLang(chosen);
    else if (cameInMaltese()) setLang("mt");
  }, []);
  return [
    lang,
    (l) => {
      writeJSON(KEYS.lang, l);
      setLang(l);
    },
  ];
}

const page = (key: "home" | "dizzjunarju" | "privacy", lang: Lang) => BASE_PATH + href(key, lang);

/** A breadcrumb after Kelmtejn → Dizzjunarju: a link, or, last, the page itself. Its text is Maltese. */
export type Crumb = { label: ReactNode; href?: string };

/**
 * The header with its search box, the breadcrumb trail and the page's heading block, then the page, then the footer: the
 * link to every word (the A–Z index, in every page's footer) and the source line. Word, spelling and
 * A–Z pages share it.
 */
export function Frame({
  lang,
  setLang,
  d,
  crumbs,
  wide,
  head,
  children,
  ld,
  handWritten = false,
  save,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  d: Dict;
  crumbs: Crumb[];
  wide: boolean;
  head: ReactNode;
  children: ReactNode;
  ld: unknown;
  handWritten?: boolean;
  /** the word this page is about: a ribbon to save it hangs from the header */
  save?: SavedWord;
}) {
  const other: Lang = lang === "mt" ? "en" : "mt";
  const w = wide ? "wp-w wp-wide" : "wp-w";
  return (
    <div className="wp" lang={lang}>
      {/* structured data for search engines (lib/word-seo.ts), written here from the page's own data, so the
          build doesn't also send it in the page's React data */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <div className="wp-band">
        <header className="wp-bar">
          <a href={page("home", lang)} aria-label={d.homeAria} className="wp-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser */}
            <img src={asset("/icon.svg")} alt="" width={36} height={36} />
            <span className="display-caps logo-caps">{SITE_NAME}</span>
          </a>
          <WordSearch lang={lang} d={d} />
          <span className="wp-tools">
            <MyWordsMenu lang={lang} />
            <button type="button" lang={other} aria-label={d.switchLang} onClick={() => setLang(other)} className="wp-lang">
              {d.langShort}
            </button>
          </span>
        </header>
        <div className={`${w} wp-head`}>
          <nav aria-label={d.wordCrumbs} className="wp-crumbs">
            <ol>
              <li>
                <a href={page("home", lang)}>{SITE_NAME}</a>
              </li>
              <li>
                <a href={page("dizzjunarju", lang)} lang="mt">
                  {d.dictTitle}
                </a>
              </li>
              {crumbs.map((c, i) =>
                c.href ? (
                  <li key={i}>
                    <a href={c.href} lang="mt">
                      {c.label}
                    </a>
                  </li>
                ) : (
                  <li key={i} aria-current="page" lang="mt">
                    {c.label}
                  </li>
                ),
              )}
            </ol>
          </nav>
          {head}
        </div>
        {save && <SaveRibbon {...save} d={d} large className={wide ? "wp-save wp-save-cols" : "wp-save"} />}
      </div>
      <main>{children}</main>
      <footer className="wp-foot">
        <p>
          <a href={azHref()} className="wp-a">
            {d.allWords}
          </a>
          {" · "}
          <a href={page("privacy", lang)} className="wp-a">
            {d.privacyLink}
          </a>
        </p>
        {handWritten && <p>{d.wordHandWritten}</p>}
      </footer>
    </div>
  );
}

/** A headword, with its small number when other words are spelt the same. */
export function Word({ w, hn }: { w: string; hn: number }) {
  return (
    <>
      {w}
      {hn > 0 && <sup>{hn}</sup>}
    </>
  );
}

/** A list of other words, each with its class and first meaning, linking to its page. */
function WordList({ rows, here }: { rows: WordRef[]; here?: [string, number] }) {
  return (
    <ul className="wp-list">
      {rows.map(([w, hn, pos, meaning]) => {
        const on = here && here[0] === w && here[1] === hn;
        return (
          <li key={w + hn}>
            <a href={wordHref(w, hn)} aria-current={on ? "page" : undefined}>
              <span>
                <strong lang="mt">
                  <Word w={w} hn={hn} />
                </strong>{" "}
                <small lang="mt">{pos}</small>
              </span>
              <span lang="en">{meaning}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** The games' names as the page shows them. */
const gameName = (d: Dict, g: GameKey) => (g === "wordOfDay" ? d.wordOfDayTitle : d.wordGames[g]);
const ORDER: GameKey[] = ["kelma", "wordOfDay", "sellum", "gherq", "fil"];

/** "On Kelmtejn": the past days the word was in a game, game by game, oldest first. */
function Days({ days: all, d, lang }: { days: Day[]; d: Dict; lang: Lang }) {
  const days = all.filter(([g]) => g === "wordOfDay" || isOffered(g)); // not Kobba while the site doesn't offer it
  if (!days.length) return null;
  const date = (iso: string) => {
    const [y, m, day] = iso.split("-").map(Number);
    return d.wordDate(day, monthName(lang, m), y);
  };
  const games = ORDER.filter((g) => days.some(([x]) => x === g));
  return (
    <section className="wp-sec">
      <h2 className="wp-sub">{d.wordOnSite}</h2>
      {games.map((g) => {
        // Kelma's answers as its tiles (GĦ and IE take two, as in the game), each spelling once
        const tiles = g === "kelma" ? [...new Set(days.flatMap(([x, , , a]) => (x === g && a ? [a] : [])))] : [];
        return (
          <div key={g} className="wp-game">
            {tiles.map((a) => (
              <span key={a} className="wp-tiles" aria-hidden>
                {[...a.toLocaleUpperCase("mt")].map((c, i) => (
                  <i key={i}>{c}</i>
                ))}
              </span>
            ))}
            <div>
              <b lang="mt">{gameName(d, g)}</b>
              <ul>
                {days
                  .filter(([x]) => x === g)
                  .map(([, n, iso]) => (
                    <li key={iso}>
                      {n > 0 && `#${n} · `}
                      <time dateTime={iso}>{date(iso)}</time>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        );
      })}
    </section>
  );
}

const inBook = (w: string, lang: Lang) => `${page("dizzjunarju", lang)}?q=${encodeURIComponent(w)}`;

export function WordPage({ data }: { data: WordPageData }) {
  const [lang, setLang] = useLang();
  const d = t(lang);
  const legend = new Map(d.dictLegend as [string, string][]);
  const formName = (k: string) => (k === "pl" ? d.wordPlural : k === "f" ? d.wordFeminine : k === "other" ? d.wordOtherForms : (FORM_LABEL[k] ?? k));
  const wide = data.family.length > 0 || data.sameMeaning.length > 0 || data.near.length > 0;
  // the columns the verb has: past, present, imperative, future (kellu has no imperative, and the only future)
  const tenses = [0, 1, 2, 3].filter((n) => data.verb.some((row) => row[n + 1]));
  // "from 1 (an everyday word) to 5 (a rare word)", the book's legend
  const levelNote = (d.dictLegendNotes as [string, string][]).at(-1)?.[1];
  const here: [string, number] = [data.w, data.hn];
  const head = (
    <>
      <h1 lang="mt" className="wp-h1">
        <Word w={data.w} hn={data.hn} />
      </h1>
      {data.english && (
        <p lang="en" className="wp-in">
          {answerLead(data.english)} <span lang="mt">{data.w}</span>.
        </p>
      )}
      {data.oneOf.map(([en, n]) => (
        <p key={en} lang="en">
          <a href={englishHref(en)} className="wp-a">
            {en[0].toUpperCase() + en.slice(1)} in Maltese: {n} answers
          </a>
        </p>
      ))}
      <p className="wp-pos">
        {data.pos && (
          <>
            <abbr lang="mt" title={legend.get(data.pos)}>
              {data.pos}
            </abbr>
            {legend.get(data.pos)}
          </>
        )}
        {data.archaic && <span>· {d.wordArchaic}</span>}
        {data.fromEnglish && <span>· {d.wordFromEnglish}</span>}
        {data.verbOf && (
          <span>
            · {d.wordVerbalNoun[0]}
            <a href={wordHref(...data.verbOf)} lang="mt" className="wp-a">
              <Word w={data.verbOf[0]} hn={data.verbOf[1]} />
            </a>
            {d.wordVerbalNoun[1]}
          </span>
        )}
      </p>
      {(data.phonetic || data.tier > 0 || canSay(data.w)) && (
        <p className="wp-meta wp-say">
          <SayButton w={data.w} d={d} />
          {data.phonetic && (
            <span>
              <span className="sr-only">{d.wordSay}: </span>
              <span title={d.wordSay}>/{data.phonetic}/</span>
            </span>
          )}
          {data.tier > 0 && (
            // the book's level dots (DictionaryBook), with the level in words beside them
            <span>
              <span aria-hidden title={levelNote} className="wp-dots" data-n={data.tier} />
              {d.dictLevel(data.tier)}
            </span>
          )}
        </p>
      )}
      {data.spelling && (
        // the other words spelt the same, and the page that lists them all (with their game days)
        <p className="wp-meta wp-homs">
          <a href={wordHref(data.spelling)} className="wp-a">
            {d.wordSpeltSame}
          </a>
          {data.homographs.map(([w, hn]) =>
            w === data.w && hn === data.hn ? (
              <span key={w + hn} lang="mt" aria-current="page">
                <Word w={w} hn={hn} />
              </span>
            ) : (
              <a key={w + hn} href={wordHref(w, hn)} lang="mt" className="wp-a">
                <Word w={w} hn={hn} />
              </a>
            ),
          )}
        </p>
      )}
    </>
  );

  return (
    <Frame lang={lang} setLang={setLang} d={d} crumbs={[{ label: <Word w={data.w} hn={data.hn} /> }]} wide={wide} head={head} ld={wordJsonLd(data)} handWritten={data.handWritten} save={{ w: data.w, hn: data.hn, pos: data.pos, gloss: data.meanings[0] }}>
      <article className={wide ? "wp-w wp-wide wp-body wp-cols" : "wp-w wp-body"}>
        <div>
          <section>
            <h2 className="wp-h2">{d.wordMeanings}</h2>
            <ol className={data.meanings.length > 1 ? "wp-ms wp-num" : "wp-ms"}>
              {data.meanings.map((m, i) => (
                <li key={i}>
                  <span lang="en">{m}</span>
                  {data.examples
                    .filter(([k]) => k === i)
                    .map(([, text]) => (
                      <figure key={text} className="wp-ex">
                        <blockquote lang="mt">{text}</blockquote>
                        <figcaption>{d.wordExample}</figcaption>
                      </figure>
                    ))}
                </li>
              ))}
            </ol>
          </section>
          {data.forms.length > 0 && (
            <div className="wp-sec wp-forms">
              {data.forms.map(([k, fs]) => (
                <div key={k}>
                  <span>{formName(k)}</span> <strong lang="mt">{fs.join(", ")}</strong>
                </div>
              ))}
            </div>
          )}
          {data.verb.length > 0 && (
            <section className="wp-sec">
              <h2 className="wp-sub">
                {d.wordVerb}
                {data.verbOf && (
                  <>
                    :{" "}
                    <a href={wordHref(...data.verbOf)} lang="mt" className="wp-a">
                      {data.verbOf[0]}
                    </a>
                  </>
                )}
              </h2>
              <div className="wp-scroll">
                <table className="wp-verb">
                  <thead>
                    <tr>
                      <td />
                      {tenses.map((n) => (
                        <th key={n} scope="col">
                          {[d.wordPast, d.wordPresent, d.wordImperative, d.wordFuture][n]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody lang="mt">
                    {data.verb.map(([who, ...forms]) => (
                      <tr key={who}>
                        <th scope="row" lang={lang}>
                          {d.wordPersons[who] ?? who}
                        </th>
                        {tenses.map((n) => (
                          <td key={n}>
                            {/* a form spelt two ways (jipprovaw / jippruvaw): one under the other */}
                            {forms[n].split(" / ").map((x, k) => (
                              <Fragment key={x}>
                                {k > 0 && <br />}
                                {x}
                              </Fragment>
                            ))}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          <Days days={data.days} d={d} lang={lang} />
          <a href={reportHref(lang, data.w, data.hn)} className="wp-a wp-report">
            {d.wordReport}
          </a>
        </div>

        {wide && (
          <div className="wp-side">
            {data.family.length > 0 && (
              <section>
                <h2 className="wp-h2 wp-fam">
                  {d.wordFamily}
                  {/* the space keeps a screen reader from running the heading into the root: "tal-għerq k-t-b" */}
                  <span className="sr-only" lang="mt">
                    {" "}
                    {data.root}
                  </span>
                  <span lang="mt" aria-hidden className="wp-root">
                    {data.root.split("-").map((c, i) => (
                      <b key={i}>{c}</b>
                    ))}
                  </span>
                </h2>
                <WordList rows={data.family} here={here} />
              </section>
            )}
            {data.sameMeaning.length > 0 && (
              <section className="wp-more">
                <h2 className="wp-h2s">{d.wordSameMeaning}</h2>
                <WordList rows={data.sameMeaning} />
              </section>
            )}
            {data.near.length > 0 && (
              <section className="wp-more">
                <h2 className="wp-h2s">{d.wordNear}</h2>
                <WordList rows={data.near} />
              </section>
            )}
          </div>
        )}
      </article>

      <nav aria-label={d.wordAround} className={wide ? "wp-w wp-wide wp-nav" : "wp-w wp-nav"}>
        {data.prev ? <Neighbour to={data.prev} label={d.wordPrev} /> : <span />}
        <a href={inBook(data.w, lang)} className="wp-book">
          {d.wordOpenBook}
        </a>
        {data.next ? <Neighbour to={data.next} label={d.wordNext} end /> : <span />}
      </nav>
    </Frame>
  );
}

function Neighbour({ to, label, end = false }: { to: [string, number]; label: string; end?: boolean }) {
  return (
    <a href={wordHref(...to)} className={end ? "wp-nb wp-next" : "wp-nb"}>
      <span>
        <small>{label}</small>
        <strong lang="mt">
          <Word w={to[0]} hn={to[1]} />
        </strong>
      </span>
    </a>
  );
}

/** The page of a spelling shared by several words: each of them, with its meanings, linking to its page. */
export function SpellingPage({ data }: { data: SpellingPageData }) {
  const [lang, setLang] = useLang();
  const d = t(lang);
  const head = (
    <>
      <h1 lang="mt" className="wp-h1">
        {data.w}
      </h1>
      <p className="wp-pos">{d.wordSpeltSame}</p>
    </>
  );
  return (
    <Frame lang={lang} setLang={setLang} d={d} crumbs={[{ label: data.w }]} wide={false} head={head} ld={spellingJsonLd(data)}>
      <div className="wp-w wp-body">
        <ul className="wp-list wp-spelt">
          {data.words.map(([w, hn, pos, gloss]) => (
            <li key={w + hn}>
              <a href={wordHref(w, hn)}>
                <span>
                  <strong lang="mt">
                    <Word w={w} hn={hn} />
                  </strong>{" "}
                  <small lang="mt">{pos}</small>
                </span>
                <span lang="en">{gloss}</span>
              </a>
            </li>
          ))}
        </ul>
        <Days days={data.days} d={d} lang={lang} />
        <a href={reportHref(lang, data.w)} className="wp-a wp-report">
          {d.wordReport}
        </a>
      </div>
      <nav aria-label={d.wordAround} className="wp-w wp-nav wp-nav1">
        <a href={inBook(data.w, lang)} className="wp-book">
          {d.wordOpenBook}
        </a>
      </nav>
    </Frame>
  );
}
