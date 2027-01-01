import { describe, expect, it } from "vitest";
import words from "../data/dizzjunarju/words.json";
import { plainMeaning } from "../lib/plain-meaning";

describe("a meaning as it is shown", () => {
  it("writes Ġabra's sb. and sth. out, with what follows them", () => {
    expect(plainMeaning("to write; to enrol sb.")).toBe("to write; to enrol somebody");
    expect(plainMeaning("to change sb.'s views on sth.; to enclose")).toBe("to change somebody's views on something; to enclose");
    expect(plainMeaning("to bless (sb. or sth.); to hand s.th. over")).toBe("to bless (somebody or something); to hand something over");
    expect(plainMeaning("water")).toBe("water");
  });
  it("leaves no short form in any meaning of the dictionary", () => {
    for (const [w, , gloss] of words as [string, string, string][]) expect(/\b(sb|sth|s\.th)\b/.test(plainMeaning(gloss)), w).toBe(false);
  });
});
