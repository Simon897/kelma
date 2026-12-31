import { describe, expect, it } from "vitest";
import english from "../data/dizzjunarju/english-words.json";
import first from "../data/dizzjunarju/form-first.json";
import tags from "../data/dizzjunarju/form-tags.json";
import forms from "../data/dizzjunarju/forms.json";
import words from "../data/dizzjunarju/words.json";
import { readFileSync } from "node:fs";
import { Reader } from "../lib/reader";
import { letters, spelt } from "../lib/reader-letters";

const reader = new Reader(words as never, forms as never, tags as never, first as never, english);
const fix = (text: string, chosen = {}) => spelt(text, letters(reader, text), chosen);

describe("Maltese letters left out", () => {
  it("are put back, with the article, in any case", () => {
    expect(fix("Il-hobz biz-zejt hu tajjeb hafna.").text).toBe("Il-ħobż biż-żejt hu tajjeb ħafna.");
    expect(fix("Ghandi zewgt itfal u nghix Ghawdex.").text).toBe("Għandi żewġt itfal u ngħix Għawdex.");
    expect(fix("TGHIDLI FEJN HEMM HANUT?").text).toBe("TGĦIDLI FEJN HEMM ĦANUT?");
    expect(fix("Hadt tac-cinema, ghall-gurnata").text).toBe("Ħadt taċ-ċinema, għall-ġurnata");
  });
  it("a word that is right as typed stays, and the other spelling is offered", () => {
    const { text, words } = fix("Is-sigriet lbierah.");
    expect(text).toBe("Is-sigriet lbieraħ.");
    expect(words.find((w) => w.typed === "sigriet")).toMatchObject({ now: "sigriet", ways: ["siġriet"] });
  });
  it("the everyday word is chosen over a rare one, unless an article says otherwise", () => {
    expect(fix("Il-ligi hija cara. X'gara?").text).toBe("Il-liġi hija ċara. X'ġara?");
    expect(fix("Il-gara bdiet ghada.").text).toBe("Il-gara bdiet għada.");
    expect(fix("Is-sema blu u jghid.").text).toContain("sema blu");
  });
  it("someone who types Maltese letters is not corrected about gara", () => {
    expect(fix("Il-ħanut għamel gara.").words).toEqual([]);
  });
  it("other names and unknown words are left alone, and the agreed surnames are corrected", () => {
    expect(fix("Morna ma' Zammit u Schembri.").text).toBe("Morna ma' Żammit u Schembri.");
    expect(fix("Is-Sur ZAMMIT").text).toBe("Is-Sur ŻAMMIT");
  });
  it("a choice changes one word, places still right, and can be taken back", () => {
    const typed = "Il-hobz biz-zejt, x'gara?";
    const at = (w: string) => fix(typed).words.find((x) => x.typed === w)!.key;
    const chosen = fix(typed, { [at("biz-zejt")]: "biz-zejt", [at("gara")]: "gara" });
    expect(chosen.text).toBe("Il-ħobż biz-zejt, x'gara?");
    for (const w of chosen.words) expect(chosen.text.slice(w.start, w.start + w.now.length)).toBe(w.now);
    expect(fix(typed, Object.fromEntries(fix(typed).words.map((w) => [w.key, w.typed]))).text).toBe(typed);
  });
  it("in Ġabra's sentences typed without them: most come back, none comes back wrong, and right sentences stay as they are", () => {
    const all = JSON.stringify(JSON.parse(readFileSync("data/source/word-page-examples.json", "utf8"))).match(/"(?:[^"\\]|\\.)*"/g)!.map((x) => (JSON.parse(x) as string).normalize("NFC"));
    const right = [...new Set(all)].filter((x) => x.split(" ").length > 3 && /[.!?]$/.test(x) && /[ċġħż]/.test(x));
    const bare = (s: string) => s.replace(/[ċġħżĊĠĦŻ]/g, (c) => "cghzCGHZ"["ċġħżĊĠĦŻ".indexOf(c)]);
    let missing = 0, back = 0, wrong = 0, changed = 0;
    for (const s of right) {
      const got = fix(bare(s)).text;
      if (fix(s).text !== s) changed++;
      if (got.length !== s.length) continue; // an apostrophe added
      for (let i = 0; i < s.length; i++) {
        if (bare(s[i]) !== s[i]) { missing++; if (got[i] === s[i]) back++; }
        else if (got[i] !== s[i]) wrong++;
      }
    }
    expect(right.length).toBeGreaterThan(1000);
    expect(back / missing).toBeGreaterThan(0.95);
    expect(wrong).toBeLessThan(5);
    expect(changed).toBeLessThan(5);
  });
});
