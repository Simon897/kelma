import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import words from "../data/dizzjunarju/words.json";
import { WORD_TOTAL } from "../lib/site";

// "Over 20,000 words" stays true as words are added (the user, 2026-12-26).
describe("the dictionary's size, wherever the site mentions it", () => {
  it("is the number of entries, rounded down to a whole thousand", () => {
    const rounded = (Math.floor(words.length / 1000) * 1000).toLocaleString("en-GB");
    expect(WORD_TOTAL, "Update WORD_TOTAL in lib/site.ts, then redraw the share picture (the note there says how)").toBe(rounded);
  });

  it("is the number in the Dizzjunarju's share picture", () => {
    const drawn = JSON.parse(readFileSync("scripts/share-images/drawn.json", "utf8"));
    expect(drawn.words, "Run: node scripts/share-images/render.mjs dizzjunarju").toBe(WORD_TOTAL);
  });

  it("is never typed by hand in the texts", () => {
    for (const file of ["lib/i18n/en.ts", "lib/i18n/mt.ts", "components/AboutPage.tsx", "scripts/share-images/template.html"]) {
      expect(readFileSync(file, "utf8").match(/(over|aktar minn) \d+,000/gi), file).toBeNull();
    }
  });
});
