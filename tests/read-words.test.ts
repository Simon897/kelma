import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import english from "../data/dizzjunarju/english-words.json";
import first from "../data/dizzjunarju/form-first.json";
import tags from "../data/dizzjunarju/form-tags.json";
import forms from "../data/dizzjunarju/forms.json";
import words from "../data/dizzjunarju/words.json";
import type { WordRow } from "../lib/dizzjunarju-book";
import { readLines, tidyText } from "../lib/read-words";
import { Reader } from "../lib/reader";
// @ts-expect-error a script, without types
import { englishWords } from "../scripts/build-english-words.mjs";
import { EXAMPLES, PIECE, pieces } from "../lib/speak";

const reader = new Reader(words as unknown as WordRow[], forms as string[], tags as string[], first as Record<string, string>, english);
const read = (text: string) => readLines(reader, tidyText(text));
const under = (text: string) => read(text).flat().map((w) => w.phrase ?? w.entries[0]?.short ?? w.kind);

describe("the words of a text, each with its meaning", () => {
  it("says what each word means in its form", () => {
    expect(under("Kemm jiswa dan, jekk jogħġbok?")).toEqual(["how much", "he/it costs", "this", "please"]);
    expect(under("Nista' nħallas bil-karta?")).toEqual(["I am able", "I pay", "by card"]);
    expect(under("Il-kotba tiegħi u l-ktieb")).toEqual(["the book (plural)", "my", "and", "the book"]);
    expect(under("It-tfal u żewġt itfal")).toEqual(["the children", "and", "two", "children"]);
    expect(under("bil-Malti")).toEqual(["with the Maltese language"]);
  });
  it("gives words that belong together the meaning they have together", () => {
    const text = "Kafè, “jekk  jogħġbok”!";
    const [, please] = read(text).flat();
    expect([please.pre, please.text, please.post, please.phrase]).toEqual(["“", "jekk  jogħġbok", "”!", "please"]);
    expect(text.slice(please.start, please.end)).toBe(please.text);
    expect(please.entries.map((e) => e.w)).toEqual(["jekk", "għoġob"]);
    expect(under("Jekk joghgbok ejja")).toHaveLength(2);
    expect(under("jekk, jogħġbok")).toHaveLength(2);
    expect(under("jekk jogħġbok")).toEqual(["please"]);
    expect(under("jekk\njogħġbok")).toEqual(["if", "he/it pleases you"]);
    // the letters may be missing, but not the words between
    expect(under("Jekk joghgbok")).toEqual(["please"]);
    expect(under("jekk dan jogħġbok")).toHaveLength(3);
  });
  it("tells a phrase from the same words with their plain meaning", () => {
    expect(under("X'ħin jiftaħ l-uffiċċju tal-posta?").at(-1)).toBe("the post office");
    expect(under("Uffiċċju tal-posta")).toEqual(["post office"]);
    expect(under("fuq il-karta, bil-karta")).toContain("with the paper");
    expect(under("Kull ħadd")).toEqual(["everyone"]);
    expect(under("Kull Ħadd")).toEqual(["every Sunday"]);
    expect(under("XI ĦADD")).toEqual(["someone"]);
    expect(under("xi Ħadd")).toHaveLength(2);
    expect(under("Ġie mill-ewwel.").at(-1)).toBe("straight away");
    expect(under("mill-ewwel, ta")[0]).toBe("straight away");
    for (const t of ["mill-ewwel darba", "mill-ewwel ta' Jannar", "mill-ewwel wieħed"]) expect(under(t)[0], t).toBe("from the first");
    expect(under("Nitilqu fl-erbgħa.")[1]).toBe("at four o'clock");
    expect(under("Nitilqu fl-erbgħa u nofs")[1]).toBe("at four");
    expect(under("fl-Erbgħa")[0]).not.toContain("o'clock");
    expect(under("fil-ħdax-il sena")[0]).not.toContain("o'clock");
    expect(under("Jien jisimni Simon")[1]).toBe("my name is");
    expect(under("X’jismek?")).toEqual(["what's your name"]);
    expect(under("Il-qattusa rieqda. Tqajjimhiex!")).toEqual(["the cat", "asleep", "don't wake her"]);
    expect(under("Ma tqajjimhiex.").at(-1)).toBe("you do not wake her/it");
    expect(under("Għandek raġun, tajjeb ħafna")).toEqual(["you are right", "very good"]);
  });
  it("keeps an article and punctuation with their word, and nothing of the text is lost", () => {
    const text = "“Il-ħanut (il-ġdid) magħluq!”\r\nMela, ejja — nimxu...\n\nBonġu.";
    const lines = read(text);
    expect(lines.map((l) => l.map((w) => w.pre + w.text + w.post))).toEqual([["“Il-ħanut", "(il-ġdid)", "magħluq!”"], ["Mela,", "ejja", "— nimxu..."], ["Bonġu."]]);
    const tidy = tidyText(text);
    for (const w of lines.flat()) expect(tidy.slice(w.start, w.end)).toBe(w.text);
  });
  it("tells a name from a word it can't find, with no meaning for either", () => {
    const [name, none] = read("Rajt lil Xqzwtrpl u blorbina").flat().filter((w) => !w.entries.length);
    expect([name.kind, none.kind]).toEqual(["name", "none"]);
  });
});

