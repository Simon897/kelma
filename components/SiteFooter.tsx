import { azHref } from "../lib/az-href";
import { GAMES, type GameKey } from "../lib/carousel";
import { t, type Lang } from "../lib/i18n";
import { href, type PageKey } from "../lib/routes";
import { BASE_PATH, IDIOMS_ON, SITE_NAME } from "../lib/site";
import { COMMON_PATH } from "../lib/word-href";
import { ContactEmail } from "./ContactEmail";
import "./site-footer.css";

const GAME_NAMES: Record<GameKey, string> = { gherq: "Għerq", kelma: "Kelma", sellum: "Sellum", fil: "Kobba" };

/**
 * The site's one footer (the user, 2026-12-31): links in columns under headings, on every page but the games and the
 * privacy page. "All words" leads to the A–Z index, from which search engines reach every word page. Plain <a> links:
 * they work without scripts, and the word pages have no files for next/link. Named classes (site-footer.css), because
 * about 21,000 pages repeat this markup.
 */
export function SiteFooter({ lang }: { lang: Lang }) {
  const d = t(lang);
  const to = (page: PageKey) => BASE_PATH + href(page, lang);
  const columns: [heading: string, links: [text: string, href: string, lang?: Lang][]][] = [
    [d.footDictionary, [[d.footSearch, to("dizzjunarju")], [d.footAllWords, azHref()], [d.myTitle, to("myWords")]]],
    [d.footGames, GAMES.map((g) => [GAME_NAMES[g], to(g), "mt"])],
    // the page of common words is for people who search in English, so it has no Maltese version
    [d.footLearn, [...(lang === "en" ? ([[d.footCommon, BASE_PATH + COMMON_PATH]] as [string, string][]) : []), [d.mlTitle, to("malti")], ...(IDIOMS_ON ? ([[d.idTitle, to("idioms")]] as [string, string][]) : [])]],
    [SITE_NAME, [[d.footAbout, to("about")], [d.privacyLink, to("privacy")]]],
  ];
  return (
    <footer className="sf" lang={lang}>
      <div className="sf-in">
        <div className="sf-top">
          <span className="sf-name display-caps logo-caps">{SITE_NAME}</span>
          <span>{d.siteTagline}</span>
          {/* the contact, in full: easier to find than on the about page alone (the user, 2026-12-12) */}
          <span className="sf-mail">
            {d.contactLabel} <ContactEmail className="sf-a" />
          </span>
        </div>
        <nav aria-label={d.footLabel} className="sf-cols">
          {columns.map(([heading, links]) => (
            <div key={heading}>
              <h2>{heading}</h2>
              <ul>
                {links.map(([text, url, l]) => (
                  <li key={url}>
                    <a href={url} lang={l === lang ? undefined : l}>
                      {text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
