"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { SITE_NAME } from "@/lib/site";
import { tabOf, type Tab } from "@/lib/tabs";

/**
 * The site's three parts at the foot of a phone's screen: the dictionary, today's games and Your Maltese (the user, 2026-12-27).
 * On every page but the games, the word test and the big book, which need the room (lib/tabs.ts). Wider screens don't have them. They make way for
 * the on-screen keyboard (globals.css, .phone-tabs).
 */
export function PhoneTabs({ lang: built }: { lang: Lang }) {
  const pathname = usePathname();
  const at = tabOf(pathname, built);
  // a word's page serves both languages and switches in place (WordPage.tsx): the tabs follow it
  const [lang, setLang] = useState(built);
  useEffect(() => {
    const word = document.querySelector<HTMLElement>(".wp");
    const read = () => setLang(word?.lang === "en" || word?.lang === "mt" ? word.lang : built);
    read();
    if (!word) return;
    const switched = new MutationObserver(read);
    switched.observe(word, { attributeFilter: ["lang"] });
    return () => switched.disconnect();
  }, [pathname, built]);
  const d = t(lang);
  const home = href("home", lang);
  const onHome = pathname.replace(/(.)\/$/, "$1") === home;
  const [atGames, setAtGames] = useState(false);

  // on the home page the second tab lights up while the games are in the middle of the screen
  useEffect(() => {
    setAtGames(false);
    const games = onHome && document.getElementById("home-games")?.closest("section");
    if (!games) return;
    const seen = new IntersectionObserver(([e]) => setAtGames(e.isIntersecting), { rootMargin: "-45% 0px -45% 0px" });
    seen.observe(games);
    return () => seen.disconnect();
  }, [onHome]);

  if (at === null) return null;
  const here: Tab | "" = onHome && atGames ? "games" : at;

  /** On the home page itself the first two tabs move the page: to its top, and to the games. */
  const move = (e: MouseEvent, id?: string) => {
    const to = id ? document.getElementById(id) : document.documentElement;
    if (!onHome || !to) return;
    e.preventDefault();
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (id) to.scrollIntoView({ behavior });
    else window.scrollTo({ top: 0, behavior });
  };
  const tab = (key: Tab) => ({
    "aria-current": here === key ? (key === "games" || (key === "dictionary" && !onHome) ? ("true" as const) : ("page" as const)) : undefined,
    className: `flex min-h-14 min-w-0 flex-1 items-center justify-center border-t-[5px] px-1 pb-[5px] text-center text-sm font-bold leading-tight focus-visible:-outline-offset-4 ${
      here === key ? "border-book text-ink" : "border-transparent text-ink-soft"
    }`,
  });
  return (
    <>
      {/* keeps the end of the page clear of the tabs */}
      <div aria-hidden className="phone-tabs-room sm:hidden" />
      <nav aria-label={SITE_NAME} lang={lang} className="phone-tabs stone fixed inset-x-0 bottom-0 z-20 flex border-t-2 border-ink bg-limestone-50 sm:hidden">
        <Link href={home} onClick={(e) => move(e)} {...tab("dictionary")}>
          {d.dictTitle}
        </Link>
        <Link href={`${home}#home-games`} onClick={(e) => move(e, "home-games")} {...tab("games")}>
          {d.homeGames}
        </Link>
        <Link href={href("malti", lang)} {...tab("malti")}>
          {d.mlTitle}
        </Link>
      </nav>
    </>
  );
}
