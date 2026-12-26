import { existsSync, readFileSync } from "node:fs";
import formFirst from "../data/dizzjunarju/form-first.json";
import { describe, expect, it } from "vitest";
import formRows from "../data/dizzjunarju/forms.json";
import rows from "../data/dizzjunarju/words.json";
import added from "../data/source/dizzjunarju-added.json";
import handForms from "../data/source/dizzjunarju-forms.json";
import reviewAnswers from "../data/source/dizzjunarju-review.json";
import sheet from "../data/source/word-sheet.json";
import { ALPHABET, attachForms, buildEntries, editDistance, FORM_LABEL, letters, MAX_LINES, normalise, paginate, searchExact, wantsRelated, withoutArticle, wrapMeaning, type WordRow } from "../lib/dizzjunarju-book";

const words = rows as WordRow[];
const review = reviewAnswers as { ref: number; answer: string; do: string; entry?: { word: string; archaic?: boolean; forms?: string[][] } }[];
const ents = buildEntries(words);
attachForms(ents, formRows as string[]);
// Every character 8px wide: enough to exercise the page breaks without a browser.
const measure = (s: string) => s.length * 8;

describe("dizzjunarju book: the word list", () => {
  it("has well-formed rows", () => {
    expect(words.length).toBeGreaterThan(10000);
    const labels = new Set(["", "n.", "n.m.", "n.f.", "n.pl.", "v.", "aġġ.", "avv.", "num.", "pron.", "prep.", "konġ.", "interj."]);
    for (const [w, label, gloss, root, tier, hn] of words) {
      expect(w.trim(), w).toBe(w);
      expect(w).not.toBe("");
      expect(gloss.trim(), w).not.toBe("");
      expect(labels.has(label), `${w}: ${label}`).toBe(true);
      // one letter to a tile, għ being one letter: Ġabra's m-n-tn-j is m-n-t-n-j here
      expect(root === "" || /^(għ|[a-zċġħż'])(-(għ|[a-zċġħż']))*$/.test(root), `${w}: ${root}`).toBe(true);
      expect([1, 2, 3, 4, 5]).toContain(tier);
      expect(Number.isInteger(hn) && hn >= 0, w).toBe(true);
      expect(letters(w).length, w).toBeGreaterThan(0);
    }
  });

  it("only has words from clean sheet rows (no flags, a meaning), added by hand or approved in the review sheet, plus archaic ones, marked", () => {
    const rowsOf = sheet as { word: string; gloss: string; flags: string[] }[];
    const clean = new Set(rowsOf.filter((l) => !l.flags.length && l.gloss.trim()).map((l) => l.word));
    const old = new Set(rowsOf.filter((l) => l.flags.length === 1 && l.flags[0] === "archaic" && l.gloss.trim()).map((l) => l.word));
    // added by hand: archaic ones (marked so in Ġabra) are labelled, the rest aren't
    for (const a of added) ("archaic" in a && a.archaic ? old : clean).add(a.word.toLocaleUpperCase("mt"));
    for (const r of review) {
      if (r.do !== "add" || !r.entry) continue;
      // a word the editor approved in the review sheet: a new entry, or an archaic one
      (r.entry.archaic ? old : clean).add(r.entry.word.toLocaleUpperCase("mt"));
      expect(["add", "fix", ""], `ref ${r.ref}: only approved rows become entries`).toContain(r.answer);
    }
    // the review page can respell an entry, or mark it archaic
    for (const r of reviewAnswers as { do: string; to?: string; of?: string; archaic?: boolean }[]) {
      if (r.do === "respell") clean.add(r.to!.toLocaleUpperCase("mt"));
      if (r.do === "meaning" && r.archaic) old.add(r.of!.toLocaleUpperCase("mt"));
    }
    for (const r of words) {
      const w = r[0].toLocaleUpperCase("mt");
      if (r[7] === 1) {
        expect(old.has(w), r[0]).toBe(true);
        expect(r[4], `${r[0]}: an archaic word is tier 5`).toBe(5);
      } else expect(clean.has(w) || (w.startsWith("I") && clean.has(w.slice(1))), r[0]).toBe(true); // ittieħed is the sheet's TTIEĦED with its i
    }
    expect(words.filter((r) => r[7] === 1).length).toBe(old.size);
    expect(ents.find((e) => e.w === "ġagħal")?.archaic).toBe(true);
    expect(ents.find((e) => e.w === "ktieb")?.archaic).toBe(false);
  });

  it("has no English-only spellings and none of the words left out by hand", () => {
    const all = new Set(words.map((r) => r[0].toLowerCase()));
    for (const w of ["july", "positive", "merchandising", "barcode", "incoterms", "upstream", "downstream", "timeshare", "netting", "dumping", "forfaiting", "beige", "drink", "panel", "żvizzera", "mediterran"]) expect(all.has(w), w).toBe(false);
    // c without a dot and y are not Maltese letters
    for (const [w] of words) expect(/[cy]/i.test(w), w).toBe(false);
  });

  it("numbers words spelt the same 1, 2, 3 and leaves the rest unnumbered", () => {
    const by = new Map<string, number[]>();
    for (const [w, , , , , hn] of words) by.set(w.toLowerCase(), [...(by.get(w.toLowerCase()) ?? []), hn]);
    for (const [w, ns] of by) expect([...ns].sort(), w).toEqual(ns.length === 1 ? [0] : ns.map((_, k) => k + 1));
    expect(ents.filter((e) => e.w === "dar").map((e) => [e.hn, e.pos])).toEqual([
      [1, "n.f."],
      [2, "v."],
      [3, "v."],
    ]);
  });

  it("has search vectors built from this exact list", () => {
    const url = new URL("../public/dizzjunarju-search/embeddings.bin", import.meta.url);
    expect(existsSync(url)).toBe(true);
    const buf = readFileSync(url);
    const senses = words.reduce((n, r) => n + Math.min(6, r[2].split(";").filter((s) => s.trim()).length), 0);
    expect(buf.readUInt32LE(0)).toBe(words.length);
    expect(buf.readUInt32LE(4)).toBe(senses);
    expect(buf.length).toBe(8 + senses * 2 + senses * 384);
    // each meaning points at its entry, in order
    let k = 0;
    words.forEach((r, i) => {
      const n = Math.min(6, r[2].split(";").filter((s) => s.trim()).length);
      for (let j = 0; j < n; j++) expect(buf.readUInt16LE(8 + (k + j) * 2)).toBe(i);
      k += n;
    });
  });
});

