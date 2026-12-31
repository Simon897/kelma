/**
 * The Listen service: reads one Maltese sentence aloud. A Cloudflare Worker, because the voice needs a secret key and
 * the site is only files. README.md here says how it is set up. The page calls it through lib/listen.ts.
 *
 * POST / with the text as the body, and ?speed=slow for the slow recording. The answer is an mp3, with the start of each
 * word in seconds in the X-Words header, in the order of wordSpans(). Or {why} with a 4xx or 5xx status.
 *
 * POST /translate with the text as the body gives {english}, or {why} in the same way (translate.ts).
 *
 * X-Left says how many the visitor has left today, as "listen=37;translate=52": both with a translation, the first with a new sound.
 *
 * Nothing here logs the text. A saved sound is filed under a fingerprint of its text, never the text itself.
 */
import { type Mark, type Speed, speechMarkup, spokenText, textProblem, wordTimes } from "../../lib/listen-text.ts";
import { type Ledger, LIMITS, TRANSLATE_LIMITS, book, emptyLedger, giveBack, leftFor, turn } from "./gate.ts";
import { TranslateError, toEnglish } from "./translate.ts";
import { plainText, translateProblem } from "./translate-text.ts";

// The few Cloudflare types used, so the site needs no extra package.
type Kv = {
  getWithMetadata(key: string, type: "arrayBuffer"): Promise<{ value: ArrayBuffer | null; metadata: unknown }>;
  put(key: string, value: ArrayBuffer, options: { expirationTtl: number; metadata: unknown }): Promise<void>;
};
type Stub = { fetch(url: string, init: { method: string; body: string }): Promise<Response> };
/** TRANSLATE_KEY is missing until the user adds it: translation then answers "offline", and the voice works on. */
type Env = { TRANSLATE_KEY?: string; SPEECH_KEY: string; SPEECH_HOST: string; ORIGINS: string; SOUNDS: Kv; GATE: { idFromName(name: string): unknown; get(id: unknown): Stub } };
type Context = { waitUntil(p: Promise<unknown>): void };
type Socket = WebSocket & { accept(): void };

/** Raise this when speechMarkup changes, so that no sentence is answered with a sound made the old way. */
const VERSION = 1;
const KEEP_SECONDS = 90 * 24 * 3600;
const WAIT_MS = 15_000;

const id = () => crypto.randomUUID().replaceAll("-", "").toUpperCase();
const hex = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Who is asking, for the daily limit: the address, or for IPv6 the part one household shares. */
export function visitorOf(ip: string): string {
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::"),
    h = head ? head.split(":") : [],
    t = tail ? tail.split(":") : [];
  const full = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t];
  return full.slice(0, 4).join(":");
}

export class Gate {
  private storage: { get(key: string): Promise<unknown>; put(key: string, value: unknown): Promise<void> };
  constructor(state: { storage: Gate["storage"] }) {
    this.storage = state.storage;
  }
  async fetch(request: Request): Promise<Response> {
    const ask = (await request.json()) as { ip: string; chars: number; giveBack?: boolean; translate?: boolean; /** only asks how many are left, and books nothing */ look?: boolean },
      limits = ask.translate ? TRANSLATE_LIMITS : LIMITS,
      now = Date.now();
    let l = turn(((await this.storage.get("ledger")) as Ledger | undefined) ?? emptyLedger(), now, id);
    const visitor = (await hex(l.salt + ask.ip)).slice(0, 16);
    if (ask.look) return Response.json({ why: null, left: leftFor(l, visitor, limits) });
    let why: string | null = null;
    if (ask.giveBack) l = giveBack(l, visitor, ask.chars);
    else ({ ledger: l, why } = book(l, now, visitor, ask.chars, limits));
    await this.storage.put("ledger", l);
    return Response.json({ why, left: leftFor(l, visitor, limits) });
  }
}

class VoiceError extends Error {
  constructor(
    readonly why: "busy" | "offline",
    /** True when Microsoft never got the text, so nothing was used up. */
    readonly unused: boolean,
  ) {
    super(why);
  }
}

