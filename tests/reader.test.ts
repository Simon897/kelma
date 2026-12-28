import { describe, expect, it } from "vitest";
import first from "../data/dizzjunarju/form-first.json";
import tags from "../data/dizzjunarju/form-tags.json";
import forms from "../data/dizzjunarju/forms.json";
import words from "../data/dizzjunarju/words.json";
import added from "../data/source/dizzjunarju-added.json";
import type { WordRow } from "../lib/dizzjunarju-book";
import { Reader, formNotes, tokens } from "../lib/reader";

const rows = words as unknown as WordRow[];
const reader = new Reader(rows, forms, tags, first);
/** The first word found behind each word of a text. */
const read = (text: string) => reader.read(text).flatMap((x) => (x.look ? [x.look.hits[0] ? rows[x.look.hits[0].i][0] : x.look.kind] : []));

it("keeps the person and tense of a joined entry's forms (jingħad, from nqal, now ntqal)", () => {
  for (const [w, form, tag] of [["ntqal", "jingħad", "I3sm"], ["qal", "għidt", "P1s"], ["uża", "wżajt", "P1s"], ["nxtara", "jinxtara", "I3sm"]]) {
    const i = rows.findIndex((r) => r[0] === w);
    expect(tags[i].split(" ")[forms[i].split(" ").indexOf(form)].split("."), `${w}: ${form}`).toContain(tag);
  }
});

