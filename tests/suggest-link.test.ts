import { describe, expect, it } from "vitest";
import { reportedWord, reportHref } from "../lib/suggest-link";

const hashOf = (link: string) => new URL(link, "https://kelmtejn.mt").hash;

describe("the link that reports a mistake in a word", () => {
  it("fills in the word as spelt, with its number", () => {
    expect(reportedWord(hashOf(reportHref("mt", "qalb")))).toBe("qalb");
    expect(reportedWord(hashOf(reportHref("en", "għajn", 2)))).toBe("għajn²");
    expect(reportedWord(hashOf(reportHref("mt", "x'aktarx", 12)))).toBe("x'aktarx¹²");
  });
  it("opens the dictionary in the reader's language", () => {
    expect(reportHref("mt", "qalb")).toMatch(/\/dizzjunarju#/);
    expect(reportHref("en", "qalb")).toMatch(/\/en\/[a-z]+#/);
  });
  it("ignores any other address", () => {
    for (const h of ["", "#suggest", "#suggest=", "#suggest=%E0%A4%A"]) expect(reportedWord(h)).toBeNull();
  });
});
