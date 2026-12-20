"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadEntries } from "@/lib/dizzjunarju-book";
import { SPECIAL_BOOKS, type SpecialBookId } from "@/lib/dizzjunarju-books";
import type { Dict } from "@/lib/i18n";
import { COVER_ART } from "./DictionaryBook";

type ShelfId = "main" | SpecialBookId;

/**
 * The bookshelf under the book (prototype): the whole dictionary and the special books, as covers to
 * open. Each opens on its own page; the one on this page is marked. Scrolls sideways on a phone.
 */
export function BookShelf({ d, current }: { d: Dict; current: ShelfId }) {
  const [counts, setCounts] = useState<Record<ShelfId, number> | null>(null);
  useEffect(() => {
    let live = true;
    loadEntries().then((all) => {
      if (live) setCounts({ main: all.length, gheruq: SPECIAL_BOOKS.gheruq.select(all).length, antik: SPECIAL_BOOKS.antik.select(all).length });
    });
    return () => {
      live = false;
    };
  }, []);

  const books: { id: ShelfId; href: string; title: string; count: (n: number) => string }[] = [
    { id: "main", href: "/dizzjunarju", title: d.dictTitle, count: d.dictMainCount },
    { id: "gheruq", href: "/prototip/kotba/gheruq", title: d.dictRootsTitle, count: d.dictRootsCount },
    { id: "antik", href: "/prototip/kotba/antik", title: d.dictOldTitle, count: d.dictOldCount },
  ];

  return (
    <section aria-labelledby="shelf-title" className="mx-auto mt-10 w-full max-w-[780px] px-4">
      <h2 id="shelf-title" className="display-caps text-xl">
        {d.dictShelf}
      </h2>
      <p className="mt-1 text-sm font-medium text-ink-soft">{d.dictShelfBlurb}</p>
      {/* the shelf: covers standing on a board */}
      <div className="mt-4 border-b-[6px] border-soil pb-0">
        <ul className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {books.map((b) => {
            const special = b.id === "main" ? null : SPECIAL_BOOKS[b.id];
            const here = b.id === current;
            return (
              <li key={b.id} className="shrink-0">
                <Link
                  href={b.href}
                  aria-current={here ? "page" : undefined}
                  className={`group block w-[132px] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-sea ${here ? "" : "hover:-translate-y-1"} transition-transform`}
                >
                  <div
                    className="relative flex aspect-[2/3] flex-col items-center overflow-hidden rounded-tile border-2 border-ink shadow-block"
                    style={{ background: special ? special.book : "var(--color-book)", backgroundImage: special ? undefined : `url(${COVER_ART})`, backgroundSize: "cover", backgroundPosition: "center bottom" }}
                  >
                    {/* the spine */}
                    <div aria-hidden className="absolute inset-y-0 left-0 w-2" style={{ background: special ? special.board : "var(--color-book-deep)" }} />
                    <span lang="mt" className="display-caps mt-3 px-2 text-center text-[13px] leading-tight text-limestone-50">
                      {b.title}
                    </span>
                    {special && (
                      <span aria-hidden lang="mt" className="display-caps mx-3 mb-3 mt-auto flex h-[46%] w-[calc(100%-24px)] items-center justify-center rounded-tile border-2 border-limestone-50/55 text-lg tracking-wider text-limestone-50">
                        {special.emblem}
                      </span>
                    )}
                    {here && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full border-2 border-limestone-50 bg-ochre" aria-hidden />}
                  </div>
                  <p className="mt-2 text-sm font-bold leading-tight text-ink">{b.title}</p>
                  <p className="text-xs font-medium text-ink-soft">{counts ? b.count(counts[b.id]) : " "}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
