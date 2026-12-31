import { afterEach, describe, expect, it, vi } from "vitest";
import { translate } from "../lib/translate";
import { EXAMPLES } from "../lib/speak";

const answer = (status: number, body: unknown) => vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }));
afterEach(() => vi.unstubAllGlobals());

describe("the English of a whole text", () => {
  it("asks once for a text, and sends it in the body only", async () => {
    const ask = answer(200, { english: "My name is Maria." });
    vi.stubGlobal("fetch", ask);
    for (let i = 0; i < 2; i++) expect(await translate("Jien jisimni Marija.")).toEqual({ ok: true, english: "My name is Maria.", by: "google" });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask.mock.calls[0][0]).not.toContain("Marija");
    expect(ask.mock.calls[0][1]?.body).toBe("Jien jisimni Marija.");
  });
  it("never asks a machine for a ready example, or for what can't be translated", async () => {
    const ask = answer(200, { english: "x" });
    vi.stubGlobal("fetch", ask);
    for (const e of EXAMPLES) expect(await translate(e.text)).toEqual({ ok: true, english: e.english, by: "us" });
    expect(await translate("a".repeat(501))).toEqual({ ok: false, why: "long" });
    expect(ask).not.toHaveBeenCalled();
  });
  it("says why there is none, and asks again next time", async () => {
    vi.stubGlobal("fetch", answer(503, { why: "resting" }));
    expect(await translate("Kelma waħda")).toEqual({ ok: false, why: "resting" });
    vi.stubGlobal("fetch", answer(500, { why: "<b>" }));
    expect(await translate("Kelma waħda")).toEqual({ ok: false, why: "offline" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("no network")));
    expect(await translate("Kelma waħda")).toEqual({ ok: false, why: "offline" });
  });
  it("throws only when the page stops it", async () => {
    const stop = new AbortController();
    stop.abort();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("stopped", "AbortError")));
    await expect(translate("Kelma oħra", stop.signal)).rejects.toThrow();
  });
});