describe("dizzjunarju book: alphabetical order", () => {
  it("splits words into Maltese letters", () => {
    expect(letters("għajn")).toEqual(["għ", "a", "j", "n"]);
    expect(letters("bieb")).toEqual(["b", "ie", "b"]);
    expect(letters("ta'")).toEqual(["t", "a"]);
    expect(letters("il-")).toEqual(["i", "l"]);
    expect(letters("università")).toEqual(["u", "n", "i", "v", "e", "r", "s", "i", "t", "a"]);
    expect(normalise("Għażiż")).toBe("ghaziz");
  });

  it("sorts by the Maltese alphabet: ċ after b, ġ before g, għ after g, ħ after h, ie after i, ż before z", () => {
    const order = ents.map((e) => e.letter).filter((l, i, a) => l !== a[i - 1]);
    expect(order).toEqual(ALPHABET.filter((l) => order.includes(l)));
    for (let i = 1; i < ents.length; i++) expect(ents[i - 1].key <= ents[i].key, `${ents[i - 1].w} before ${ents[i].w}`).toBe(true);
    const at = (w: string) => ents.findIndex((e) => e.w === w);
    expect(at("ċavetta")).toBeGreaterThan(at("bżar"));
    expect(at("ġobon")).toBeLessThan(at("gallarija"));
    expect(at("għajn")).toBeGreaterThan(at("gżira"));
    expect(at("ħobż")).toBeGreaterThan(at("hemm"));
    expect(at("żarbun")).toBeLessThan(at("zalzett"));
  });
});

