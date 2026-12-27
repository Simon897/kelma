import { SITE_NAME } from "@/lib/site";
import Link from "next/link";
import type { Lang } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { builtHomeDay } from "@/lib/home-book-built";
import { DoneForToday } from "./DoneForToday";
import { GameCarousel } from "./GameCarousel";
import { HomeLangRedirect } from "./HomeClient";
import { HomeStreet } from "./HomeStreet";
import { LangToggle } from "./LangToggle";
import { ContactEmail } from "./ContactEmail";
import { AllWordsLink } from "./AllWordsLink";
import { MyWordsMenu } from "./mywords/Ribbon";
import { PopupDictionary } from "./popup/PopupDictionary";
import { RecentWords } from "./RecentWords";
import { recentWords } from "@/lib/recent-words";
import { plexSerifBoldLazy } from "@/lib/fonts-serif-word";

/**
 * The home page opens on the street: the wordmark, then a strip of the street scene with Daisy on her doorstep.
 * Under its pavement is the dictionary, the site's main feature (the user, 2026-12-23): a pop-up book lying open on
 * the word of the day, with its search box on the first screen at 375×667. Then today's games.
 */
const footerLink =
  "inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:text-limestone-200 focus-visible:outline-limestone-50";

/**
 * `redirect` off: stay on this page whatever language the player chose (the prototypes use it).
 */
export function HomePage({ lang, redirect = true }: { lang: Lang; redirect?: boolean }) {
  const d = t(lang);
  return (
    // The footer sits at the bottom of the screen even when the page is shorter (tall or ultrawide screens).
    <div className="flex min-h-svh flex-col">
      {redirect && <HomeLangRedirect lang={lang} />}

      {/* spare height (tall or ultrawide screens) goes above and below, so the page sits in the middle */}
      <main className="relative flex flex-1 flex-col justify-center">
        <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
          <MyWordsMenu lang={lang} />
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
        {/* the serif is for the headwords in the book and in the row of new words */}
        <div className={plexSerifBoldLazy.variable}>
          <PopupDictionary lang={lang} built={builtHomeDay(lang)} />
          <p className="mt-1 text-balance px-4 text-center text-base">
            <span className="hidden font-medium text-ink-soft sm:block">{d.homeDictBlurb}</span>
            <Link href={href("dizzjunarju", lang)} className="inline-flex min-h-11 items-center text-lg font-bold text-book hover:text-book-deep sm:text-xl">
              <span className="underline decoration-2 underline-offset-4">{d.homeDictOpen}</span>
              <span aria-hidden className="ml-1.5">
                →
              </span>
            </Link>
          </p>
          {/* edge to edge, so the next card peeks in */}
          <div className="mt-3 sm:mt-8">
            <GameCarousel lang={lang} />
          </div>
          <div className="flex flex-col items-center px-4 pb-8 text-center">
            <DoneForToday lang={lang} />
            {/* the words added to the dictionary most recently (the user, 2026-12-21) */}
            <div className="mt-5 flex w-full justify-center">
              <RecentWords lang={lang} words={recentWords()} />
            </div>
            {/* the way to the word test and the reader (the user, 2026-12-26: at the bottom, in these words); phones have a tab for it */}
            <p className="mt-6 text-base max-sm:hidden">
              <span className="block font-medium text-ink-soft">{d.homeMaltiAsk}</span>
              <Link href={href("malti", lang)} className="inline-flex min-h-11 items-center text-lg font-bold text-book underline decoration-2 underline-offset-4 hover:text-book-deep">
                {d.homeMaltiLink}
              </Link>
            </p>
          </div>
        </div>
      </main>
      <footer className="flex flex-wrap items-center justify-center gap-x-5 bg-ink px-4 py-5 text-center text-sm text-limestone-50">
        <Link href={href("about", lang)} className={footerLink}>
          {d.aboutLink}
        </Link>
        <AllWordsLink lang={lang} className={footerLink} />
        <Link href={href("privacy", lang)} className={footerLink}>
          {d.privacyLink}
        </Link>
        {/* the contact, in full: easier to find than on the about page alone (the user, 2026-12-12) */}
        <span className="inline-flex min-h-11 items-center gap-1.5">
          {d.contactLabel}
          <ContactEmail className={footerLink} />
        </span>
      </footer>
    </div>
  );
}
