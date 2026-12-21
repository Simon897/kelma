import { SITE_NAME } from "@/lib/site";
import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { builtWordOfDay } from "@/lib/word-of-day-built";
import { GameCarousel } from "./GameCarousel";
import { DictionaryInvite } from "./DictionaryInvite";
import { DoneForToday } from "./DoneForToday";
import { HomeLangRedirect } from "./HomeClient";
import { HomeStreet } from "./HomeStreet";
import { LangToggle } from "./LangToggle";
import { ContactEmail } from "./ContactEmail";
import { AllWordsLink } from "./AllWordsLink";
import { WordOfDay } from "./WordOfDay";
import { RecentWords } from "./RecentWords";
import { recentWords } from "@/lib/recent-words";
import { plexSerifBoldLazy } from "@/lib/fonts-serif-word";

/**
 * The home page opens on the street: the wordmark, then a strip of the street scene with Daisy
 * on her doorstep, and the game cards standing on its pavement edge. The play buttons stay above
 * the fold at 375×667, and the word of the day comes right under the games.
 */
const footerLink =
  "inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:text-limestone-200 focus-visible:outline-limestone-50";

/**
 * `redirect` off: stay on this page whatever language the player chose (the prototypes use it).
 * `walk` (the default since 2026-12-19): Daisy walks the pavement, so the cards stand just below it
 * rather than on it. The street's own walk comes from HomeStreet; this only places the cards.
 */
export function HomePage({ lang, redirect = true, walk = true }: { lang: Lang; redirect?: boolean; walk?: boolean }) {
  const d = t(lang);
  return (
    // The footer sits at the bottom of the screen even when the page is shorter (tall or ultrawide screens).
    <div className="flex min-h-svh flex-col">
      {redirect && <HomeLangRedirect lang={lang} />}

      {/* spare height (tall or ultrawide screens) goes above and below, so the page sits in the middle */}
      <main className="relative flex flex-1 flex-col justify-center">
        <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
          <LangToggle lang={lang} page="home" className="bg-limestone-50" />
        </div>
        {/* phones: the top padding clears the buttons in the corner, which are as wide as the wordmark */}
        <div className="flex flex-col items-center px-4 pt-16 text-center sm:pt-14">
          <h1 className="display-caps logo-caps text-[2.75rem] leading-none sm:text-7xl">{SITE_NAME}</h1>
          {/* Says what the site is, so the site's name and the Kelma game aren't confused. */}
          <p className="mt-1 text-sm font-semibold text-ink-soft sm:mt-2 sm:text-lg">{d.siteTagline}</p>
        </div>
        {/* Up to 1600px wide, so ultrawide screens see the street, not a zoomed band of it; wider than
            that, its sides fade into the page like the pavement does. The street is cropped from the top,
            so its height grows with its width (32.4vw on the wide artboard, 67.6vw on the square one) to
            keep the balconies whole below the top fade. */}
        <div className="relative mx-auto mt-1 h-[clamp(230px,max(min(38svh,300px),67.6vw),520px)] w-full max-w-[1600px] md:h-[clamp(260px,min(32.4vw,60svh),520px)] min-[1600px]:[mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          <HomeStreet />
        </div>
        {/* One slide per game, edge to edge so the next slide peeks in; the cards stand on the pavement. */}
        <div className={`relative z-10 flex w-full justify-center ${walk ? "mt-0 md:-mt-3" : "-mt-12 md:-mt-16"}`}>
          <GameCarousel lang={lang} solid />
        </div>
        <div className="flex flex-col items-center px-4 pb-6 text-center">
          <DoneForToday lang={lang} />
          <div className="mt-3 w-full max-w-[26rem] border-t-2 border-ink/15 pt-3 sm:mt-4">
            <WordOfDay lang={lang} built={builtWordOfDay(lang)} />
          </div>
          {/* the way into the Dizzjunarju: Daisy over an open book that searches it */}
          <DictionaryInvite lang={lang} />
          {/* the words added to the dictionary most recently (the user, 2026-12-21) */}
          <div className={`${plexSerifBoldLazy.variable} flex w-full justify-center`}>
            <RecentWords lang={lang} words={recentWords()} />
          </div>
        </div>
      </main>
      <footer className="flex flex-wrap items-center justify-center gap-x-5 bg-ink px-4 py-5 text-center text-sm text-limestone-50">
        <Link href={href("about", lang)} className={footerLink}>
          {d.aboutLink}
        </Link>
        <AllWordsLink lang={lang} className={footerLink} />
        {/* the contact, in full: easier to find than on the about page alone (the user, 2026-12-12) */}
        <span className="inline-flex min-h-11 items-center gap-1.5">
          {d.contactLabel}
          <ContactEmail className={footerLink} />
        </span>
      </footer>
    </div>
  );
}
