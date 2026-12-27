// What a verb form means, for the search (lib/verb-meaning.ts, and explainForm in lib/dizzjunarju-book.ts).
import { describe, expect, it } from "vitest";
import tags from "../data/dizzjunarju/form-tags.json";
import forms from "../data/dizzjunarju/forms.json";
import rows from "../data/dizzjunarju/words.json";
import { attachForms, buildEntries, explainForm, searchExact, type WordRow } from "../lib/dizzjunarju-book";
import { conjugate, firstVerb, readings } from "../lib/verb-meaning";
import { findWords } from "../lib/word-find";

const ents = buildEntries(rows as unknown as WordRow[]);
attachForms(ents, forms as string[], tags as string[]);
const means = (typed: string, w: string, hn = 0) => explainForm(ents.find((e) => e.w === w && e.hn === hn && e.pos === "v.")!, typed);

describe("what a verb form means", () => {
  it("says who and when, with every reading", () => {
    expect(means("ktibt", "kiteb")).toBe("“I wrote” or “you wrote” (one person)");
    expect(means("ktibtu", "kiteb")).toBe("“you wrote” (several people)");
    expect(means("tikteb", "kiteb")).toBe("“you write” (one person) or “she/it writes”");
    expect(means("ikteb", "kiteb")).toBe("“write!” (to one person)");
    expect(means("telgħet", "tela'")).toBe("“she/it went up”");
    expect(means("qalet", "qal", 1)).toBe("“she/it said”");
    expect(means("jkun", "kien")).toBe("“he/it is, will be”");
    expect(means("xita", "xita", 1)).toBe("“it rained”");
  });

  it("explains the headword, which is also the order where no other form is listed for it", () => {
    expect(means("kiteb", "kiteb")).toBe("“he/it wrote”");
    expect(means("nkiteb", "nkiteb")).toBe("“he/it was written”");
    expect(means("għallem", "għallem")).toMatch(/^“he\/it taught.*” or “teach.*!” \(to one person\)$/);
  });

  it("knows a form without its Maltese letters, with i for j, and after a short word", () => {
    expect(means("hareg", "ħareġ")).toBe(means("ħareġ", "ħareġ"));
    expect(means("irid", "ried")).toBe("“he/it wants”");
    expect(means("x'ktibt", "kiteb")).toBe(means("ktibt", "kiteb"));
  });

  it("says nothing of a misspelling, an English word or another kind of word", () => {
    expect(means("ktibbt", "kiteb")).toBe("");
    expect(means("write", "kiteb")).toBe("");
    for (const typed of ["kotba", "ktieb", "dog"]) {
      const r = searchExact(ents, typed);
      expect(explainForm(ents[r.hits[0]], typed), typed).toBe("");
    }
    expect(findWords(ents, "ktibt").found[0]).toMatchObject({ w: "kiteb", means: "“I wrote” or “you wrote” (one person)" });
    expect(findWords(ents, "kotba").found[0].means).toBeUndefined();
  });

  it("puts the first meaning into English", () => {
    expect(firstVerb("to retract, take back; to withdraw")).toBe("retract");
    expect(firstVerb("(with ruħu) to lend oneself to")).toBe("lend oneself to");
    expect(firstVerb("going; going to")).toBe("");
    expect(conjugate("compare and contrast", "past", "3p")).toBe("compared and contrasted");
    expect(conjugate("lose one's temper", "present", "3sf")).toBe("loses her temper");
    expect(conjugate("be thrown", "past", "1p")).toBe("were thrown");
    expect(conjugate("stop sth.", "past", "1s")).toBe("stopped something");
    expect(readings("to carry", ["I3sm"])).toEqual([{ text: "he/it carries" }]);
    expect(conjugate("travel", "past", "1s")).toBe("travelled");
    expect(conjugate("open", "past", "1s")).toBe("opened");
  });

  it("makes whole phrases of every verb's meaning", () => {
    for (const e of ents.filter((x) => x.pos === "v."))
      for (const r of readings(e.gloss, ["P1s", "P3sf", "I3sm", "I2p", "M2s"])) expect(`${e.w}: ${r.text}`).not.toMatch(/undefined|\bone's|\boneself|\bsb\b|\bsth\b|[;(]|\s\s/);
  });
});
