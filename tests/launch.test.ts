import { describe, expect, it } from "vitest";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { pageMetadata } from "../lib/metadata";
import { LAUNCHED } from "../lib/site";

describe("titles in search results", () => {
  it("say what the dictionary and each game are, differently in each language, and fit", () => {
    const all = (["dizzjunarju", "kelma", "sellum", "gherq", "fil"] as const).flatMap((p) => (["mt", "en"] as const).map((l) => (pageMetadata(p, l).title as { absolute: string }).absolute));
    expect(new Set(all).size).toBe(10);
    expect(all).toContain("Maltese–English dictionary · Kelmtejn");
    for (const title of all) expect(title.length).toBeLessThanOrEqual(60);
    // a page kept out of search keeps the title it was given
    expect(pageMetadata("dizzjunarju", "mt", "Kliem antik", { noindex: true }).title).toEqual({ absolute: "Kliem antik · Kelmtejn" });
  });
});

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