describe("dizzjunarju book: pages", () => {
  const size = { lineWidth: 440, rowsHeight: 660, perView: 2 as const };
  const layout = paginate(ents, size, measure);

  it("puts every entry on exactly one page, in order, and never overfills a page", () => {
    const seen: number[] = [];
    layout.pages.forEach((p, idx) => {
      let used = 0;
      for (const r of p.rows) {
        used += (r.kind === "opener" ? 100 : r.kind === "group" ? 30 : r.h) + 10;
        if (r.kind === "entry") {
          seen.push(r.i);
          expect(layout.wordPage[r.i]).toBe(idx);
          expect(r.lines.length).toBeLessThanOrEqual(MAX_LINES);
          for (const line of r.lines) expect(measure(line)).toBeLessThanOrEqual(size.lineWidth);
        }
      }
      expect(used, `page ${idx}`).toBeLessThanOrEqual(size.rowsHeight);
    });
    expect(seen).toEqual(ents.map((_, i) => i));
  });

  it("opens with the front page, makes whole spreads, and opens each letter once", () => {
    expect(layout.pages[0].kind).toBe("front");
    expect(layout.pages.length % 2).toBe(0);
    // the end page is the last right-hand page, and there is only one
    expect(layout.pages.at(-1)!.kind).toBe("end");
    expect(layout.pages.filter((p) => p.kind === "end")).toHaveLength(1);
    expect(layout.pageLetter.at(-1)).toBe("z");
    expect(layout.pageLetter[0]).toBe(null);
    const openers = layout.pages.flatMap((p) => p.rows.filter((r) => r.kind === "opener").map((r) => (r.kind === "opener" ? r.letter : "")));
    expect(openers).toEqual([...new Set(ents.map((e) => e.letter))]);
    for (const l of openers) expect(layout.pages[layout.letterPage[l]].rows.some((r) => r.kind === "opener" && r.letter === l)).toBe(true);
  });

  it("lays out one page at a time without padding to a spread", () => {
    const one = paginate(ents, { lineWidth: 300, rowsHeight: 460, perView: 1 }, measure);
    expect(one.pages.at(-1)!.kind).toBe("end");
    expect(one.pages.at(-2)!.kind).toBe("dict");
    expect(one.pages.length).toBeGreaterThan(layout.pages.length);
    expect(one.wordPage).toHaveLength(ents.length);
  });

  it("wraps a long meaning and marks one that had to be cut", () => {
    expect(wrapMeaning("short", 440, measure)).toEqual({ lines: ["short"], full: "" });
    const two = wrapMeaning("x".repeat(40) + " " + "y".repeat(40), 440, measure);
    expect(two.lines).toHaveLength(2);
    expect(two.full).toBe("");
    const long = Array(40).fill("meaning").join("; ");
    const cut = wrapMeaning(long, 440, measure);
    expect(cut.lines).toHaveLength(MAX_LINES);
    expect(cut.lines[MAX_LINES - 1].endsWith("…")).toBe(true);
    expect(cut.full).toBe(long);
  });
});

describe("dizzjunarju book: search", () => {
  const top = (q: string) => searchExact(ents, q).hits.map((i) => ents[i].w);

  it("finds a Maltese word, with or without Maltese letters", () => {
    expect(top("kelb")[0]).toBe("kelb");
    expect(top("hobz")[0]).toBe("ħobż");
    expect(top("GĦAJN")[0]).toBe("għajn");
    expect(searchExact(ents, "kelb").isMaltese).toBe(true);
  });

  it("puts the word that means the query before words that merely start with it", () => {
    expect(top("dog")[0]).toBe("kelb");
    expect(top("to buy").slice(0, 2).sort()).toEqual(["xara", "xtara"]);
    expect(top("happy")).toContain("ferħan");
    expect(top("cat")[0]).toBe("qattus");
  });

  it("returns nothing for nonsense or an empty query", () => {
    expect(top("wxyzq")).toEqual([]);
    expect(top("   ")).toEqual([]);
  });

  it("asks for related words only for English queries of three letters or more", () => {
    expect(wantsRelated(searchExact(ents, "physician"))).toBe(true);
    expect(wantsRelated(searchExact(ents, "the room where you cook"))).toBe(true);
    expect(wantsRelated(searchExact(ents, "kelb"))).toBe(false);
    expect(wantsRelated(searchExact(ents, "ħobż"))).toBe(false);
    expect(wantsRelated(searchExact(ents, "ab"))).toBe(false);
    // the start of a Maltese word or form is Maltese too; an English word that some Maltese word starts with is not
    expect(wantsRelated(searchExact(ents, "bebbuxi"))).toBe(false);
    expect(wantsRelated(searchExact(ents, "happy"))).toBe(true);
    expect(wantsRelated(searchExact(ents, "dog"))).toBe(true);
    expect(wantsRelated(searchExact(ents, "man"))).toBe(true);
  });
});