/** Asks Microsoft's voice, Grace, for the sound and the start of each word. Only the WebSocket gives the times. */
async function speak(env: Env, markup: string): Promise<{ sound: ArrayBuffer; marks: Mark[] }> {
  const opened = await fetch(`https://${env.SPEECH_HOST}/tts/cognitiveservices/websocket/v1`, {
    headers: { Upgrade: "websocket", "Ocp-Apim-Subscription-Key": env.SPEECH_KEY, "X-ConnectionId": id() },
    signal: AbortSignal.timeout(WAIT_MS),
  }).catch(() => null);
  const ws = (opened as { webSocket?: Socket | null } | null)?.webSocket;
  if (!ws) throw new VoiceError(opened?.status === 429 ? "busy" : "offline", true);
  ws.binaryType = "arraybuffer";
  ws.accept();
  const parts: Uint8Array<ArrayBuffer>[] = [],
    marks: Mark[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const done = new Promise<void>((ok, no) => {
    const fail = () => no(new VoiceError("offline", false));
    timer = setTimeout(fail, WAIT_MS);
    ws.addEventListener("close", fail);
    ws.addEventListener("error", fail);
    ws.addEventListener("message", ({ data }: MessageEvent<string | ArrayBuffer>) => {
      try {
        if (typeof data !== "string") {
          const head = new DataView(data).getUint16(0);
          if (/path:\s*audio\b/i.test(new TextDecoder().decode(new Uint8Array(data, 2, head)))) parts.push(new Uint8Array(data, 2 + head));
          return;
        }
        const cut = data.indexOf("\r\n\r\n"),
          path = /path:\s*(\S+)/i.exec(data.slice(0, cut))?.[1];
        if (path === "audio.metadata") {
          type Item = { Type: string; Data: { Offset: number; text?: { Text: string; BoundaryType: string } } };
          for (const { Type, Data } of (JSON.parse(data.slice(cut + 4)) as { Metadata: Item[] }).Metadata)
            if (Type === "WordBoundary" && Data.text?.BoundaryType === "WordBoundary") marks.push({ text: Data.text.Text, at: Data.Offset / 1e7 });
        }
        if (path === "turn.end") ok();
      } catch {
        fail();
      }
    });
  });
  done.catch(() => {}); // sending can fail before anyone waits for it
  const turnId = id(),
    send = (path: string, type: string, body: string) =>
      ws.send(`X-Timestamp: ${new Date().toISOString()}\r\nPath: ${path}\r\nX-RequestId: ${turnId}\r\nContent-Type: ${type}\r\n\r\n${body}`);
  try {
    send("speech.config", "application/json", JSON.stringify({ context: { system: { name: "SpeechSDK", version: "1.53.0", build: "JavaScript", lang: "JavaScript" } } }));
    const metadataOptions = { punctuationBoundaryEnabled: true, sessionEndEnabled: true, wordBoundaryEnabled: true };
    send("synthesis.context", "application/json", JSON.stringify({ synthesis: { audio: { metadataOptions, outputFormat: "audio-24khz-48kbitrate-mono-mp3" } } }));
    send("ssml", "application/ssml+xml", `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="mt-MT"><voice name="mt-MT-GraceNeural">${markup}</voice></speak>`);
    await done;
  } catch (e) {
    throw e instanceof VoiceError ? e : new VoiceError("offline", false);
  } finally {
    clearTimeout(timer);
    try {
      ws.close();
    } catch {}
  }
  if (!parts.length) throw new VoiceError("offline", false);
  return { sound: await new Blob(parts).arrayBuffer(), marks };
}

const STATUS = { long: 413, text: 422, busy: 429, visitor: 429, resting: 503, offline: 502 } as const;

/** The body as text, or null when it is far longer than any text the service reads. */
async function bodyText(request: Request): Promise<string | null> {
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > 4000) {
      await reader.cancel();
      return null;
    }
    parts.push(value);
  }
  return new Blob(parts).text();
}

/** Tells a ledger what is wanted, and says why not when it is over a limit. The voice and translation each have a ledger, by name. */
const gateOf = (env: Env, name: "gate" | "translate") => {
  const gate = env.GATE.get(env.GATE.idFromName(name));
  return async (body: object) => ((await (await gate.fetch("https://gate/", { method: "POST", body: JSON.stringify(body) })).json()) as { why: "busy" | "visitor" | "resting" | null; left: number });
};

/**
 * How many recordings the visitor has left, or null: translation never waits long for the voice's counter. While a deployment
 * spreads, a Gate from before `look` can get this and would book it, so it asks for more than any limit allows.
 */
