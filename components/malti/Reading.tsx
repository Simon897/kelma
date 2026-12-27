"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import sensitiveWords from "@/data/source/sensitive-words.json";
import { t, type Dict, type Lang } from "@/lib/i18n";
import { firstMeaning } from "@/lib/my-words";
import { fold, formNotes, type Hit, type Reader, type Token } from "@/lib/reader";
import { sensitive } from "@/lib/sensitive-words";
import { wordHref } from "@/lib/word-href";
import { SaveRibbon } from "../mywords/Ribbon";
import { SayButton } from "../SayButton";
import s from "./malti.module.css";

const rule = sensitive(sensitiveWords);
type Word = Token & { small?: Token };

/**
 * A pasted text to read: press a word for its meaning. The card is a sheet at the foot of a phone and a column beside the text on
 * anything wide. A word that may be wrong says so: dots under it when several words fit, dashes for a similar spelling only,
 * a wavy line when it isn't in the dictionary.
 */
export function Reading({ text, reader, lang, onBack }: { text: string; reader: Reader; lang: Lang; onBack: () => void }) {
  const d = t(lang);
  const [at, setAt] = useState<number | null>(null);
  const [pressed, setPressed] = useState<number[]>([]);
  const top = useRef<HTMLHeadingElement>(null);
  const card = useRef<HTMLElement>(null);
  const spans = useRef<(HTMLSpanElement | null)[]>([]);

  /** paragraphs of plain text and words; a word's article or joined short word is part of it */
  const { lines, words } = useMemo(() => {
    const words: Word[] = [];
    const lines: (string | number)[][] = [[]];
    const add = (x: string) => x.split("\n").forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines.at(-1)!.push(part);
    });
    let small: Token | undefined;
    for (const token of reader.read(text.replace(/\r/g, ""))) {
      if (token.art || token.join) {
        if (small) add(small.t);
        small = token;
      } else if (token.w) {
        lines.at(-1)!.push(words.length);
        words.push({ ...token, small });
        small = undefined;
      } else {
        if (small) add(small.t);
        small = undefined;
        add(token.t);
      }
    }
    if (small) add(small.t);
    return { lines: lines.filter((l) => l.length), words };
  }, [reader, text]);

  useEffect(() => top.current?.focus({ preventScroll: true }), []);

  const open = (n: number) => {
    if (n < 0 || n >= words.length) return;
    setAt(n);
    const { kind, hits } = words[n].look!;
    if (kind === "sure" || kind === "many") setPressed((p) => [hits[0].i, ...p.filter((i) => i !== hits[0].i)]);
  };
  const close = () => {
    if (at !== null) spans.current[at]?.focus({ preventScroll: true });
    setAt(null);
  };
  // the pressed word stays clear of the card
  useEffect(() => {
    if (at === null || !card.current) return;
    card.current.scrollTop = 0;
    const r = spans.current[at]!.getBoundingClientRect();
    const floor = getComputedStyle(card.current).position === "fixed" ? window.innerHeight - card.current.offsetHeight - 12 : window.innerHeight - 20;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (r.bottom > floor || r.top < 8) window.scrollBy({ top: r.bottom > floor ? r.bottom - floor + 30 : r.top - 90, behavior: still ? "auto" : "smooth" });
  }, [at]);

  const onKey = (e: KeyboardEvent) => {
    if (at === null) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") open(at + 1);
    if (e.key === "ArrowLeft") open(at - 1);
  };
  const count = (kind: string) => words.filter((w) => w.look!.kind === kind).length;
  const keyLines = [
    ["many", d.rdKeyMany],
    ["guess", d.rdKeyGuess],
    ["none", d.rdKeyNone],
    ["name", d.rdKeyName],
  ].flatMap(([kind, what]) => (count(kind) ? [{ kind, what, n: count(kind) }] : []));

  return (
    <main className={s.reading} data-open={at !== null || undefined} onKeyDown={onKey}>
      <div className={s.text}>
        <h1 ref={top} tabIndex={-1} className="sr-only">
          {d.rdYours}
        </h1>
        <div className={s.row}>
          <button type="button" className={s.link} onClick={onBack}>
            {d.rdEdit}
          </button>
        </div>
        <article lang="mt" className={s.paper}>
          {lines.map((line, i) => (
            <p key={i}>
              {line.map((x, k) =>
                typeof x === "string" ? (
                  x
                ) : (
                  <span
                    key={k}
                    ref={(el) => {
                      spans.current[x] = el;
                    }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={at === x}
                    data-kind={words[x].look!.kind}
                    className={s.w}
                    onClick={() => !String(window.getSelection()) && open(x)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" && e.key !== " ") return;
                      e.preventDefault();
                      open(x);
                    }}
                  >
                    {(words[x].small?.t ?? "") + words[x].t}
                  </span>
                ),
              )}
            </p>
          ))}
        </article>
        <div className={s.key}>
          <p>
            <b>{d.rdFound(count("sure") + count("many"), words.length)}</b>
          </p>
          <ul>
            {keyLines.map((l) => (
              <li key={l.kind}>
                <b data-kind={l.kind}>{l.n}</b> {l.what}
              </li>
            ))}
          </ul>
        </div>
        {pressed.length > 0 && (
          <section className={s.pressed}>
            <h2>{d.rdTapped}</h2>
            <ul>
              {pressed.slice(0, 40).map((i) => (
                <li key={i}>
                  <Entry hit={{ i, tags: [], head: true, form: "" }} reader={reader} d={d} short />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <aside ref={card} aria-live="polite" className={s.card} data-empty={at === null || undefined}>
        {at === null ? <p>{d.rdCardEmpty}</p> : <Card word={words[at]} reader={reader} d={d} at={at} last={words.length - 1} open={open} close={close} />}
      </aside>
    </main>
  );
}

const Mark = ({ path }: { path: string }) => (
  <svg aria-hidden viewBox="0 0 24 24">
    <path d={path} />
  </svg>
);

function Card({ word, reader, d, at, last, open, close }: { word: Word; reader: Reader; d: Dict; at: number; last: number; open: (n: number) => void; close: () => void }) {
  const { kind, hits } = word.look!;
  // m'għadux is one "not", said beside its meaning
  const small = word.small && (word.small.join === "m" && hits[0]?.parts?.includes("not") ? undefined : reader.small(word.small));
  const low = word.t.replace(/[’‘]/g, "'").toLowerCase();
  const only = kind === "guess" && (hits[0].far ?? 1) <= 0.6; // one usual mistake, not another word
  const say = kind === "many" ? d.rdMany : kind === "guess" ? (only ? d.rdSpelt : d.rdSimilar) : kind === "name" ? d.rdName : kind === "none" ? d.rdNone : "";
  const entry = (h: Hit) => <Entry key={h.i} hit={h} word={low} reader={reader} d={d} />;
  return (
    <>
      <div className={s.top}>
        <h2 lang="mt">{(word.small?.t ?? "") + word.t}</h2>
        <button type="button" aria-label={d.rdPrev} aria-disabled={at === 0} onClick={() => open(at - 1)}>
          <Mark path="M15 5l-7 7 7 7" />
        </button>
        <button type="button" aria-label={d.rdNext} aria-disabled={at === last} onClick={() => open(at + 1)}>
          <Mark path="M9 5l7 7-7 7" />
        </button>
        <button type="button" aria-label={d.close} onClick={close}>
          <Mark path="M5 5l14 14M19 5L5 19" />
        </button>
      </div>
      {small?.w && (
        <p className={s.how}>
          <b lang="mt">{word.small!.t}</b>{" "}
          <span lang="en">
            {small.m
              .replace(/\s*\([^)]*\)/g, "")
              .split(";")
              .slice(0, 2)
              .join(";")}
          </span>
        </p>
      )}
      {say && <p className={kind === "none" || (kind === "guess" && !only) ? s.warn : s.how}>{say}</p>}
      {kind === "many" ? (
        <>
          {entry(hits[0])}
          <details key={at}>
            <summary>{d.rdOthers(hits.length - 1)}</summary>
            {hits.slice(1).map(entry)}
          </details>
        </>
      ) : (
        hits.map(entry)
      )}
    </>
  );
}

/** A dictionary word: its page, meaning, sound and ribbon, and how the text's form of it is made. */
function Entry({ hit, word = "", reader, d, short }: { hit: Hit; word?: string; reader: Reader; d: Dict; short?: boolean }) {
  const [w, pos, gloss, , , hn] = reader.rows[hit.i];
  const all = rule.clean(w, gloss) || gloss;
  const meaning = w === "il-" ? "the" : all; // its entry goes on to explain the article
  // "it-" is the article il- before a t: it is shown as the text needs it, over the entry of il-
  const name = w === "il-" && hit.written ? hit.written : w;
  // a negative form (stajtx) says only "not", before the meaning: who and when beside it was too much to take in (the user)
  const not = !!hit.parts?.includes("not");
  const notes = not ? [] : formNotes(hit.tags).map((n) => ("who" in n ? d.rdTimes[n.kind](n.who.map((p) => d.rdWho[p]).join(d.rdOr)) : d.rdKinds[n.kind]));
  const how: string[] = [];
  if (hit.near && !hit.head && !notes.length && !hit.written) how.push(hit.form);
  if (notes.length && !hit.head) how.push(`${hit.parts || hit.near ? hit.form : word}: ${notes.join("; ")}`);
  if (hit.written) how.push(d.rdWritten(hit.written));
  const ends = hit.parts?.filter((p) => p !== "not") ?? [];
  if (ends.length) how.push(d.rdEnds(ends.join("” + “")));
  return (
    <div className={s.entry}>
      <SayButton w={w} d={d} look="plain" />
      <div>
        <a href={wordHref(w, hn)} lang="mt">
          {name}
        </a>{" "}
        <i>{short ? pos : (d.dictLegend.find(([k]) => k === pos)?.[1] ?? pos)}</i>
        <p lang="en">
          {not && <b>not </b>}
          {short ? meaning.split(";").slice(0, 2).join(";") : meaning}
        </p>
        {how.length > 0 && <p className={s.how}>{how.join(". ")}.</p>}
      </div>
      <SaveRibbon w={w} hn={hn} pos={pos} gloss={firstMeaning(gloss)} d={d} />
    </div>
  );
}
