"use client";

import { useEffect } from "react";
import type { CommonGroup, CommonWord } from "@/lib/common-words";
import { t } from "@/lib/i18n";
import { wordHref } from "@/lib/word-href";
import { commonJsonLd } from "@/lib/word-seo";
import { SayButton } from "../SayButton";
import { toMaltese } from "./EnglishPage";
import { cameInMaltese, Frame } from "./WordPage";

/**
 * "100 common Maltese words" (lib/common-words.ts): everyday words in groups, each with its English and its sound, and a
 * link to its page. For people who search in English, so in English only; linked from the footer (SiteFooter.tsx).
 * Same frame as the word pages; its own styles are in common-words.css.
 */

const d = t("en");

/** The words the sentence under the title gives at once, for readers in a hurry and for search answers. */
const FIRST = ["grazzi", "bonġu", "ilma"];

const Mt = ({ x }: { x: CommonWord }) => (
  <a href={wordHref(x.of ?? x.w, x.hn)} lang="mt">
    {x.w}
  </a>
);

export function CommonWordsPage({ groups }: { groups: CommonGroup[] }) {
  // a visit from outside, or from an English page, starts in English on the word pages after this one
  useEffect(() => void cameInMaltese(), []);
  const first = FIRST.map((w) => groups.flatMap((g) => g.words).find((x) => x.w === w)!);
  const head = (
    <>
      <h1 className="display-caps page-title ew-h1">100 common Maltese words</h1>
      <p className="wp-in cw-in">
        {first.map((x, i) => (
          <span key={x.w}>
            {i === 0 ? x.en[0].toUpperCase() + x.en.slice(1) : x.en}
            {i === 0 && " in Maltese"} is <Mt x={x} />
            {i < first.length - 2 ? ", " : i === first.length - 2 ? " and " : "."}
          </span>
        ))}
      </p>
      <p className="cw-in">
        Everyday words with their meanings in English. Press the speaker to hear a word, or the word itself for its page in the dictionary.
      </p>
    </>
  );
  return (
    <Frame lang="en" setLang={toMaltese} d={d} crumbs={[{ label: <span lang="en">100 common words</span> }]} wide head={head} ld={commonJsonLd(groups)}>
      <div className="wp-w wp-wide wp-body">
        <nav aria-label="Groups of words" className="cw-nav">
          <ul>
            {groups.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`}>{g.name}</a>
              </li>
            ))}
          </ul>
        </nav>
        {groups.map((g) => (
          <section key={g.id} id={g.id} className="cw-group" aria-labelledby={`${g.id}-h`}>
            <h2 id={`${g.id}-h`} className="wp-h2s">
              {g.name}
            </h2>
            <ul className="cw-list">
              {g.words.map((x) => (
                <li key={x.w}>
                  <Mt x={x} />
                  <span>{x.en}</span>
                  {/* the voice has recorded the dictionary's words, not their forms */}
                  {!x.of && <SayButton w={x.w} d={d} look="plain" />}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Frame>
  );
}
