import { beforeEach, describe, expect, it, vi } from "vitest";
import rows from "../data/dizzjunarju/words.json";
import moved from "../data/source/moved-addresses.json";
import { buildEntries, type Entry, type WordRow } from "../lib/dizzjunarju-book";
import { asSaved, cleanMyWords, dropWords, findWords, firstMeaning, keepWords, keptAs, myWords, onMyWords, type SavedWord } from "../lib/my-words";
import { KEYS } from "../lib/storage";

// a tiny localStorage and window for node
const store = new Map<string, string>();
const heard = new Map<string, (e?: unknown) => void>();
let blocked = false;
beforeEach(() => {
  blocked = false;
  store.clear();
  (globalThis as unknown as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (blocked) throw new Error("full");
        store.set(k, v);
      },
    },
    addEventListener: (k: string, f: (e?: unknown) => void) => void heard.set(k, f),
    removeEventListener: (k: string) => void heard.delete(k),
  };
  onMyWords(() => {})(); // reads the empty store
});
const word = (w: string, hn = 0, gloss = `${w} ${hn}`, pos = "n.m."): SavedWord => ({ w, hn, pos, gloss });
const entry = (w: string, hn = 0, gloss = `${w} ${hn}`, pos = "n.m.") => ({ w, hn, pos, gloss, root: "", forms: [] }) as unknown as Entry;
const names = (list: readonly { w: string; hn: number }[]) => list.map((e) => (e.hn ? `${e.w}-${e.hn}` : e.w));
/** saved by another tab, or by a page this one doesn't know of */
const elsewhere = (list: unknown) => store.set(KEYS.myWords, JSON.stringify(list));

describe("saved words", () => {
  it("keeps its storage key and shape: changing them would lose every reader's words", () => {
    expect(KEYS.myWords).toBe("kelma:my-words");
    keepWords([word("ktieb", 0, "book")]);
    expect(store.get("kelma:my-words")).toBe('[{"w":"ktieb","hn":0,"pos":"n.m.","gloss":"book"}]');
  });

  it("saves newest first, once each, and tells every ribbon", () => {
    const told = vi.fn();
    const stop = onMyWords(told);
    keepWords([word("ktieb")]);
    keepWords([word("qalb", 1)]);
    keepWords([word("ktieb")]);
    expect(names(myWords())).toEqual(["qalb-1", "ktieb"]);
    expect(told).toHaveBeenCalledTimes(2);
    expect(keptAs(word("qalb", 1))).toBeTruthy();
    expect(keptAs(word("qalb", 2))).toBeUndefined();
    stop();
    expect(heard.size).toBe(0);
  });

  it("removes a word and puts it back in its place", () => {
    for (const w of ["a", "b", "c"]) keepWords([word(w)]);
    const b = keptAs(word("b"))!;
    dropWords([b]);
    expect(names(myWords())).toEqual(["c", "a"]);
    keepWords([b], 1);
    expect(names(myWords())).toEqual(["c", "b", "a"]);
  });

  it("follows another tab, and the back button", () => {
    const told = vi.fn();
    const stop = onMyWords(told);
    elsewhere([word("xemx")]);
    heard.get("storage")!({ key: "kelma:lang" });
    expect(told).not.toHaveBeenCalled();
    heard.get("storage")!({ key: KEYS.myWords });
    expect(keptAs(word("xemx"))).toBeTruthy();
    elsewhere([word("dar", 1), word("xemx")]);
    heard.get("pageshow")!();
    expect(names(myWords())).toEqual(["dar-1", "xemx"]);
    expect(told).toHaveBeenCalledTimes(2);
    heard.get("pageshow")!();
    expect(told).toHaveBeenCalledTimes(2); // nothing new, nothing drawn again
    stop();
  });

  it("reads again after a page where nothing was listening", () => {
    keepWords([word("ktieb")]);
    onMyWords(() => {})();
    elsewhere([word("xemx"), word("ktieb")]);
    const stop = onMyWords(() => {});
    expect(names(myWords())).toEqual(["xemx", "ktieb"]);
    stop();
  });

  it("puts a ribbon right when its word was already saved elsewhere, and keeps the other tab's words", () => {
    const told = vi.fn();
    const stop = onMyWords(told);
    elsewhere([word("xemx"), word("ktieb")]); // not told of this yet
    keepWords([word("ktieb")]);
    expect(told).toHaveBeenCalledTimes(1);
    expect(names(myWords())).toEqual(["xemx", "ktieb"]);
    elsewhere([word("dar"), word("xemx"), word("ktieb")]);
    dropWords([word("ktieb")]);
    expect(names(myWords())).toEqual(["dar", "xemx"]);
    stop();
  });

  it("doesn't claim to have saved when the browser can't, nor tell anyone", () => {
    const told = vi.fn();
    const stop = onMyWords(told);
    blocked = true;
    keepWords([word("ktieb")]);
    expect(myWords()).toEqual([]);
    expect(told).not.toHaveBeenCalled();
    stop();
  });

  it("leaves out anything that isn't a word, and keeps what a later version adds", () => {
    for (const bad of [null, undefined, 3, "ktieb", { saved: ["ktieb|0"] }]) expect(cleanMyWords(bad)).toEqual([]);
    expect(cleanMyWords([null, "x", 3, [], {}, { w: "", hn: 0 }, { w: "dar" }, { w: "dar", hn: -1 }, { w: "dar", hn: 1.5 }, { w: "dar", hn: "1" }, { w: 3, hn: 0 }, { w: "ktieb", hn: 0 }, word("ktieb")])).toEqual([{ w: "ktieb", hn: 0, pos: "", gloss: "" }]);
    elsewhere([{ ...word("ktieb"), later: "note" }]);
    keepWords([word("dar")]);
    expect(JSON.parse(store.get(KEYS.myWords)!)[1]).toEqual({ ...word("ktieb"), later: "note" });
  });
});