describe("dizzjunarju book: misspelt words", () => {
  const top = (q: string) => searchExact(ents, q).hits.map((i) => ents[i].w);

  it("counts letters added, dropped, changed or swapped", () => {
    expect(editDistance("karretun", "karrettun", 2)).toBe(1);
    expect(editDistance("qatus", "qattus", 1)).toBe(1);
    expect(editDistance("kelb", "kebl", 1)).toBe(1);
    expect(editDistance("kelb", "kalb", 1)).toBe(1);
    expect(editDistance("kelb", "qattus", 2)).toBe(3);
  });

  it("finds a word typed a letter or two wrong", () => {
    expect(top("karretun")[0]).toBe("karrettun"); // the user's find, 2026-12-13
    expect(top("qatus")[0]).toBe("qattus");
    expect(top("ghasfur")).toContain("għasfur");
    expect(top("ghasfru")).toContain("għasfur");
  });

  it("only when nothing Maltese was typed in full, and below any real match", () => {
    expect(top("kelb")[0]).toBe("kelb");
    expect(top("kelb")).not.toContain("kalb");
    expect(top("dog")[0]).toBe("kelb");
    expect(top("kel")).not.toContain("kalb"); // three letters are too few
    expect(wantsRelated(searchExact(ents, "physician"))).toBe(true);
  });
});

describe("dizzjunarju book: other vowels (did you mean)", () => {
  const vowel = (q: string) => (searchExact(ents, q).vowel ?? []).map((i) => ents[i].w);

  it("finds the user's mum's rumużulji (2026-12-20), a search form of rimiżolja", () => {
    expect(searchExact(ents, "rumużulji").hits.map((i) => ents[i].w)).toContain("rimiżolja");
  });

  it("finds a word said with other vowels when nothing else is found", () => {
    for (const [q, w] of [["qittos", "qattus"], ["beħir", "baħar"]]) {
      const r = searchExact(ents, q);
      expect(r.hits, q).toEqual([]);
      expect(vowel(q)[0], q).toBe(w);
      expect(wantsRelated(r), q).toBe(false); // "Did you mean" instead of related words
    }
  });

  it("offers at most three, fewest vowel changes first, and says which form matched", () => {
    const r = searchExact(ents, "teqia");
    expect(r.vowel!.length).toBe(3);
    expect(vowel("teqia")).toContain("tieqa");
    const forms = r.vowel!.filter((i) => r.via[i]).map((i) => r.via[i]);
    expect(forms).toContain("taqa'"); // waqa' found through its form taqa'
  });

  it("never when the search found something", () => {
    for (const q of ["kelb", "dog", "karretun", "kutba", "rumużulja", "rimiżolji", "ġornati", "there"]) {
      const r = searchExact(ents, q);
      expect(r.hits.length, q).toBeGreaterThan(0);
      expect(r.vowel, q).toBeUndefined();
    }
  });

  it("not for searches under four letters or with no consonant pattern in the book", () => {
    expect(vowel("qto")).toEqual([]);
    expect(vowel("xyzw")).toEqual([]);
  });
});