const lookAt = (env: Env, ip: string) =>
  Promise.race([gateOf(env, "gate")({ look: true, ip, chars: 1e9 }).then((r) => (r.why ? null : r), () => null), new Promise<null>((ok) => setTimeout(ok, 300, null))]);

const withLeft = (r: Response, left: string) => {
  r.headers.set("X-Left", left);
  return r;
};

async function translation(request: Request, env: Env, ctx: Context): Promise<Response> {
  const no = (why: keyof typeof STATUS) => Response.json({ why }, { status: STATUS[why] });
  const text = await bodyText(request);
  if (text === null) return no("long");
  const problem = translateProblem(text);
  if (problem) return no(problem);
  if (!env.TRANSLATE_KEY) return no("offline");
  const ask = { translate: true, ip: visitorOf(request.headers.get("CF-Connecting-IP") ?? ""), chars: [...plainText(text)].length },
    tell = gateOf(env, "translate");
  // the page learns both counts here, so that it needs no request of its own for them
  const [{ why, left }, listens] = await Promise.all([tell(ask), lookAt(env, ask.ip)]);
  const leftNow = [...(listens ? [`listen=${listens.left}`] : []), `translate=${left}`].join(";");
  if (why) return why === "visitor" ? withLeft(no(why), leftNow) : no(why);
  try {
    return withLeft(Response.json({ english: await toEnglish(env.TRANSLATE_KEY, text) }), leftNow);
  } catch (e) {
    if (!(e instanceof TranslateError)) throw e;
    if (e.unused) ctx.waitUntil(tell({ ...ask, giveBack: true }).catch(() => {}));
    return no(e.why);
  }
}

async function answer(request: Request, env: Env, ctx: Context): Promise<Response> {
  const no = (why: keyof typeof STATUS) => Response.json({ why }, { status: STATUS[why] });
  const yes = (sound: ArrayBuffer, times: number[]) =>
    new Response(sound, { headers: { "Content-Type": "audio/mpeg", "X-Words": times.map((t) => +t.toFixed(3)).join(",") } });

  const text = await bodyText(request);
  if (text === null) return no("long");
  const problem = textProblem(text);
  if (problem) return no(problem);
  const speed: Speed = new URL(request.url).searchParams.get("speed") === "slow" ? "slow" : "normal",
    key = await hex(`${VERSION}|${speed}|${spokenText(text)}`);

  // the free plan reads and saves a limited number a day: past that, the service works on without its store
  const saved = await env.SOUNDS.getWithMetadata(key, "arrayBuffer").catch(() => null);
  if (saved?.value) return yes(saved.value, (saved.metadata as { times: number[] }).times);

  const markup = speechMarkup(text, speed),
    ask = { ip: visitorOf(request.headers.get("CF-Connecting-IP") ?? ""), chars: [...markup].length },
    tell = gateOf(env, "gate");
  const { why, left } = await tell(ask);
  if (why) return why === "visitor" ? withLeft(no(why), "listen=0") : no(why);
  try {
    const { sound, marks } = await speak(env, markup),
      times = wordTimes(text, marks).map((t) => +t.toFixed(3));
    ctx.waitUntil(env.SOUNDS.put(key, sound, { expirationTtl: KEEP_SECONDS, metadata: { times } }).catch(() => {}));
    return withLeft(yes(sound, times), `listen=${left}`);
  } catch (e) {
    if (!(e instanceof VoiceError)) throw e;
    if (e.unused) ctx.waitUntil(tell({ ...ask, giveBack: true }).catch(() => {}));
    return no(e.why);
  }
}

const service = {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    // Only the site may ask. A program can pretend to be the site; the limits in gate.ts are what hold.
    const origin = request.headers.get("Origin") ?? "";
    if (!env.ORIGINS.split(" ").includes(origin)) return new Response(null, { status: 403 });
    if (request.method !== "POST") return new Response(null, { status: 405 });
    const r = await (new URL(request.url).pathname === "/translate" ? translation : answer)(request, env, ctx).catch(() => Response.json({ why: "offline" }, { status: 502 }));
    r.headers.set("Access-Control-Allow-Origin", origin);
    r.headers.set("Access-Control-Expose-Headers", "X-Words, X-Left");
    r.headers.set("Vary", "Origin");
    r.headers.set("Cache-Control", "no-store");
    return r;
  },
};
export default service;
