import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gameTotals, track, type AnalyticsEvent } from "../lib/analytics";
import { countLaunchVisit, LAUNCH_SCRIPT } from "../lib/launch-count";
import { SUGGEST_URL } from "../lib/site";

type Cell = string | number | Date;
type End = AnalyticsEvent["game_end"];

/** The sheet's script (scripts/suggestion-box.gs), run on a stand-in for Google's services. */
function box(now = () => new Date("2026-12-26T12:00:00Z")) {
  const tabs = new Map<string, Cell[][]>();
  const cache = new Map<string, string>();
  const sheet = (rows: Cell[][]) => ({
    getLastRow: () => rows.length,
    appendRow: (r: Cell[]) => rows.push([...r]),
    setFrozenRows: () => {},
    setColumnWidth: () => {},
    getRange: (row: number, col: number, h: number, w: number) => ({
      getValues: () => rows.slice(row - 1, row - 1 + h).map((r) => r.slice(col - 1, col - 1 + w)),
      setValues: (v: Cell[][]) => v.forEach((r, i) => rows[row - 1 + i].splice(col - 1, w, ...r)),
      setFontWeight: () => {},
      setNumberFormat: () => {},
    }),
  });
  const context = createContext({
    Date: class extends Date {
      constructor(...a: []) {
        super(...((a.length ? a : [now().getTime()]) as []));
      }
      static now = () => now().getTime();
    },
    SpreadsheetApp: {
      flush: () => {},
      getActiveSpreadsheet: () => ({
        getSheetByName: (n: string) => (tabs.has(n) ? sheet(tabs.get(n)!) : null),
        insertSheet: (n: string) => (tabs.set(n, []), sheet(tabs.get(n)!)),
        getSpreadsheetTimeZone: () => "America/New_York",
      }),
    },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: { formatDate: (d: Date, timeZone: string) => new Intl.DateTimeFormat("sv-SE", { timeZone }).format(d) },
    ContentService: { createTextOutput: (s: string) => ({ setMimeType: () => JSON.parse(s) }), MimeType: { JSON: "json" } },
  });
  runInContext(readFileSync(new URL("../scripts/suggestion-box.gs", import.meta.url), "utf8"), context);
  const send = (parameter: Record<string, string>) => (context.doPost as (e: object) => { ok: boolean })({ parameter });
  return { send, end: (p: End) => send(gameTotals(p)), tabs, rows: () => tabs.get("Game totals")?.slice(1) ?? [] };
}

