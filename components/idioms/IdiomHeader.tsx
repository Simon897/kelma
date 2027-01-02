import type { Lang } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { BASE_PATH, DRAFTS, SITE_NAME } from "@/lib/site";
import { LangToggle } from "../LangToggle";
import { Logo } from "../Logo";
import { MyWordsMenu } from "../mywords/Ribbon";
import s from "./idioms.module.css";

/** The top of these pages, with the draft notice on the test site. `slug`: on the page of one expression. */
export function IdiomHeader({ lang, slug }: { lang: Lang; slug?: string }) {
  const d = t(lang);
  return (
    <>
      <div className={s.bar}>
        <a href={BASE_PATH + href("home", lang)} aria-label={d.homeAria} className={s.logo}>
          <Logo className="size-[36px]" />
          <span className="display-caps logo-caps text-[min(1.25rem,5.6vw)] max-[359px]:sr-only">{SITE_NAME}</span>
        </a>
        <MyWordsMenu lang={lang} />
        <LangToggle lang={lang} page="idioms" under={slug && `/${slug}`} className="bg-limestone-50" />
      </div>
      {slug && (
        <a href={BASE_PATH + href("idioms", lang)} className={s.up}>
          <span aria-hidden>←</span> {d.idTitle}
        </a>
      )}
    </>
  );
}

export function DraftNotice({ lang }: { lang: Lang }) {
  return DRAFTS ? <p className={s.draft}>{t(lang).idDraft}</p> : null;
}
