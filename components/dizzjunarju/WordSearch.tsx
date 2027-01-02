"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { loadEntries, loadForms } from "@/lib/dizzjunarju-book";
import type { Dict, Lang } from "@/lib/i18n";
import { MISSED_DELAY_MS, missedWord, reportMissed } from "@/lib/missed-searches";
import { href } from "@/lib/routes";
import { BASE_PATH } from "@/lib/site";
import { enterHref, findWords, type Found } from "@/lib/word-find";
import { wordHref } from "@/lib/word-href";
import { plainMeaning } from "@/lib/plain-meaning";

/**
 * The search box in every word page's header (the user, 2026-12-25): from one word to the next without going
 * back to the dictionary. Suggestions go straight to a word's page; Enter opens the best one. The word list
 * loads only when the reader reaches for the box, so the pages stay light. Without it (no JavaScript, no
 * connection) the form still works: it opens the dictionary on what was typed.
 */
export function WordSearch({ lang, d }: { lang: Lang; d: Dict }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<Found[]>([]);
  const [guess, setGuess] = useState(false);
  const [state, setState] = useState<"ready" | "waiting" | "failed">("ready");
  /** the suggestion the arrow keys are on; after the last one comes the full dictionary */
  const [at, setAt] = useState(-1);
  const asked = useRef("");
  const formsIn = useRef(false);
  /** Enter was pressed on this before its answer had arrived */
  const wanted = useRef("");
  const missed = useRef(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => () => window.clearTimeout(missed.current), []);

  const dictionary = BASE_PATH + href("dizzjunarju", lang);
  const inDictionary = (v: string) => `${dictionary}?q=${encodeURIComponent(v.trim())}`;
  const typed = q.trim();
  const shown = open && typed !== "";

  const look = async (v: string) => {
    asked.current = v;
    wanted.current = "";
    window.clearTimeout(missed.current);
    setQ(v);
    setAt(-1);
    setOpen(true);
    if (!v.trim()) {
      setFound([]);
      setState("ready");
      return;
    }
    setState("waiting");
    try {
      const ents = await loadEntries();
      if (asked.current !== v) return;
      if (!formsIn.current) {
        // the headwords and meanings first; plurals and verb forms follow
        setFound(findWords(ents, v).found);
        formsIn.current = await loadForms(ents).then(
          () => true,
          () => false,
        );
        if (asked.current !== v) return;
      }
      const f = findWords(ents, v);
      setFound(f.found);
      setGuess(f.guess);
      setState(formsIn.current || f.found.length ? "ready" : "failed");
      if (wanted.current === v) return go(f.found, f.guess, v);
      const nothing = formsIn.current && missedWord(f.r);
      if (nothing) missed.current = window.setTimeout(() => reportMissed(nothing, lang), MISSED_DELAY_MS);
    } catch {
      if (asked.current !== v) return;
      if (wanted.current === v) return window.location.assign(inDictionary(v));
      setFound([]);
      setState("failed");
    }
  };

  /** Enter: the best match, or, with none (or only a guess), the dictionary, which also finds by meaning. */
  const go = (f: Found[], guessed: boolean, v: string) => window.location.assign(f[0] && !guessed ? enterHref(f[0], v) : inDictionary(v));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!typed) return;
    if (at >= 0 && shown) list.current?.querySelectorAll("a")[at]?.click();
    else if (state === "waiting") wanted.current = q;
    else go(found, guess, q);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Escape" && shown) {
      e.preventDefault(); // the first Escape closes the list, the next one empties the box
      setOpen(false);
      setAt(-1);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && typed) {
      e.preventDefault();
      setOpen(true);
      const n = found.length + 1;
      setAt(e.key === "ArrowDown" ? (at + 1) % n : at <= 0 ? n - 1 : at - 1);
    }
  };
  const option = (i: number) => ({ id: `wf-${i}`, role: "option", tabIndex: -1, "aria-selected": at === i });

  return (
    <form role="search" action={dictionary} onSubmit={submit} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)} className="wp-find">
      <input
        name="q"
        type="search"
        role="combobox"
        aria-label={d.dictSearch}
        aria-expanded={shown}
        aria-controls="wf"
        aria-autocomplete="list"
        aria-activedescendant={shown && at >= 0 ? `wf-${at}` : undefined}
        enterKeyHint="search"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={40}
        placeholder={d.dictSearch}
        value={q}
        onFocus={() => {
          setOpen(true);
          // ready before the first letter; if the connection is lost, asked for again when the reader types
          loadEntries()
            .then(loadForms)
            .then(() => (formsIn.current = true))
            .catch(() => {});
        }}
        onChange={(e) => void look(e.target.value)}
        onKeyDown={keys}
      />
      <button type="submit" aria-label={d.homeDictGo} />
      {shown && (
        // pressing a suggestion must not take the focus from the box first, or the list would close under the finger
        <div className="wp-found" onMouseDown={(e) => e.preventDefault()}>
          <p role="status">{found.length ? (guess ? d.dictDidYouMean : "") : state === "waiting" ? "…" : state === "failed" ? d.homeFailed : d.homeNone}</p>
          <div id="wf" role="listbox" aria-label={d.dictSearch} ref={list}>
            {found.map((f, i) => (
              <a key={f.w + f.hn} href={wordHref(f.w, f.hn)} {...option(i)}>
                <span>
                  <strong lang="mt">
                    {f.w}
                    {f.hn > 0 && <sup>{f.hn}</sup>}
                  </strong>{" "}
                  <small lang="mt">
                    {f.pos}
                    {f.via && !f.means && ` (${f.via})`}
                  </small>
                </span>
                <span lang="en">{plainMeaning(f.gloss)}</span>
                {f.means && (
                  <span lang="en" className="wp-means">
                    <b lang="mt">{f.via ?? f.w}</b>: {f.means}
                  </span>
                )}
              </a>
            ))}
            <a href={inDictionary(q)} {...option(found.length)} className="wp-all">
              {d.homeNoneMore}
            </a>
          </div>
        </div>
      )}
    </form>
  );
}
