import { describe, expect, it } from "vitest";
import added from "../data/source/dizzjunarju-added.json";
import { homeWords, recentWords, SHOWCASE } from "../lib/recent-words";

describe("the home page's new words", () => {
  it("shows the word that was added, not an older one spelt the same", () => {
    // every added word with a meaning of its own: mela is "so", not mela "to fill"
    const meanings = new Map<string, string[]>();
    for (const { word, meaning } of added as { word: string; meaning?: string }[])
      if (meaning) meanings.set(word, [...(meanings.get(word) ?? []), meaning.split(";")[0].trim()]);
    const recent = recentWords(added.length); // all of them: mela moves back with every batch
    expect(recent.length).toBeGreaterThan(800);
    expect(recent.find((w) => w.word === "mela")?.meaning).toBe("so");
    const wrong = recent.filter((w) => meanings.has(w.word) && !meanings.get(w.word)!.includes(w.meaning));
    expect(wrong).toEqual([]);
  });

  it("shows the showcase words only until a later word is added", () => {
    const newest = recentWords();
    const until = { ...newest[0], word: SHOWCASE.until };
    expect(homeWords([until]).map((w) => w.word)).toEqual(SHOWCASE.words);
    const later = [{ ...newest[0], word: "kelma ġdida" }, until];
    expect(homeWords(later)).toBe(later);
  });
});
