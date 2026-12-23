import { describe, expect, it } from "vitest";
import { rootLetters } from "../lib/root-letters";

describe("rootLetters", () => {
  it("finds the root in order", () => {
    expect(rootLetters("ktieb", "k-t-b")).toEqual([0, 1, -1, -1, 2]);
    expect(rootLetters("għarfien", "għ-r-f")).toEqual([0, 1, -1, 2, 3, -1, -1, -1]);
  });
  it("skips a prefix that repeats a root letter", () => {
    expect(rootLetters("tektib", "k-t-b")).toEqual([-1, -1, 0, 1, -1, 2]);
    expect(rootLetters("kittieb", "k-t-b")).toEqual([0, -1, -1, 1, -1, -1, 2]);
  });
  it("keeps what is left of a weak root, and copes with none", () => {
    expect(rootLetters("kien", "k-w-n")).toEqual([0, -1, -1, 2]);
    expect(rootLetters("qattus", "")).toEqual([-1, -1, -1, -1, -1, -1]);
  });
});