describe("the text reader", () => {
  it("has a tag for every form, or none for the row", () => {
    expect(tags).toHaveLength(forms.length);
    expect(forms.filter((f, i) => tags[i] && tags[i].split(" ").length !== f.split(" ").length)).toEqual([]);
  });
  it("keeps every character of the text", () => {
    for (const text of ["Id-dar tan-nanna, ħdejn il-baħar.\n\n“B'mod” sabiħ — 3-il kelma! x’inhu", "", "il-", "  \n "]) expect(tokens(text).map((x) => x.t).join("")).toBe(text);
  });
  it("finds words behind articles, forms and endings", () => {
    expect(read("Id-dar tan-nanna hija ħdejn il-baħar.")).toEqual(["dar", "nanna", "hija", "ħdejn", "baħar"]);
    expect(read("Il-kotba")).toEqual(["ktieb"]);
    expect(read("jiktbu")).toEqual(["kiteb"]);
  });
  it("shows the everyday words with an ending under their own meaning", () => {
    for (const a of added.filter((x) => x.note.startsWith("Everyday forms of 2026-12-26")))
      expect(rows[reader.look(a.word).hits[0].i][2], a.word).toBe(a.meaning);
  });
  it("keeps the other readings of a word spelt like an everyday one", () => {
    const meanings = (w: string) => reader.look(w).hits.map((h) => rows[h.i][0] + " " + rows[h.i][1]);
    expect(meanings("qablu")).toContain("qabel v."); // they agreed
    expect(meanings("waqtiet")).toContain("waqt n.m."); // moments
    expect(meanings("sinjura")).toContain("sinjur aġġ."); // a rich woman
  });
  it("reads a describing word after ġie, and says who does the verb in either spelling", () => {
    const first = (text: string) => rows[reader.read(text).filter((x) => x.look).at(-1)!.look!.hits[0].i].slice(0, 2);
    expect(first("ġie ippruvat")).toEqual(["ippruvat", "aġġ."]);
    expect(first("ma ġiex ippruvat")).toEqual(["ippruvat", "aġġ."]);
    expect(first("ġie iffurmat")).toEqual(["iffurmat", "aġġ."]);
    for (const w of ["jipprovaw", "jippruvaw"]) expect(formNotes(reader.look(w).hits[0].tags), w).toEqual([{ kind: "present", who: ["3p"] }]);
  });
  it("says what it isn't sure of", () => {
    const kind = (text: string) => reader.read(text).find((x) => x.look)!.look!.kind;
    expect(kind("hobz")).toBe("guess");
    expect(kind("Marija marret.")).toBe("name");
    expect(kind("xqzwtrpl")).toBe("none");
    expect(reader.read("Rajt lil Xqzwtrpl").at(-1)!.look!.kind).toBe("name");
  });
  it("knows articles and prepositions typed without their hyphen or apostrophe", () => {
    expect(read("it tiegiega ma kelliex bajd illum")).toEqual(["il-", "tiġieġa", "ma", "kellu", "bajd", "illum"]);
    expect(read("fit triq")).toEqual(["fil-", "triq"]);
    expect(read("id dar")).toEqual(["il-", "dar"]);
    expect(read("b mod")).toEqual(["bi", "mod"]);
    // and leaves alone the words they look like
    expect(read("id tiegħi")[0]).toBe("id");
    expect(read("lil Marija")[0]).toBe("lil");
    expect(read("sar raġel")[0]).toBe("sar");
    expect(read("min nesa")[0]).toBe("min");
    expect(read("ma nafx")[0]).toBe("ma");
    expect(read("dan nies")[0]).toBe("dan");
  });
  it("finds words with the usual mistakes, and says they are spelt differently", () => {
    const wrong = { Ghandi: "għandi", nitgħalem: "tgħallem", għandom: "għandhom", rajtom: "ra", karozi: "karozza", biex: "biex", zmien: "żmien", tieghi: "tiegħi", shabi: "sieħeb", kelb: "kelb", ittifel: "tifel", bmod: "mod", ed: "qed", ija: "hija", "ta`": "ta'", grazi: "grazzi" };
    for (const [w, right] of Object.entries(wrong)) expect([w, read(w + " u")[0]]).toEqual([w, right]);
    expect(reader.read("ittifel")[0].look!.hits[0].written).toBe("it-tifel");
    expect(reader.read("nitgħalem")[0].look!.kind).toBe("guess");
  });
  it("finds words from posts, further from their spelling, and says it is guessing", () => {
    // the first two are the user's, from Facebook groups; the rest are of the same kinds
    const wrong = { klinik: "klinika", issottomejt: "issottometta", Issottomejt: "issottometta", tattik: "tattika", kritik: "kritika", floppozizjoni: "oppożizzjoni", laffarjiet: "affari", hajghamel: "għamel", igiferi: "jiġifieri", jitghalmuwa: "tgħallem", "xogħil": "xogħol" };
    for (const [w, right] of Object.entries(wrong)) {
      const { kind, hits } = reader.read(w + " u")[0].look!;
      expect([w, rows[hits[0]?.i]?.[0], kind]).toEqual([w, right, "guess"]);
    }
    expect(reader.look("hajghamel").hits[0].written).toBe("ħa jagħmel");
  });
  it("keeps names as names, and an ending that fits as an ending", () => {
    for (const w of ["malta", "Buttigieg", "Camilleri", "Farrugia"]) expect([w, reader.read(w + " u")[0].look!.kind]).toEqual([w, "name"]);
    for (const [w, right] of [["missierik", "missier"], ["ħajtik", "ħajt"]]) expect([w, read(w)[0], reader.look(w).hits[0].near]).toEqual([w, right, undefined]);
    expect(reader.look("country").kind).toBe("none");
  });
  it("keeps a word that is written correctly first", () => {
    expect(read("semma isem")).toEqual(["semma", "isem"]);
    expect(read("il-kolla")).toEqual(["kolla"]);
    expect(read("lima tal-ħadid")[0]).toBe("lima");
  });
  it("explains a form", () => {
    const hit = reader.read("jiktbu")[0].look!.hits[0];
    expect(formNotes(hit.tags)).toEqual([{ kind: "present", who: ["3p"] }]);
    expect(formNotes(["P1s", "P2s", "pl"])).toEqual([{ kind: "pl" }, { kind: "past", who: ["1s", "2s"] }]);
  });
  it("says not for every negative form the dictionary lists", () => {
    const first = (w: string) => reader.look(w).hits[0];
    for (const [w, form, tags] of [["stajtx", "stajt", ["P1s", "P2s"]], ["jistax", "jista'", ["I3sm"]], ["kinitx", "kienet", ["P3sf"]], ["ridniex", "ridna", ["P1p"]], ["qalx", "qal", ["P3sm"]], ["iridx", "jrid", ["I3sm"]]] as const)
      expect([w, first(w).form, first(w).tags, first(w).parts]).toEqual([w, form, tags, ["not"]]);
    expect(first("stajttx")).toMatchObject({ near: true, parts: ["not"], written: "stajtx" });
    expect(first("lemaħx")).toMatchObject({ tags: ["P3sm"], parts: ["not"] }); // not listed, only its verb
    const last = reader.read("M'għadux").at(-1)!.look!.hits[0];
    expect(rows[last.i].slice(0, 2)).toEqual(["għad", "avv."]);
    // verbs of their own that end in x, and words that aren't negative
    for (const w of ["jfittex", "ifittex", "lixx", "xemx", "torox", "aktarx"]) expect([w, first(w).parts]).toEqual([w, undefined]);
    const silent: string[] = [];
    forms.forEach((f, i) => f.split(" ").forEach((w, k) => {
      const tag = tags[i]?.split(" ")[k];
      if (rows[i][1] !== "v." || rows[i][0].endsWith("x") || !w.endsWith("x") || (tag && tag !== "-")) return;
      const hit = reader.look(w).hits.find((h) => h.i === i);
      if (hit && !hit.parts?.includes("not")) silent.push(w);
    }));
    expect(silent).toEqual([]);
  });
  it("copes with odd text", () => {
    expect(reader.read("The constructor is here.").some((t) => t.t === "constructor")).toBe(true);
    expect(read("żmien ċar".normalize("NFD"))).toEqual(["żmien", "ċar"]); // letters copied as a letter and a dot
    expect(reader.read("qwrtzx".repeat(3000))[0].look!.kind).toBe("none");
  });
  it("says what a worked-out loan verb form is", () => {
    const hit = reader.read("nabolixxi")[0].look!.hits[0];
    expect(formNotes(hit.tags)).toEqual([{ kind: "present", who: ["1s"] }]);
  });
});
