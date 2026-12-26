"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { KEYS, readJSON } from "@/lib/storage";
import { cleanBook, commas } from "@/lib/word-test";

/**
 * The way to the word test from the home page: one quiet line under the day's games, where "New in the dictionary" was
 * (the user, 2026-12-26: something new comes in only if something goes out). It isn't a daily game, so it stands apart
 * from them. Once the reader has a number, the line says it.
 */
export function WordTestLine({ lang }: { lang: Lang }) {
  const d = t(lang);
  const [n, setN] = useState<number>();
  useEffect(() => {
    const read = () => setN(cleanBook(readJSON(KEYS.wordTest)).rounds.at(-1)?.n);
    read();
    window.addEventListener("pageshow", read);
    return () => window.removeEventListener("pageshow", read);
  }, []);
  return (
    <p className="mt-6 text-balance text-center text-base sm:mt-8">
      <span className="block font-medium text-ink-soft">{n === undefined ? d.wtTag : d.wtBack}</span>
      <Link href={href("wordTest", lang)} className="inline-flex min-h-11 items-center text-lg font-bold text-book hover:text-book-deep sm:text-xl">
        <span className="underline decoration-2 underline-offset-4">{n === undefined ? d.wtTitle : d.wtKnown(commas(n))}</span>
        <span aria-hidden className="ml-1.5">
          →
        </span>
      </Link>
    </p>
  );
}
