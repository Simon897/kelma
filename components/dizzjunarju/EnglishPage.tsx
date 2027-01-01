"use client";

import { useEffect } from "react";
import type { EnglishAnswer, EnglishPageData } from "@/lib/english-page";
import { t } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { BASE_PATH } from "@/lib/site";
import { KEYS, writeJSON } from "@/lib/storage";
import { wordHref } from "@/lib/word-href";
import { answerLead, englishJsonLd, posName, senseInSentence } from "@/lib/word-seo";
import { SayButton } from "../SayButton";
import { cameInMaltese, Frame, Word } from "./WordPage";
import { plainMeaning } from "@/lib/plain-meaning";

/**
 * "Light in Maltese": an English word with several answers (lib/english-page.ts), each under a heading that says which
 * meaning it is. The sentence under the title answers the search by itself. In English only, so the header's button
 * goes to the Maltese dictionary. Same frame as the word pages; its own styles are in english-page.css.
 */

const d = t("en");

/** An English-only page's MT button: to the dictionary, in Maltese. */
export function toMaltese() {
  writeJSON(KEYS.lang, "mt");
  location.assign(BASE_PATH + href("dizzjunarju", "mt"));
}

/** "Light in Maltese is dawl (what you see by), ħafif (not heavy) or xegħel (to switch on)." */
function Sentence({ data }: { data: EnglishPageData }) {
  const last = data.answers.length - 1;
  return (
    <p className="wp-in">
      {answerLead(data.en)}{" "}
      {data.answers.map((a, i) => (
        <span key={a.w + a.hn}>
          {i > 0 && (i === last ? " or " : ", ")}
          <a href={wordHref(a.w, a.hn)} lang="mt">
            {a.w}
          </a>{" "}
          ({senseInSentence(a.sense)})
        </span>
      ))}
      .
    </p>
  );
}

function Answer({ a }: { a: EnglishAnswer }) {
  const forms: [string, string][] = a.present
    ? [["I", a.present[0]], ["he", a.present[1]], ["they", a.present[2]]]
    : a.forms.map(([k, fs]) => [k === "pl" ? d.wordPlural : k === "f" ? d.wordFeminine : "comparative", fs.join(", ")]);
  return (
    <li>
      <h2 className="wp-h2s">{a.sense}</h2>
      <div className="ew-word">
        <strong lang="mt">{a.w}</strong>
        <SayButton w={a.w} d={d} />
      </div>
      <p className="ew-pos">{posName(a.pos)}</p>
      <p className="ew-ms">{plainMeaning(a.meanings.join("; "))}</p>
      {a.handWritten && <p className="ew-hand">{d.wordHandWritten}</p>}
      {forms.length > 0 && (
        <div className="wp-forms">
          {forms.map(([k, f]) => (
            <div key={k}>
              <span>{k}</span> <strong lang="mt">{f}</strong>
            </div>
          ))}
        </div>
      )}
      <a href={wordHref(a.w, a.hn)} className="wp-a">
        More about&nbsp;<span lang="mt">{a.w}</span>
      </a>
    </li>
  );
}

export function EnglishPage({ data }: { data: EnglishPageData }) {
  // a visit from outside, or from an English page, starts in English on the word pages after this one
  useEffect(() => void cameInMaltese(), []);
  const head = (
    <>
      <h1 className="display-caps page-title ew-h1">{data.en[0].toUpperCase() + data.en.slice(1)} in Maltese</h1>
      <Sentence data={data} />
    </>
  );
  return (
    <Frame lang="en" setLang={toMaltese} d={d} crumbs={[{ label: <span lang="en">{data.en}</span> }]} wide={false} head={head} ld={englishJsonLd(data)}>
      <article className="wp-w wp-body">
        <ul className="ew-list">
          {data.answers.map((a) => (
            <Answer key={a.w + a.hn} a={a} />
          ))}
        </ul>
        {data.answers.some((a) => a.pos === "v.") && (
          <p className="ew-note">
            Maltese dictionaries list a verb by its “he” form in the past: <span lang="mt">kiteb</span>, “he wrote”, stands for “to write”. The forms with “I”, “he” and “they” are the present.
          </p>
        )}
        {data.others.length > 0 && (
          <section className="wp-more">
            <h2 className="wp-h2s">Other words that can mean “{data.en}”</h2>
            <ul className="wp-list">
              {data.others.map(([w, hn, pos, meanings]) => (
                <li key={w + hn}>
                  <a href={wordHref(w, hn)}>
                    <span>
                      <strong lang="mt">
                        <Word w={w} hn={hn} />
                      </strong>{" "}
                      <small lang="mt">{pos}</small>
                    </span>
                    <span>{plainMeaning(meanings)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </Frame>
  );
}
