import { describe, expect, it } from "vitest";
import { counted } from "../lib/counted";
import { gherqShareText } from "../lib/gherq/game";
import { mt } from "../lib/i18n/mt";

const points = (n: number) => counted(n, "punti", "punt");

describe("a number with its noun in Maltese (the user, 2026-12-25)", () => {
  it("is plural from 2 to 10, then singular, with -il from 11 to 19", () => {
    expect([0, 2, 5, 10].map(points)).toEqual(["0 punti", "2 punti", "5 punti", "10 punti"]);
    expect([11, 12, 19].map(points)).toEqual(["11-il punt", "12-il punt", "19-il punt"]);
    expect([20, 25, 100].map(points)).toEqual(["20 punt", "25 punt", "100 punt"]);
    expect([103, 112, 120].map(points)).toEqual(["103 punti", "112-il punt", "120 punt"]);
  });

  it("is used by the games' lines", () => {
    expect(mt.nextStar(1)).toBe("Stilla oħra b'punt wieħed");
    expect(mt.nextStar(12)).toBe("Stilla oħra fi 12-il punt");
    expect(mt.routesCount(3)).toBe("Kien hemm 3 rotot");
    expect(mt.routesCount(25)).toBe("Kien hemm 25 rotta");
    const share = (hints: number) => gherqShareText({ day: 0, root: ["K", "T", "B"], stars: 3, found: 5, total: 9, hints, lang: "mt", link: "" }).split("\n").at(-2);
    expect([1, 3, 12].map(share)).toEqual(["1 ħjiel", "3 ħjilijiet", "12-il ħjiel"]);
  });
});
