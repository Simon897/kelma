import { describe, expect, it } from "vitest";
import list from "../data/source/sensitive-words.json";
import words from "../data/dizzjunarju/words.json";
import { sensitive, validateSensitive, type Featured } from "../lib/sensitive-words";
import { wordPageData } from "../lib/word-page";

const rule = sensitive(list);
const none: Featured = { wordOfDay: [], kelma: [], sellum: [], gherq: [], kobba: [] };

describe("sensitive words", () => {
  it("lists only words and senses the dictionary has, so a respelling or a new meaning can't slip past", () => {
    const rows = words as unknown as [string, string, string][];
    const spelt = new Set(rows.map((r) => r[0]));
    for (const w of Object.values(list.never).flat()) expect(spelt, w).toContain(w);
    for (const [w, senses] of Object.entries(list.senses)) {
      const own = rows.filter((r) => r[0] === w).flatMap((r) => r[2].split(";").map((s) => s.trim()));
      for (const s of senses) expect(own, w).toContain(s);
    }
  });

  it("takes out only the sensitive sense", () => {
    expect(rule.clean("SAĦĦAN", "to warm up; to anger; to arouse sexually")).toBe("to warm up; to anger");
    expect(rule.clean("rada'", "to suck; to be the victim of a prank or a bad situation (colloquial; vulgar)")).toBe("to suck");
    expect(rule.clean("ktieb", "book; rape")).toBe("book; rape");
    expect(rule.never("QAĦBA")).toBe(true);
    expect(rule.never("terroriżmu")).toBe(false);
  });

  it("fails the data check when a coming puzzle or the word of the day features one, but not a played puzzle", () => {
    const ladder = (day: number) => ({ day, start: "FOLLA", target: "QAĦBA", example: ["FOLLA", "QAĦBA"] });
    expect(validateSensitive(rule, { ...none, sellum: [ladder(38)] })).toEqual([]);
    expect(validateSensitive(rule, { ...none, sellum: [ladder(144)] })).toHaveLength(1);
    expect(validateSensitive(rule, { ...none, wordOfDay: [{ word: "toqbi", gloss: "" }] })).toHaveLength(1);
    expect(validateSensitive(rule, { ...none, gherq: [{ day: 200, words: [{ word: "SAĦNA", gloss: "anger; sexual arousal" }] }] })).toHaveLength(1);
  });

  it("isn't offered as a related word beside an ordinary one", () => {
    for (const w of ["omosesswali", "deroga", "burdell", "faħxi", "traffiku"]) {
      const page = wordPageData(w)!;
      expect([...page.near, ...page.sameMeaning].filter(([other]) => rule.never(other)), w).toEqual([]);
    }
    expect(wordPageData("omosesswali")!.near.length).toBeGreaterThan(0);
  });

  it("shows no example sentence for them, and keeps their pages", () => {
    expect(wordPageData("tortura")?.meanings).toEqual(["torture"]);
    expect(wordPageData("tortura")?.examples).toEqual([]);
    expect(wordPageData("pastizz")?.examples.length).toBeGreaterThan(0);
  });
});
