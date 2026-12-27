import { describe, expect, it } from "vitest";
import { href } from "../lib/routes";
import { tabOf } from "../lib/tabs";

describe("the tabs at the foot of a phone's screen", () => {
  it("names the part of the site a page belongs to, in both languages", () => {
    for (const lang of ["mt", "en"] as const) {
      expect(tabOf(href("home", lang), lang)).toBe("dictionary");
      expect(tabOf(href("malti", lang), lang)).toBe("malti");
      for (const p of ["myWords", "about", "privacy"] as const) expect(tabOf(href(p, lang), lang)).toBe("");
    }
    expect(tabOf("/dizzjunarju/ktieb", "mt")).toBe("dictionary");
    expect(tabOf("/dizzjunarju/a-z/b/2/", "mt")).toBe("dictionary");
    expect(tabOf("/malti/", "mt")).toBe("malti");
  });

  it("leaves the games, their pages, the word test and the big book alone", () => {
    for (const lang of ["mt", "en"] as const)
      for (const p of ["kelma", "how", "sellum", "sellumHow", "gherq", "gherqHow", "fil", "history", "wordTest", "dizzjunarju"] as const) expect(tabOf(href(p, lang), lang)).toBeNull();
    expect(tabOf("/prototip/triq", "mt")).toBeNull();
  });
});
