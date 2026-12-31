import { afterEach, describe, expect, it, vi } from "vitest";
import { type Mark, MAX_CHARS, readable, speechMarkup, textProblem, wordSpans, wordTimes } from "../lib/listen-text";
import { LIMITS, TRANSLATE_LIMITS, book, emptyLedger, giveBack, turn } from "../services/listen/gate";
import { MAX_TRANSLATE, plainText, translateProblem } from "../services/listen/translate-text";
import service, { Gate, visitorOf } from "../services/listen/worker";

const words = (t: string) => wordSpans(t).map((s) => t.slice(s.start, s.end));

describe("the text", () => {
  it("keeps articles, apostrophes and times in one word", () => {
    expect(words("X'ħin jiftaħ l-uffiċċju tal-posta?")).toEqual(["X'ħin", "jiftaħ", "l-uffiċċju", "tal-posta"]);
    expect(words("Nista' nħallas f’idu, fl-10:30.")).toEqual(["Nista'", "nħallas", "f’idu", "fl-10:30"]);
  });
  it("blanks what can't be read without moving the rest", () => {
    const t = "Bonġu 👋🏽 <b>Привет</b> ħabib";
    expect(readable(t)).toHaveLength(t.length);
    expect(words(t)).toEqual(["Bonġu", "b", "b", "ħabib"]);
    expect(words("Bonġu ❤️ ħabib")).toEqual(["Bonġu", "ħabib"]);
    expect(words("X´ħin iva,le tajjeb.Grazzi 1️⃣ 3,50")).toEqual(["X´ħin", "iva", "le", "tajjeb", "Grazzi", "1", "3,50"]);
  });
  it("says why a text can't be read", () => {
    expect(textProblem("a".repeat(MAX_CHARS))).toBeNull();
    expect(textProblem("a".repeat(MAX_CHARS + 1))).toBe("long");
    for (const t of ["", "  ", "?!", "👋", "❤️", "Привет"]) expect(textProblem(t)).toBe("text");
  });
  it("writes the approved rules for the voice", () => {
    expect(speechMarkup("Grazzi ħafna, narak  għada.", "normal")).toBe('Grazzi ħafna,<break time="300ms"/> narak għada.');
    expect(speechMarkup("Għandi d-deni.", "normal")).toBe("Għandi d-deni.");
    expect(speechMarkup("Deni għoli", "normal")).toBe('<prosody rate="+30%">Deni</prosody> għoli');
    expect(speechMarkup("Deni għoli", "slow")).toBe('<prosody rate="-30%">Deni għoli</prosody>');
  });
  it("adds few pauses, since Microsoft counts them", () => {
    expect(speechMarkup("a, ".repeat(66) + "a", "slow").length).toBeLessThan(450);
  });
  it("lets no markup through", () => {
    expect(speechMarkup('</voice><audio src="x"/>&amp;', "normal")).not.toMatch(/[<>&](?!#34;)/);
  });
});

describe("the start of each word", () => {
  // as Microsoft sent them on 31 December 2026
  const nista: Mark[] = [["Nista", 0.175], ["'", 0.4125], ["nħallas", 0.4125], ["bil-karta", 0.825]].map(([text, at]) => ({ text, at }) as Mark);
  it("joins a word the voice splits", () => expect(wordTimes("Nista' nħallas bil-karta?", nista)).toEqual([0.175, 0.4125, 0.825]));
  it("tells apart a word that comes twice", () =>
    expect(wordTimes("Le, le", [{ text: "Le", at: 0.1 }, { text: "le", at: 0.6 }])).toEqual([0.1, 0.6]));
  it("finds letters typed as a letter and a dot", () => {
    const t = "Il-ġurnata sabiħa ż-żejda".normalize("NFD");
    expect(wordTimes(t, [{ text: "Il-ġurnata", at: 0.1 }, { text: "sabiħa", at: 0.5 }, { text: "ż-żejda", at: 0.9 }])).toEqual([0.1, 0.5, 0.9]);
    expect(speechMarkup(t, "normal")).toBe("Il-ġurnata sabiħa ż-żejda".normalize("NFC"));
  });
  it("fills in a word without a time", () => {
    expect(wordTimes("a b c", [{ text: "a", at: 1 }, { text: "c", at: 2 }])).toEqual([1, 1.5, 2]);
    expect(wordTimes("a b", [])).toEqual([0, 0]);
    expect(wordTimes("a b", [{ text: "zz", at: 1 }, { text: "b", at: 2 }])).toEqual([2, 2]);
  });
});

describe("the limits", () => {
  const now = Date.UTC(2027, 0, 31, 23, 59),
    start = () => turn(emptyLedger(), now, () => "salt1");
  it("stops before Microsoft's free allowance, and starts again next month", () => {
    const full = { ...start(), chars: LIMITS.charsAMonth - 10 };
    expect(book(full, now, "a", 10).why).toBeNull();
    expect(book(full, now, "a", 11).why).toBe("resting");
    expect(turn(full, now + 120_000, () => "salt2").chars).toBe(0);
    expect(LIMITS.charsAMonth).toBeLessThan(500_000);
  });
  it("keeps one day from using up the month", () => {
    const l = { ...start(), today: LIMITS.charsADay };
    expect(book(l, now, "a", 1).why).toBe("resting");
    expect(turn(l, now + 120_000, () => "").today).toBe(0);
  });
  it("gives back what was never used", () => {
    const l = start();
    expect(giveBack(book(l, now, "a", 9).ledger, "a", 9)).toMatchObject({ chars: 0, today: 0, visitors: { a: 0 } });
  });
  it("holds back after 18 in a minute, for a minute", () => {
    let l = start();
    for (let i = 0; i < LIMITS.newAMinute; i++) l = book(l, now, `v${i}`, 1).ledger;
    expect(book(l, now, "x", 1).why).toBe("busy");
    expect(book(turn(l, now + 60_000, () => ""), now + 60_000, "x", 1).why).toBeNull();
  });
  it("refuses when a count is broken, instead of having no limit", () => {
    expect(book({ ...emptyLedger(), chars: NaN }, 0, "a", 10).why).toBe("resting");
    expect(book(emptyLedger(), 0, "a", undefined as unknown as number).why).toBe("resting");
  });
  it("gives each visitor a day's share, then forgets them", () => {
    const l = { ...start(), visitors: { a: LIMITS.newAVisitorADay } };
    expect(book(l, now, "a", 1).why).toBe("visitor");
    expect(book(l, now, "b", 1).why).toBeNull();
    const next = turn(l, now + 120_000, () => "salt2");
    expect([next.visitors, next.salt]).toEqual([{}, "salt2"]);
  });
  it("counts one household as one visitor", () => {
    expect(visitorOf("1.2.3.4")).toBe("1.2.3.4");
    expect(visitorOf("2001:db8:1:2:3:4:5:6")).toBe("2001:db8:1:2");
    expect(visitorOf("2001:db8::6")).toBe("2001:db8:0:0");
  });
});

/** A stand-in for Microsoft's voice: answers the last message with these. */
class FakeSocket extends EventTarget {
  binaryType = "";
  sent: string[] = [];
  constructor(private replies: (string | ArrayBuffer)[]) {
    super();
  }
  accept() {}
  close() {}
  send(m: string) {
    this.sent.push(m);
    if (/Path: ssml/.test(m)) queueMicrotask(() => this.replies.forEach((data) => this.dispatchEvent(new MessageEvent("message", { data }))));
  }
}
const audio = (body: number[]) => {
  const head = new TextEncoder().encode("X-RequestId:1\r\nPath:audio\r\n");
  return new Uint8Array([0, head.length, ...head, ...body]).buffer;
};
const mark = (Text: string, Offset: number, BoundaryType = "WordBoundary") =>
  `Path:audio.metadata\r\n\r\n${JSON.stringify({ Metadata: [{ Type: "WordBoundary", Data: { Offset, text: { Text, BoundaryType } } }] })}`;
const GOOD = ["Path:turn.start\r\n\r\n{}", mark("Bonġu", 1_000_000), mark("!", 9_000_000, "PunctuationBoundary"), audio([1, 2]), audio([3]), "Path:turn.end\r\n\r\n{}"];

function setup(replies: (string | ArrayBuffer)[] = GOOD, status = 101) {
  const socket = new FakeSocket(replies),
    voice = vi.fn(async (_url: string, _init: { headers: Record<string, string> }) => ({ status, webSocket: status === 101 ? socket : null }));
  vi.stubGlobal("fetch", voice);
  const store = new Map<string, { value: ArrayBuffer; metadata: unknown }>(),
    memory = new Map<string, unknown>(),
    gate = new Gate({ storage: { get: async (k) => memory.get(k), put: async (k, v) => void memory.set(k, v) } }),
    env = {
      SPEECH_KEY: "secret",
      SPEECH_HOST: "voice.example",
      ORIGINS: "https://kelmtejn.mt https://www.kelmtejn.mt",
      SOUNDS: {
        getWithMetadata: async (k: string) => store.get(k) ?? { value: null, metadata: null },
        put: async (k: string, value: ArrayBuffer, o: { metadata: unknown }) => void store.set(k, { value, metadata: o.metadata }),
      },
      GATE: { idFromName: (n: string) => n, get: () => ({ fetch: (url: string, init: RequestInit) => gate.fetch(new Request(url, init)) }) },
    },
    ask = (text: string, { speed = "normal", origin = "https://kelmtejn.mt", method = "POST" } = {}) =>
      service.fetch(
        new Request(`https://listen.example/?speed=${speed}`, { method, headers: { Origin: origin, "CF-Connecting-IP": "1.2.3.4" }, ...(method === "POST" && { body: text }) }),
        env as unknown as Parameters<typeof service.fetch>[1],
        { waitUntil() {} },
      ),
    ledger = () => memory.get("ledger") as ReturnType<typeof emptyLedger>;
  return { ask, voice, socket, store, ledger };
}

describe("the service", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("gives the sound and the times, and saves them", async () => {
    const { ask, voice, socket, store, ledger } = setup();
    for (let i = 0; i < 2; i++) {
      const r = await ask("Bonġu!");
      expect([r.status, r.headers.get("X-Words"), r.headers.get("Access-Control-Allow-Origin")]).toEqual([200, "0.1", "https://kelmtejn.mt"]);
      expect([...new Uint8Array(await r.arrayBuffer())]).toEqual([1, 2, 3]);
    }
    expect(voice).toHaveBeenCalledTimes(1);
    expect(socket.sent[2]).toContain(">Bonġu!</voice>");
    expect(ledger().chars).toBe(6);
    // nothing about the text or the visitor is kept in the open
    expect(JSON.stringify([...store.keys()])).toMatch(/^\["[0-9a-f]{64}"\]$/);
    expect(JSON.stringify([ledger(), [...store]])).not.toMatch(/Bonġu|1\.2\.3\.4/);
  });
  it("says how many the visitor has left, and doesn't count a saved sound", async () => {
    const { ask, ledger } = setup();
    expect((await ask("Bonġu!")).headers.get("X-Left")).toBe("listen=39");
    expect((await ask("Bonġu!")).headers.get("X-Left")).toBeNull();
    const l = ledger();
    for (const v of Object.keys(l.visitors)) l.visitors[v] = LIMITS.newAVisitorADay;
    const r = await ask("Bonġu!", { speed: "slow" });
    expect([r.status, r.headers.get("X-Left")]).toEqual([429, "listen=0"]);
  });
  it("keeps slow and normal apart", async () => {
    const { ask, voice } = setup();
    await ask("Bonġu!");
    await ask("Bonġu!", { speed: "slow" });
    expect(voice).toHaveBeenCalledTimes(2);
  });
  it("answers only the site, and only what can be read", async () => {
    const { ask, voice } = setup();
    expect((await ask("Bonġu!", { origin: "https://other.example" })).status).toBe(403);
    expect((await ask("", { method: "GET" })).status).toBe(405);
    expect(await (await ask("a".repeat(201))).json()).toEqual({ why: "long" });
    expect(await (await ask("ħ".repeat(3000))).json()).toEqual({ why: "long" });
    expect(await (await ask("👋")).json()).toEqual({ why: "text" });
    expect(voice).not.toHaveBeenCalled();
  });
  it("uses up nothing when Microsoft can't be reached", async () => {
    const { ask, ledger } = setup(GOOD, 401);
    expect(await (await ask("Bonġu!")).json()).toEqual({ why: "offline" });
    await vi.waitFor(() => expect(ledger()).toMatchObject({ chars: 0, today: 0 }));
    const { ask: ask2 } = setup(GOOD, 429);
    expect(await (await ask2("Bonġu!")).json()).toEqual({ why: "busy" });
  });
  it("saves nothing when no sound comes back", async () => {
    const { ask, store } = setup(["Path:turn.end\r\n\r\n{}"]);
    expect(await (await ask("Bonġu!")).json()).toEqual({ why: "offline" });
    expect(store.size).toBe(0);
  });
});

describe("translation", () => {
  afterEach(() => void vi.unstubAllGlobals());

  /** The service with a stand-in for Google. Each ledger, by its name, has a memory of its own, as at Cloudflare. */
  function google(reply: () => Response | Promise<Response>, key: string | undefined = "secret", voiceGate?: () => Promise<Response>) {
    const asked = vi.fn(async (_url: string, _init: { headers: Record<string, string>; body: string }) => reply());
    vi.stubGlobal("fetch", asked);
    const ledgers: Record<string, Map<string, unknown>> = {};
    const get = (name: string) => {
      if (voiceGate && name === "gate") return { fetch: voiceGate };
      const memory = (ledgers[name] ??= new Map()),
        gate = new Gate({ storage: { get: async (k) => memory.get(k), put: async (k, v) => void memory.set(k, v) } });
      return { fetch: (url: string, init: RequestInit) => gate.fetch(new Request(url, init)) };
    };
    const env = { TRANSLATE_KEY: key, ORIGINS: "https://kelmtejn.mt", GATE: { idFromName: (n: string) => n, get } };
    const ask = (body: string, ip = "1.2.3.4") =>
      service.fetch(
        new Request("https://listen.example/translate", { method: "POST", headers: { Origin: "https://kelmtejn.mt", "CF-Connecting-IP": ip }, body }),
        env as unknown as Parameters<typeof service.fetch>[1],
        { waitUntil() {} },
      );
    return { ask, asked, ledgers, ledger: () => ledgers.translate?.get("ledger") as ReturnType<typeof emptyLedger> };
  }
  const english = (translatedText: string) => () => Response.json({ data: { translations: [{ translatedText }] } });

  it("gives the English, from the standard model, on a ledger of its own", async () => {
    const { ask, asked, ledgers, ledger } = google(english("my name is cow"));
    const r = await ask("  jien   jisimni baqra ");
    expect([r.status, r.headers.get("Cache-Control"), await r.json()]).toEqual([200, "no-store", { english: "my name is cow" }]);
    const [url, init] = asked.mock.calls[0];
    expect(url).not.toMatch(/secret|baqra/);
    expect(init.headers["X-Goog-Api-Key"]).toBe("secret");
    expect(JSON.parse(init.body)).toEqual({ q: "jien jisimni baqra", source: "mt", target: "en", format: "text", model: "nmt" });
    expect(ledger().chars).toBe(18);
    // the voice's ledger is only looked at
    expect(ledgers.gate.size).toBe(0);
    expect(r.headers.get("X-Left")).toBe("listen=40;translate=59");
    expect(JSON.stringify(ledger())).not.toMatch(/baqra|1\.2\.3\.4/);
  });
  it("doesn't need the voice's counter, and can't use it up through a Gate from before the change", async () => {
    // such a Gate books whatever it is sent: more than any limit is refused
    expect(book(emptyLedger(), 0, "a", 1e9).why).toBe("resting");
    for (const stuck of [() => new Promise<Response>(() => {}), () => Promise.reject(new Error("down")), async () => Response.json({ why: "resting" })]) {
      const { ask } = google(english("hello"), "secret", stuck);
      const r = await ask("Bonġu");
      expect([r.status, r.headers.get("X-Left")]).toEqual([200, "translate=59"]);
    }
  });
  it("works on without a key, asking Google nothing", async () => {
    const { ask, asked } = google(english("x"), "");
    expect(await (await ask("Bonġu")).json()).toEqual({ why: "offline" });
    expect(asked).not.toHaveBeenCalled();
  });
  it("takes one short text, and only text", async () => {
    const { ask, asked } = google(english("x"));
    expect(await (await ask("ħ".repeat(MAX_TRANSLATE + 1))).json()).toEqual({ why: "long" });
    expect(await (await ask("👋 123")).json()).toEqual({ why: "text" });
    expect(asked).not.toHaveBeenCalled();
    expect((await ask("ħ".repeat(MAX_TRANSLATE))).status).toBe(200);
    expect(translateProblem(" ".repeat(900) + "iva")).toBeNull();
    expect(plainText(" Bonġu \n\n  kif  int ".normalize("NFD"))).toBe("Bonġu\nkif int");
  });
  it("counts what Google used, and only that", async () => {
    const refused = google(() => new Response("{}", { status: 403 }));
    expect(await (await refused.ask("Bonġu")).json()).toEqual({ why: "offline" });
    await vi.waitFor(() => expect(refused.ledger()).toMatchObject({ chars: 0, today: 0 }));
    const busy = google(() => new Response("{}", { status: 429 }));
    expect(await (await busy.ask("Bonġu")).json()).toEqual({ why: "busy" });
    for (const reply of [() => new Response("{}", { status: 500 }), () => new Response("<html>"), () => Promise.reject(new TypeError("lost"))]) {
      const lost = google(reply);
      expect(await (await lost.ask("Bonġu")).json()).toEqual({ why: "offline" });
      expect(lost.ledger().chars).toBe(5);
    }
  });
  it("stops before Google would charge", async () => {
    // Google's month ends some hours after ours, so a day's worth can fall on top
    expect(TRANSLATE_LIMITS.charsAMonth + TRANSLATE_LIMITS.charsADay).toBeLessThan(500_000);
    const { ask, asked, ledgers } = google(english("x"));
    await ask("Bonġu");
    const memory = ledgers.translate,
      l = memory.get("ledger") as ReturnType<typeof emptyLedger>;
    memory.set("ledger", { ...l, chars: TRANSLATE_LIMITS.charsAMonth - 4 });
    expect(await (await ask("Bonġu")).json()).toEqual({ why: "resting" });
    memory.set("ledger", { ...l, visitors: Object.fromEntries(Object.keys(l.visitors).map((v) => [v, TRANSLATE_LIMITS.newAVisitorADay])) });
    const stopped = await ask("Bonġu");
    expect([await stopped.json(), stopped.headers.get("X-Left")]).toEqual([{ why: "visitor" }, "listen=40;translate=0"]);
    expect((await ask("Bonġu", "5.6.7.8")).status).toBe(200);
    expect(asked).toHaveBeenCalledTimes(2);
  });
});

describe("the page's side", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock("../lib/site");
    vi.resetModules();
  });
  const load = async (LISTEN_URL: string) => {
    vi.resetModules();
    vi.doMock("../lib/site", () => ({ LISTEN_URL }));
    return import("../lib/listen");
  };

  it("says there is no Listen until the service has an address", async () => {
    const { canListen, listen } = await load("");
    expect([canListen, await listen("Bonġu")]).toEqual([false, { ok: false, why: "offline" }]);
  });
  it("places each word in the text, and asks once for the same one", async () => {
    const ask = vi.fn(async () => new Response(new Uint8Array(6000), { headers: { "X-Words": "0.1,0.5" } }));
    vi.stubGlobal("fetch", ask);
    const { listen } = await load("https://listen.example/");
    for (let i = 0; i < 2; i++) {
      const r = await listen("Bonġu, Marija!");
      expect(r).toMatchObject({ ok: true, seconds: 1, words: [{ start: 0, end: 5, at: 0.1 }, { start: 7, end: 13, at: 0.5 }] });
      if (r.ok) URL.revokeObjectURL(r.url);
    }
    expect(ask).toHaveBeenCalledTimes(1);
  });
  it("passes on why, and throws only when stopped", async () => {
    const { listen } = await load("https://listen.example/");
    vi.stubGlobal("fetch", async () => Response.json({ why: "resting" }, { status: 503 }));
    expect(await listen("Bonġu")).toEqual({ ok: false, why: "resting" });
    vi.stubGlobal("fetch", async () => new Response("<html>", { status: 500 }));
    expect(await listen("Bonġu")).toEqual({ ok: false, why: "offline" });
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("no network")));
    expect(await listen("Bonġu")).toEqual({ ok: false, why: "offline" });
    await expect(listen("Bonġu", "normal", AbortSignal.abort(new Error("stop")))).rejects.toThrow("stop");
  });
});
