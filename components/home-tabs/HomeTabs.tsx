"use client";

import { useEffect, useRef } from "react";
import { plexSerifMedium } from "@/lib/fonts-serif-word";
import { t, type Lang } from "@/lib/i18n";
import { href } from "@/lib/routes";
import { BASE_PATH, DRAFTS } from "@/lib/site";
import { stopSpeaking } from "@/lib/speak";
import type { CatHandle } from "../cat/Cat";
import { Keep } from "../idioms/Keep";
import { MaltiPanel } from "../malti/HomeMalti";
import panel from "../malti/home-malti.module.css";
import s from "./home-tabs.module.css";
import type { Slide } from "./slide";

const ARROW = (
  <svg aria-hidden viewBox="0 0 24 24">
    <path d="M4 12h15M13 5l7 7-7 7" />
  </svg>
);

/**
 * The home page's sections side by side (the user, 2027-01-01): the learners page on green, then "Idjomi u Qwiel" on gold. A tap on a tab or
 * the coloured edge, or a swipe, slides from one to the next; the cat runs along and the colour fades with it (slide.ts). Nothing moves by
 * itself. Both are always in the page, so search engines and readers without scripts have them too.
 */
export function HomeTabs({ lang, idiom }: { lang: Lang; idiom: { slug: string; mt: string; means: string } }) {
  const d = t(lang);
  const root = useRef<HTMLDivElement>(null);
  const slide = useRef<Slide>(null);
  const cat = useRef<Pick<CatHandle, "sleep" | "stir" | "perk">>({
    sleep: (asleep) => slide.current?.seated(0) && slide.current.cat.sleep(asleep),
    stir: () => slide.current?.seated(0) && slide.current.cat.stir(),
    perk: (seconds) => slide.current?.seated(0) && slide.current.cat.perk(seconds),
  });
  const titles = [d.mlTitle, d.idTitle];

  useEffect(() => {
    let gone = false;
    import("./slide").then(({ Slide }) => {
      if (!gone) slide.current = new Slide(root.current!, stopSpeaking);
    });
    return () => {
      gone = true;
      slide.current?.dispose();
      slide.current = null;
    };
  }, []);

  return (
    <div ref={root} className={plexSerifMedium.variable}>
      <div className={s.tabs} role="tablist">
        {titles.map((title, i) => (
          <button key={title} type="button" role="tab" id={`home-tab-${i}`} aria-controls={`home-panel-${i}`} aria-selected={i === 0} data-k="tab">
            <span>
              <Keep>{title}</Keep>
            </span>
          </button>
        ))}
      </div>
      <div className={s.duo} data-k="duo">
        <div className={s.scroller} data-k="scroller">
          <section role="tabpanel" id="home-panel-0" aria-labelledby="home-tab-0" className={s.panel} data-k="panel">
            <MaltiPanel lang={lang} cat={cat}>
              <i className={s.spot} data-k="spot" />
            </MaltiPanel>
          </section>
          <section role="tabpanel" id="home-panel-1" aria-labelledby="home-tab-1" className={`${s.panel} ${s.gold}`} data-k="panel">
            <div className={panel.intro}>
              <h2 className={`display-caps logo-caps ${panel.title}`}>{d.idTitle}</h2>
              <p className={`${panel.sub} ${s.sub}`}>{d.idSub}</p>
              {DRAFTS && <p className={s.draft}>{d.idDraft}</p>}
            </div>
            <div className={panel.stage}>
              <p lang="mt" className={panel.sentence}>
                <a href={`${BASE_PATH}${href("idioms", lang)}/${idiom.slug}`} className={s.idiom}>
                  <Keep>{idiom.mt}</Keep>
                </a>
              </p>
              <p className={s.means}>{idiom.means}</p>
              <i className={s.spot} data-k="spot" />
            </div>
            <div className={panel.go}>
              <a href={BASE_PATH + href("idioms", lang)} className={`btn-block ${panel.hear}`}>
                {d.idAll}
              </a>
            </div>
          </section>
        </div>
        <div aria-hidden className={s.cat} data-k="cat">
          <div data-k="seat" />
        </div>
        <div aria-hidden className={s.bowl} data-k="bowl" />
        <div aria-hidden className={s.bowl} data-k="bowl" />
        {/* the next section, showing at the edge: another way to press its tab, so screen readers and the keyboard have the tabs alone */}
        {[0, 1].map((i) => (
          <button key={i} type="button" tabIndex={-1} aria-hidden className={`${s.edge} ${i ? s.right : s.left}`} data-off={i ? undefined : ""} data-k="edge">
            <b>
              {ARROW}
              <em>{titles[i]}</em>
            </b>
          </button>
        ))}
      </div>
    </div>
  );
}
