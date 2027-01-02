import { describe, expect, it } from "vitest";
import raw from "../data/source/idioms.json";
import { findIdioms } from "../lib/idiom-search";
import { homeIdiom, IDIOMS, idiomPage, idiomWord, isSource, TOPICS, type IdiomRow } from "../lib/idioms";
import { DRAFTS, IDIOMS_ON } from "../lib/site";

const all = raw as unknown as (IdiomRow & { example: string[]; note?: string[]; source?: string; words: string[]; approved: boolean })[];
const found = (q: string) => findIdioms(all, q).map((r) => r.slug);

describe("idioms and sayings", () => {
  it("only the approved ones are shown, except on the test site", () => {
    expect(IDIOMS.length).toBe(DRAFTS ? all.length : all.filter((i) => i.approved).length);
    expect(IDIOMS_ON, "IDIOMS_ON in lib/site.ts has to follow what is approved").toBe(IDIOMS.length > 0);
    expect(idiomPage("nothing-like-this")).toBeNull();
  });
  it("each has an address of its own, and everything in both languages", () => {
    expect(new Set(all.map((i) => i.slug)).size).toBe(all.length);
    expect(new Set(all.map((i) => i.mt)).size).toBe(all.length);
    for (const i of all) {
      expect(i.slug, i.mt).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(["idiom", "proverb"], i.slug).toContain(i.kind);
      expect(TOPICS, i.slug).toContain(i.topic);
      for (const pair of [i.meaning, i.example, ...(i.note ? [i.note] : [])]) {
        expect(pair.length, i.slug).toBe(2);
        for (const x of pair) expect(x.trim(), i.slug).not.toBe("");
      }
      expect(i.literal, i.slug).not.toBe("");
      if (i.source) expect(isSource(i.source), i.slug).toBe(true);
    }
  });
  it("every word it links to is in the dictionary", () => {
    expect(all.flatMap((i) => i.words.filter((w) => !idiomWord(w)).map((w) => `${i.slug}: ${w}`))).toEqual([]);
  });
  it("the search finds them in Maltese, with or without its letters, and in English", () => {
    expect(found("faham")).toContain("ghandu-l-faham-miblul");
    expect(found("FAĦAM miblul")[0]).toBe("ghandu-l-faham-miblul");
    for (const q of ["every little helps", "angry", "money", "qalb", "flus", "baħar"]) expect(found(q).length, q).toBeGreaterThan(0);
    expect(all.find((i) => i.slug === found("every little helps")[0])?.english).toMatch(/every little helps/i);
    expect(found("xyzxyz")).toEqual([]);
    expect(found(" ").length).toBe(all.length);
  });
  it("the home page has a new one every Monday in Malta, a year without repeating", () => {
    const on = (iso: string) => homeIdiom(new Date(iso))?.slug;
    expect(on("2027-01-03T22:59:00Z")).toBe("ghandu-l-faham-miblul");
    expect(on("2027-01-03T23:01:00Z")).toBe("qam-mas-serduk");
    const year = Array.from({ length: 52 }, (_, n) => homeIdiom(new Date(Date.UTC(2026, 11, 28 + n * 7, 12)))!);
    expect(new Set(year.map((i) => i.slug)).size).toBe(52);
    for (const i of year) expect(i.mt.length, i.mt).toBeLessThan(40);
  });
});