describe("dizzjunarju book: other forms of a word", () => {
  const entry = (w: string, pos?: string) => ents.find((e) => e.w === w && (!pos || e.pos === pos))!;
  const top = (q: string) => searchExact(ents, q).hits.map((i) => ents[i].w);

  it("has one line of forms per row, none repeating the headword", () => {
    expect(formRows).toHaveLength(words.length);
    words.forEach((r, i) => {
      const forms = (formRows as string[])[i];
      expect(typeof forms, r[0]).toBe("string");
      if (forms) expect(forms.split(" "), r[0]).not.toContain(r[0].toLocaleLowerCase("mt"));
    });
  });

  it("shows forms only under nouns, adjectives and numerals, with known labels, and every shown form is searchable", () => {
    for (const e of ents) {
      if (!e.forms.length) continue;
      // numerals since 2026-12-11: the duals mitejn and elfejn (elf has no label in Ġabra)
      const numeral = e.pos === "num." || /cardinal numeral/.test(e.gloss);
      expect(e.pos.startsWith("n.") || e.pos === "aġġ." || numeral, `${e.w} ${e.pos}`).toBe(true);
      for (const [kind, forms] of e.forms) {
        expect(FORM_LABEL[kind], `${e.w}: ${kind}`).toBeTruthy();
        for (const f of forms.split(", ")) expect(e.fw, `${e.w}: ${f}`).toContain(f);
      }
    }
  });

  it("prints one plural for a noun, and feminine, plural and comparative for an adjective", () => {
    expect(entry("ktieb").forms).toEqual([["pl", "kotba"]]);
    expect(entry("triq").forms).toEqual([["pl", "toroq"]]);
    expect(entry("ħuta").forms).toEqual([["pl", "ħutiet"]]);
    expect(entry("kbir").forms).toEqual([
      ["f", "kbira"],
      ["pl", "kbar"],
      ["comp", "akbar"],
    ]);
    expect(entry("kiteb", "v.").forms).toEqual([]);
    // looked up once, not per entry: the loop below runs over every entry (it neared the 5 s limit)
    const byHand = new Set(handForms.map((h) => h.word));
    const fromReview = new Set(
      review.flatMap((r) => [...(r.entry?.forms ? [r.entry.word] : []), ...(r.do === "form" ? [(r as { of?: string }).of] : [])]),
    );
    for (const e of ents) {
      if (byHand.has(e.w.toLocaleUpperCase("mt"))) continue; // forms added by hand
      if (fromReview.has(e.w)) continue; // and from the review sheet
      const allowed = e.pos === "aġġ." ? ["f", "pl", "comp"] : ["pl"];
      for (const [kind, forms] of e.forms) {
        expect(allowed, `${e.w}: ${kind}`).toContain(kind);
        expect(forms.includes(","), `${e.w}: ${forms}`).toBe(false);
      }
    }
  });

  it("prints nothing from Ġabra under a collective, only forms added by hand", () => {
    expect(entry("bajd").forms).toEqual([]);
    expect(entry("ħobż").forms).toEqual([]);
    expect(entry("bebbux").forms).toEqual([["sing", "bebbuxu, bebbuxa"]]);
    // still searchable
    expect(top("bajda")).toContain("bajd"); // abjad (white) comes first: bajda is its feminine too
    expect(top("ħobża")[0]).toBe("ħobż");
    expect(top("bebbuxiet")[0]).toBe("bebbux");
    // tifla has had its own entry since 2026-12-22; its masculine still follows
    expect(top("tifla")[0]).toBe("tifla");
    expect(top("tifla")).toContain("tifel");
  });

  it("has none of the duals built by rule, shown or searchable; only real ones added by hand", () => {
    // real duals are added by hand (dizzjunarju-forms.json, kind "dual"): kelmtejn, the site's name, and
    // the 8 from the dual research (data/discovery/duals-2026-12-11.csv)
    // and the 7 the user chose from its "unsure" words on 2026-12-25
    const withDual = ents.filter((e) => e.forms.some(([kind]) => kind === "dual")).map((e) => e.w);
    expect([...withDual].sort()).toEqual(["biċċa", "daqqa", "elf", "għajn", "jum", "kelma", "mija", "minkeb", "pass", "rkoppa", "seba'", "sena", "siegħa", "spalla", "xoffa", "ħadd"].sort());
    expect(top("kelmtejn")[0]).toBe("kelma");
    expect(top("sagħtejn")[0]).toBe("siegħa");
    expect(top("subgħajn")).toContain("seba'");
    expect(top("ħaddejn")[0]).toBe("ħadd");
    // għajnejn goes on "eye", not on "spring" (spelt the same)
    expect(ents.find((e) => e.w === "għajn" && e.forms.some(([kind]) => kind === "dual"))?.gloss).toMatch(/eye/);
    const all = new Set((formRows as string[]).flatMap((f) => f.split(" ")));
    for (const f of ["badtejn", "wardtajn", "żebbuġtejn", "qmejltejn", "ħsaratejn", "saħħtejn"]) expect(all.has(f), f).toBe(false);
  });

  it("finds an entry by any of its forms, and says which form matched", () => {
    expect(top("bebbuxu")[0]).toBe("bebbux");
    expect(top("bebbuxa")[0]).toBe("bebbux");
    expect(top("kotba")[0]).toBe("ktieb");
    expect(top("jikteb")[0]).toBe("kiteb");
    expect(top("hut")[0]).toBe("ħuta");
    const r = searchExact(ents, "kotba");
    expect(r.via[r.hits[0]]).toBe("kotba");
    expect(r.isMaltese).toBe(true);
    // a headword still beats a form spelt the same
    expect(searchExact(ents, "ktieb").via).toEqual({});
  });

  it("gives an entry with forms an extra line on the page", () => {
    const layout = paginate(ents, { lineWidth: 440, rowsHeight: 660, perView: 2 }, measure);
    const rows = layout.pages.flatMap((p) => p.rows);
    const row = (w: string) => {
      const e = entry(w); // once, not for every row: 18,000 entries
      return rows.find((r) => r.kind === "entry" && ents[r.i] === e)!;
    };
    const a = row("ktieb");
    const b = row("kiteb");
    expect(a.kind === "entry" && b.kind === "entry" && a.lines.length === 1 && b.lines.length === 1).toBe(true);
    if (a.kind === "entry" && b.kind === "entry") expect(a.h - b.h).toBe(19);
  });
});