describe("what strangers type into the suggestion box", () => {
  it("can't be a formula, in the sheet or in a copy of it", () => {
    const b = box();
    for (const word of ["=1+1", " +=@-1", "'=1", "dar"]) b.send({ word, description: "=HYPERLINK(1)" });
    b.send({ word: "'il bogħod" }); // an apostrophe is not a formula sign
    expect(b.tabs.get("Suggestions")!.pop()![0]).toBe("'il bogħod");
    expect(b.send({ word: "=" }).ok).toBe(false);
    for (const [word, description] of b.tabs.get("Suggestions")!.slice(1)) {
      expect(word).not.toMatch(/^['\s]*[=+\-@]/);
      expect(description).toBe("HYPERLINK(1)");
    }
  });

  it("can't fill a word's cell: past the limit only the count goes up", () => {
    let now = Date.parse("2026-12-27T12:00:00Z");
    const b = box(() => new Date((now += 60_000)));
    for (let i = 0; i < 30; i++) expect(b.send({ word: "dar", description: `${i} `.padEnd(500, "x") }).ok).toBe(true);
    const [, row] = b.tabs.get("Suggestions")!;
    expect(String(row[1]).length).toBeLessThanOrEqual(5000);
    expect(row[2]).toBe(30);
  });

  it("can't fill the spreadsheet: a full tab takes no new word, but still counts those it has", () => {
    const b = box();
    b.send({ kind: "search", word: "dar" });
    const rows = b.tabs.get("Missed searches")!;
    while (rows.length < 20_001) rows.push([`x${rows.length}`, 1, "", "", "New"]);
    expect(b.send({ kind: "search", word: "bieb" }).ok).toBe(false);
    expect(b.send({ kind: "search", word: "dar" }).ok).toBe(true);
    expect(rows).toHaveLength(20_001);
    expect(rows[1][1]).toBe(2);
  });
});

describe("visits from posted links", () => {
  it("adds up each link, one row a day, and refuses anything that isn't a name", () => {
    let now = new Date("2026-12-26T22:59:00Z");
    const b = box(() => now);
    const visit = (from: string) => b.send({ kind: "from", from }).ok;
    expect([visit("facebook"), visit("facebook"), visit("reddit-2")]).toEqual([true, true, true]);
    for (const bad of ["", "a", "=1+1", "Facebook", "<b>", "x".repeat(31)]) expect(visit(bad)).toBe(false);
    now = new Date("2026-12-26T23:01:00Z"); // past midnight in Malta
    visit("facebook");
    expect(b.tabs.get("Launch links")!.slice(1)).toEqual([["2026-12-26", "facebook", 2], ["2026-12-26", "reddit-2", 1], ["2026-12-27", "facebook", 1]]);
    for (let i = 0; i < 39; i++) expect(visit(`made-up-${i}`)).toBe(true);
    // past 40 names a day, a made-up one counts as "other"; the user's own links always have their row
    expect([visit("one-too-many"), visit("another"), visit("tiktok"), visit("facebook")]).toEqual([true, true, true, true]);
    const today = b.tabs.get("Launch links")!.slice(1).filter((r) => r[0] === "2026-12-27");
    expect(today).toHaveLength(42);
    expect(today.filter((r) => ["other", "tiktok", "facebook"].includes(String(r[1]))).map((r) => r.slice(1))).toEqual([["facebook", 2], ["other", 2], ["tiktok", 1]]);
  });

  it("the page takes the name out of the address and sends it once, from the real site only", () => {
    const open = (address: string) => {
      const fetch = vi.fn(() => Promise.resolve());
      const w: Record<string, unknown> = { location: new URL(address) };
      vi.stubGlobal("fetch", fetch);
      vi.stubGlobal("window", w);
      const at: string[] = [];
      new Function("window", "location", "history", LAUNCH_SCRIPT)(w, w.location, { state: null, replaceState: (_: unknown, __: string, to: string) => at.push(to) });
      countLaunchVisit();
      countLaunchVisit();
      vi.unstubAllGlobals();
      return { at, sent: (fetch.mock.calls as unknown as [string, RequestInit][]).map(([, init]) => String(init.body)) };
    };
    expect(open("https://kelmtejn.mt/en/dizzjunarju?from=Facebook&q=dar#x")).toEqual({ at: ["/en/dizzjunarju?q=dar#x"], sent: ["kind=from&from=facebook"] });
    expect(open("https://kelmtejn.mt/?from=%3Cb%3E")).toEqual({ at: ["/"], sent: [] });
    expect(open("https://kelmtejn.mt/kelma")).toEqual({ at: [], sent: [] });
    expect(open("http://localhost:3000/?from=facebook")).toEqual({ at: ["/"], sent: [] });
  });
});

const kelma = (won: boolean, guesses: number): End => ({ game: "kelma", day: 1, word: "KELMA", won, guesses });
const gherq = (first: boolean, finished: boolean, stars: number): End => ({ game: "gherq", day: 1, stars, found: 3, total: 9, hints: 0, revealed: false, first, finished });

describe("the sheet's daily game totals", () => {
  it("adds up each game, one row a day", () => {
    const b = box();
    b.end(kelma(true, 3));
    b.end(kelma(true, 4));
    b.end(kelma(false, 6)); // a loss doesn't count in the average
    b.end({ game: "sellum", day: 1, won: false, livesLeft: 0, steps: 2 });
    b.end({ game: "fil", week: 9, hints: 2, bonus: 0 });
    b.end(gherq(true, false, 2)); // left
    b.end(gherq(false, true, 5)); // the same player came back and finished
    b.end(gherq(true, true, 1)); // gave up
    expect(b.rows()).toEqual([
      ["2026-12-26", "Kelma", 3, 2, "", 3.5, "guesses, when won", 7],
      ["2026-12-26", "Sellum", 1, 0, "", 0, "lives left", 0],
      ["2026-12-26", "Kobba", 1, "", "", 2, "hints", 2],
      ["2026-12-26", "Għerq", 2, 1, 2, 3, "stars", 6],
    ]);
  });

  it("changes day at midnight in Malta, and finds a date Sheets has turned into its own", () => {
    let now = new Date("2026-12-26T22:59:00Z");
    const b = box(() => now);
    b.end(kelma(true, 3));
    b.rows()[0][0] = new Date("2026-12-26T05:00:00Z"); // midnight in the sheet's time zone
    b.end(kelma(true, 5));
    now = new Date("2026-12-26T23:01:00Z");
    b.end(kelma(true, 2));
    expect(b.rows().map((r) => r[2])).toEqual([2, 1]);
    expect(b.rows()[1][0]).toBe("2026-12-27");
  });

  it("refuses unknown games and impossible scores, and stops a flood", () => {
    let now = new Date("2026-12-26T12:00:00Z");
    const b = box(() => now);
    const good = gameTotals(kelma(true, 3));
    const bads: Record<string, string>[] = [{ game: "toString" }, { game: "" }, { score: "7" }, { score: "=1+1" }, { score: "-1" }, { score: "1e1" }];
    for (const bad of bads) expect(b.send({ ...good, ...bad }).ok).toBe(false);
    expect(b.rows()).toEqual([]);
    for (let i = 0; i < 600; i++) b.send(good);
    expect(b.send(good).ok).toBe(false);
    expect(b.rows()[0][2]).toBe(600);
    now = new Date("2026-12-26T12:10:00Z"); // the limit clears, even if results never stopped
    expect(b.send(good).ok).toBe(true);
  });
});

describe("sending a result", () => {
  afterEach(() => vi.unstubAllGlobals());
  const sent = (host: string) => {
    const fetch = vi.fn(() => Promise.resolve());
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("window", { location: { host } });
    track("game_end", kelma(true, 3));
    return fetch.mock.calls as unknown as [string, RequestInit][];
  };
  it("sends the result, without the word or anything about the player", () => {
    const [[url, init]] = sent("kelmtejn.mt");
    expect(url).toBe(SUGGEST_URL);
    expect(String(init.body)).toBe("kind=game&game=kelma&played=1&finished=1&won=1&score=3");
  });
  it("sends nothing from a test build", () => {
    expect(sent("localhost:4173")).toEqual([]);
  });
});