describe("English in a Maltese text", () => {
  it("is known as English, also after an article, and a name stays in one piece", () => {
    const text = "jien mort is-South Africa biex nara il-penguins";
    expect(under(text)).toEqual(["I", "I went", "South Africa", "to", "I see", "the penguins"]);
    const [, , name, , , birds] = read(text).flat();
    expect([name.kind, name.text, birds.kind]).toEqual(["name", "is-South Africa", "english"]);
    expect(text.slice(name.start, name.end)).toBe(name.text);
    expect(birds.entries.map((e) => e.w)).toEqual(["pengwin"]);
    expect(under("Il-boss tiegħi qalli sorry")).toEqual(["the boss", "my", "he/it said to me", "sorry"]);
    expect(under("Insejt il-phone fl-office").slice(1)).toEqual(["the phone", "in the office"]);
    expect(under("Grazzi, have a nice day!").slice(1)).toEqual(["have", "a", "nice", "day"]);
  });
  it("never takes a Maltese word, or one with a usual mistake", () => {
    expect(read("Ilbieraħ kin hemm ħafna nies ax kien bnin. Il-park, il-film u l-bank.").flat().filter((w) => w.kind === "english")).toEqual([]);
    for (const e of EXAMPLES) expect(read(e.text).flat().every((w) => w.kind !== "english"), e.text).toBe(true);
  });
  it("has the words of the search's English table", () => expect(english).toBe(englishWords()));
});

describe("the ready examples", () => {
  it("has a time for every word, in order, and a sound for each speed", () => {
    for (const e of EXAMPLES) {
      const n = read(e.text).flat().length;
      for (const [at, end] of [[e.at, ""], [e.slow, "-slow"]] as const) {
        if (!at) continue;
        expect(at, e.text).toHaveLength(n);
        expect([...at].sort((a, b) => a - b)).toEqual(at);
        expect(existsSync(`public/media/sentences/${e.sound}${end}.mp3`), e.sound + end).toBe(true);
      }
    }
  });
  it("includes the home page's sentence, which means the same there as on the page", () => {
    const home = [...readFileSync("components/malti/HomeMalti.tsx", "utf8").matchAll(/^ {2}\["(.+?)", "(.+?)"\],$/gm)];
    const text = home.map((m) => m[1]).join(" ");
    expect(EXAMPLES.map((e) => e.text)).toContain(text);
    expect(home.map((m) => m[2])).toEqual(under(text).map((x) => x.replace("he/it", "it")));
  });
});

describe("pieces for the voice", () => {
  const cut = (s: string, most?: number) => pieces(s, most).map(([a, b]) => s.slice(a, b));
  it("leaves a short text whole", () => expect(cut("Bonġu. Kif int?")).toEqual(["Bonġu. Kif int?"]));
  it("cuts at a sentence, else a comma, else a space, else anywhere", () => {
    expect(cut("Wieħed tnejn. Tlieta erbgħa.", 18)).toEqual(["Wieħed tnejn.", "Tlieta erbgħa."]);
    expect(cut("wieħed tnejn, tlieta erbgħa", 18)).toEqual(["wieħed tnejn,", "tlieta erbgħa"]);
    expect(cut("wieħed tnejn tlieta", 14)).toEqual(["wieħed tnejn ", "tlieta"]);
    expect(cut("a".repeat(25), 10).map((x) => x.length)).toEqual([10, 10, 5]);
  });
  it("never passes the limit or loses a letter", () => {
    const text = EXAMPLES.map((e) => e.text).join(" ").repeat(6);
    expect(cut(text).every((p) => p.length <= PIECE)).toBe(true);
    expect(cut(text).join("").replace(/\s/g, "")).toBe(text.replace(/\s/g, ""));
  });
  it("skips what has nothing to say", () => expect(cut(" ... \n — ")).toEqual([]));
});