describe("dizzjunarju book: the i in front of two consonants", () => {
  const withForms = buildEntries(words);
  attachForms(withForms, formRows as string[]);
  const top = (q: string) => withForms[searchExact(withForms, q).hits[0]]?.w;

  it("spells a word that starts with a doubled consonant with its i, once", () => {
    for (const [w] of words) {
      const c = letters(w);
      expect(c.length > 2 && c[0] === c[1] && !"aeiou".includes(c[0]), w).toBe(false);
    }
    expect(words.filter((r) => r[0] === "ipprova")).toHaveLength(1);
    expect(words.find((r) => r[0] === "ipprova")?.[2]).toBe("to try; to prove; to test");
    expect(words.filter((r) => r[0] === "llum" || r[0] === "pprova")).toHaveLength(0);
  });

  it("keeps twins Ġabra gives different roots apart", () => {
    expect(words.filter((r) => r[0] === "issara").map((r) => r[3]).sort()).toEqual(["s-r-j", "s-r-r"]);
  });

  it("finds a word typed with or without the i", () => {
    expect(top("ssikka")).toBe("issikka");
    expect(top("issikka")).toBe("issikka");
    expect(top("pprova")).toBe("ipprova");
    expect(top("ilsien")).toBe("lsien");
    expect(top("lsien")).toBe("lsien");
    expect(top("imnieħer")).toBe("mnieħer");
    expect(top("ikla")).toBe("ikla"); // a real i, not one in front of two consonants
  });
});

describe("dizzjunarju book: words as they appear in a text", () => {
  const withForms = buildEntries(words);
  attachForms(withForms, formRows as string[]);
  const top = (q: string) => withForms[searchExact(withForms, q).hits[0]]?.w;

  it("finds a verb written with i or with j in front", () => {
    expect(top("jrid")).toBe("ried");
    expect(top("irid")).toBe("ried");
    expect(top("isir")).toBe("sar");
    expect(top("ifisser")).toBe("fisser");
    expect(searchExact(withForms, "irid").isMaltese).toBe(true);
  });

  it("finds a word copied with its article", () => {
    expect(top("il-kelb")).toBe("kelb");
    expect(top("tal-belt")).toBe("belt");
    expect(top("ix-xemx")).toBe("xemx");
    expect(top("tad-dar")).toBe("dar");
    expect(top("l-istess")).toBe("stess");
    expect(top("mill-iskola")).toBe("skola");
    expect(top("il kelb")).toBe("kelb"); // typed with a space instead of the dash
    expect(top("tad dar")).toBe("dar");
    expect(top("mill iskola")).toBe("skola");
    expect(top("b' mod")).toBe("mod");
    expect(top("the dog")).toBe("kelb"); // an English phrase is left alone
    expect(withoutArticle("x-ray")).toBe("x-ray"); // not an article: ix- takes on the word's first letter
    expect(withoutArticle("t-shirt")).toBe("t-shirt");
  });

  it("finds a joined article typed on its own, with its hyphen", () => {
    for (const w of ["il-", "fil-", "bil-", "tal-", "mill-", "lill-", "mal-", "sal-", "għall-", "bħall-"]) expect(top(w), w).toBe(w);
  });

  it("finds a word joined to a short one with an apostrophe", () => {
    expect(top("b'mod")).toBe("mod");
    expect(top("f’dan")).toBe("dan");
    expect(top("ta'")).toBe("ta'"); // a word that ends in an apostrophe is left alone
  });
});

