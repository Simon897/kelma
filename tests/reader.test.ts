import { describe, expect, it } from "vitest";
import first from "../data/dizzjunarju/form-first.json";
import tags from "../data/dizzjunarju/form-tags.json";
import forms from "../data/dizzjunarju/forms.json";
import words from "../data/dizzjunarju/words.json";
import type { WordRow } from "../lib/dizzjunarju-book";
import { Reader, formNotes, tokens } from "../lib/reader";

const rows = words as unknown as WordRow[];
const reader = new Reader(rows, forms, tags, first);
/** The first word found behind each word of a text. */
const read = (text: string) => reader.read(text).flatMap((x) => (x.look ? [x.look.hits[0] ? rows[x.look.hits[0].i][0] : x.look.kind] : []));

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
  it("says what it isn't sure of", () => {
    const kind = (text: string) => reader.read(text).find((x) => x.look)!.look!.kind;
    expect(kind("hobz")).toBe("guess");
    expect(kind("Marija marret.")).toBe("name");
    expect(kind("xqzwtrpl")).toBe("none");
    expect(reader.read("Rajt lil Xqzwtrpl").at(-1)!.look!.kind).toBe("name");
  });
  it("explains a form", () => {
    const hit = reader.read("jiktbu")[0].look!.hits[0];
    expect(formNotes(hit.tags)).toEqual([{ kind: "present", who: ["3p"] }]);
    expect(formNotes(["P1s", "P2s", "pl"])).toEqual([{ kind: "pl" }, { kind: "past", who: ["1s", "2s"] }]);
  });
});
