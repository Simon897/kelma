import { describe, expect, it } from "vitest";
import formRows from "../data/dizzjunarju/forms.json";
import rows from "../data/dizzjunarju/words.json";
import { attachForms, buildEntries, searchExact, type WordRow } from "../lib/dizzjunarju-book";
import { missedWord } from "../lib/missed-searches";

const ents = buildEntries(rows as WordRow[]);
attachForms(ents, formRows as string[]);
const missed = (q: string) => missedWord(searchExact(ents, q));

describe("missed dictionary searches", () => {
  it("doesn't report a search that found the word", () => {
    expect(missed("kelb")).toBeNull(); // a headword
    expect(missed("Kelb")).toBeNull();
    expect(missed("kotba")).toBeNull(); // a form of ktieb
    expect(missed("il-kelb")).toBeNull(); // with its article
    expect(missed("ssikka")).toBeNull(); // the other i-spelling
    expect(missed("dog")).toBeNull(); // an English meaning
  });

  it("reports a word the dictionary doesn't have, without its article", () => {
    expect(missed("blorfu")).toBe("blorfu");
    expect(missed("  Blorfu ")).toBe("blorfu");
    expect(missed("il-blorfu")).toBe("blorfu");
    expect(missed("blorf’")).toBe("blorf'");
  });

  it("skips short, long, junk and multi-word searches", () => {
    expect(missed("bl")).toBeNull();
    expect(missed("blorfublorfublorfublorfublorfu")).toBe("blorfublorfublorfublorfublorfu"); // 30 letters
    expect(missed("blorfublorfublorfublorfublorfux")).toBeNull(); // 31
    expect(missed("blorfu blorfa")).toBeNull();
    expect(missed("bcdfg")).toBeNull(); // no vowel
    expect(missed("blooorfu")).toBeNull(); // a letter three times running
    expect(missed("asdfasdf")).toBeNull(); // a keyboard row
    expect(missed("blorfu2")).toBeNull();
    expect(missed("<script>")).toBeNull();
    expect(missed("")).toBeNull();
  });
});