describe("dizzjunarju book: words with a pronoun ending", () => {
  const withForms = buildEntries(words);
  attachForms(withForms, formRows as string[]);
  const top = (q: string) => withForms[searchExact(withForms, q).hits[0]]?.w;

  it("finds the headword before a form of another word spelt the same", () => {
    expect(top("wiċċu")).toBe("wiċċ"); // not wiċċeċ "to grimace"
    expect(top("qalli")).toBe("qal"); // not qalla "to fry"
    expect(top("ħiltu")).toBe("ħila"); // a final a becomes t before an ending
    expect(top("kelbi")).toBe("kelb");
    expect(searchExact(withForms, "wiċċu").via[searchExact(withForms, "wiċċu").hits[0]]).toBe("wiċċu");
  });

  it("shows the everyday words with an ending under their own meaning", () => {
    const meaning = (q: string) => withForms[searchExact(withForms, q).hits[0]]?.gloss;
    const everyday = added.filter((a) => a.note.startsWith("Everyday forms of 2026-12-26"));
    expect(everyday.length).toBe(211);
    for (const a of everyday) expect(meaning(a.word), a.word).toBe(a.meaning);
    expect(meaning("mieghek")).toBe("with you (one person)"); // not "to throw sb. down"
    expect(meaning("waħidha")).toBe(meaning("waħedha")); // the other spelling
    expect(meaning("ħu")).toBe("brother"); // beside hu "he"
    // the rarer ones have no entry, and lead to their main word, not to another person's form
    for (const [q, main] of [["taħtkom", "taħt"], ["warajkom", "wara"], ["ħdejkom", "ħdejn"], ["kontrikom", "kontra"], ["minflokkom", "minflok"],
      ["maġenbkom", "maġenb"], ["mingħajrkom", "mingħajr"], ["daqskom", "daqs"], ["waħedkom", "waħdu"], ["waħidkom", "waħdu"], ["kollkom", "kollu"]])
      expect(top(q), q).toBe(main);
    expect(top("alone")).toBe("waħdu");
  }, 30_000);

  it("still puts a headword typed in full first", () => {
    expect(top("baħri")).toBe("baħri");
    expect(top("kiteb")).toBe("kiteb");
    expect(top("ħafna")).toBe("ħafna"); // its own entry now, not a form of ħfin
  });
});

describe("dizzjunarju book: words read first as a form of another word", () => {
  const withForms = buildEntries(words);
  attachForms(withForms, formRows as string[]);
  const hits = (q: string) => searchExact(withForms, q).hits.map((i) => withForms[i].w);

  it("puts the everyday headword first and the one spelt the same second", () => {
    expect(hits("ħadra").slice(0, 2)).toEqual(["aħdar", "ħadra"]); // green, then a wedding party
    expect(hits("hadra")[0]).toBe("aħdar"); // typed without the Maltese letters
    expect(hits("kont")[0]).toBe("kien");
    expect(hits("taraġ")[0]).toBe("tarġa");
    const r = searchExact(withForms, "ħadra");
    expect(r.via[r.hits[0]]).toBe("ħadra");
  });

  it("every word in form-first.json is a form of its headword", () => {
    for (const [w, h] of Object.entries(formFirst as Record<string, string>)) {
      expect(withForms.some((e) => e.w === h && e.fw.includes(w)), `${w} -> ${h}`).toBe(true);
    }
  });
});
