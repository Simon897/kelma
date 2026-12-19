import { describe, expect, it } from "vitest";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { pageMetadata } from "../lib/metadata";
import { LAUNCHED } from "../lib/site";

// Before launch the site is live but not to be found (lib/site.ts, LAUNCHED).
describe("launch switch", () => {
  it("pages are indexed only once the site has launched", () => {
    for (const page of ["home", "kelma", "dizzjunarju"] as const)
      for (const lang of ["mt", "en"] as const) expect(pageMetadata(page, lang).robots).toMatchObject({ index: LAUNCHED });
  });
  it("pages marked noindex stay out of search after launch too", () => {
    expect(pageMetadata("home", "mt", undefined, { noindex: true }).robots).toMatchObject({ index: false });
  });
  it("robots.txt allows crawling (so the noindex is seen) and names the sitemap only after launch", () => {
    const r = robots();
    expect(r.rules).toMatchObject({ userAgent: "*", allow: "/" });
    expect(Boolean(r.sitemap)).toBe(LAUNCHED);
  });
  it("the sitemap lists pages only after launch", () => {
    expect(sitemap().length > 0).toBe(LAUNCHED);
  });
});