describe("saved words in a dictionary that has changed", () => {
  const stampa = [entry("stampa", 1, "picture; image; (l-istampa) the press", "n.f."), entry("stampa", 2, "to print", "v.")];

  it("finds each word, in the reader's order", () => {
    const all = [entry("qalb", 1), entry("qalb", 2), entry("ktieb")];
    expect(names(findWords([word("qalb", 2), word("ktieb"), word("qalb", 1)], all))).toEqual(["qalb-2", "ktieb", "qalb-1"]);
  });

  it("keeps the reader's meaning when the word gets a namesake", () => {
    const mine = word("stampa", 0, "to print", "v.");
    expect(names(findWords([mine], stampa))).toEqual(["stampa-2"]);
    keepWords([mine]);
    expect(keptAs(word("stampa", 2, "to print", "v."))).toEqual(mine);
    expect(keptAs(word("stampa", 1, "picture", "n.f."))).toBeUndefined();
    // its meaning was reworded the same day: the part of speech decides
    expect(names(findWords([{ ...mine, gloss: "to print sth." }], stampa))).toEqual(["stampa-2"]);
  });

  it("trusts a word's number over its meaning: addresses are permanent, meanings are corrected", () => {
    expect(names(findWords([word("stampa", 1, "to print", "v.")], stampa))).toEqual(["stampa-1"]);
  });

  it("follows a word that was respelt, and doesn't save it twice", () => {
    const map = { addattat: "adattat", "awtista-1": "awtist" };
    expect(names(cleanMyWords([word("addattat"), word("adattat"), word("awtista", 1)], map))).toEqual(["adattat", "awtist"]);
    elsewhere([word("addattat", 0, "adapted", "aġġ.")]);
    onMyWords(() => {})();
    expect(keptAs(word("adattat", 0, "adapted", "aġġ."))).toBeTruthy();
    dropWords([keptAs(word("adattat"))!]);
    expect(myWords()).toEqual([]);
    expect(store.get(KEYS.myWords)).toBe("[]");
  });

  it("shows two saved words that have become one as one, and knows both", () => {
    const both = [word("dar", 1), word("dar", 2)];
    const [dar, ...rest] = findWords(both, [entry("dar")]);
    expect(rest).toEqual([]);
    expect(dar.from).toEqual(both);
  });

  it("never loses a word that can't be found", () => {
    expect(findWords([word("blorfu")], stampa)).toMatchObject([{ w: "blorfu", hn: 0, gloss: "", gone: true, from: [word("blorfu")] }]);
    expect(asSaved(word("blorfu", 0, "a thing"))).toMatchObject({ w: "blorfu", gloss: "a thing" });
  });

  it("finds every word of the real dictionary, and every one it has respelt", () => {
    const real = buildEntries(rows as WordRow[]);
    const saved = real.map((e) => word(e.w, e.hn, firstMeaning(e.gloss), e.pos));
    expect(findWords(saved, real).every((e, i) => e.w === saved[i].w && e.hn === saved[i].hn && !e.gone)).toBe(true);
    const old = Object.keys(moved).map((slug) => /^(.+?)(?:-(\d))?$/.exec(slug)!).map(([, w, hn]) => ({ w, hn: Number(hn ?? 0) }));
    for (const x of findWords(cleanMyWords(old), real)) expect(x.gone, x.w).toBeUndefined();
  });
});
