import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GAMES, isOffered, type GameKey } from "../lib/carousel";
import { t } from "../lib/i18n";
import { shows } from "../lib/history-days";
import { pageMetadata } from "../lib/metadata";
import { INDEXED } from "../lib/routes";
import { allDone } from "../lib/today";

const ALL: GameKey[] = ["gherq", "kelma", "sellum", "fil"];
const about = readFileSync(new URL("../components/AboutPage.tsx", import.meta.url), "utf8");
const NUMBER: Record<number, { mt: string; en: string }> = {
  3: { mt: "tliet logħbiet", en: "three daily word games" },
  4: { mt: "erba&rsquo; logħbiet", en: "four daily word games" },
};

// The texts that name or count the games follow GAMES in lib/carousel.ts.
describe("the games the site offers", () => {
  it.each(["mt", "en"] as const)("are the ones the descriptions name (%s)", (lang) => {
    const d = t(lang);
    for (const text of [d.siteDescription, d.seoDescriptions.home])
      for (const g of ALL) expect(text.includes(d.wordGames[g]), `${d.wordGames[g]} in "${text}"`).toBe(isOffered(g));
  });
  it("are the ones the About page lists and counts, in both languages", () => {
    for (const g of ALL) expect(about.split(`page="${g}" lang={lang}`).length - 1, g).toBe(isOffered(g) ? 2 : 0);
    expect(about).toContain(NUMBER[GAMES.length].mt);
    expect(about).toContain(NUMBER[GAMES.length].en);
  });
  it("are the ones in the sitemap, and the ones 'all done today' waits for", () => {
    for (const g of ALL) expect(INDEXED.includes(g), g).toBe(isOffered(g));
    const p = { gherq: "done", kelma: "done", sellum: "done", fil: "none" } as const;
    expect(allDone(p)).toBe(!isOffered("fil"));
    expect(allDone({ ...p, sellum: "partial" })).toBe(false);
  });
  it("are the ones search engines may index", () => {
    for (const page of ["(mt)", "(en)/en"]) {
      const source = readFileSync(new URL(`../app/${page}/kobba/page.tsx`, import.meta.url), "utf8");
      expect(source, page).toContain('{ noindex: !isOffered("fil") }');
    }
    expect(pageMetadata("fil", "mt", "Kobba", { noindex: true }).robots).toMatchObject({ index: false });
  });
  it("leave a played Kobba in the history", () => {
    const h = { "2026-12-22": { fil: { found: 7, total: 7, solved: true } } };
    expect(shows("fil", h, "2026-12-22")).toBe(true);
    expect(shows("fil", h, "2026-12-23")).toBe(isOffered("fil"));
    expect(shows("kelma", h, "2026-12-23")).toBe(true);
  });
});
