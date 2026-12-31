/**
 * Reads a text aloud and says which word is being heard. A ready example plays from its own file; any other text goes to the voice
 * (lib/listen.ts) in pieces, because it takes 200 characters at a time: the next piece is fetched while one plays, so only what is
 * heard is asked for.
 */
import examples from "../data/source/listen-examples.json";
import { canListen, listen } from "./listen";
import { hush } from "./say";
import { asset } from "./site";

export type Speed = "normal" | "slow";
export type Why = "long" | "text" | "busy" | "visitor" | "resting" | "offline";

interface Example {
  text: string;
  /** the whole sentence in English */
  english: string;
  sound: string;
  /** when each word or phrase starts, in seconds, at each speed */
  at: number[];
  slow?: number[];
}
export const EXAMPLES: Example[] = examples;

const same = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
const exampleOf = (text: string, speed: Speed) => EXAMPLES.find((e) => same(e.text) === same(text) && (speed === "normal" || e.slow));
/** Whether this text can be read at this speed: any text once the voice is on, the examples always. */
export const canSpeak = (text: string, speed: Speed = "normal") => canListen || !!exampleOf(text, speed);

export const PIECE = 200;
/** The text in pieces the voice takes, [start, end): whole sentences where they fit, else cut at a comma or a space. */
export function pieces(text: string, most = PIECE): [number, number][] {
  const out: [number, number][] = [];
  let from = 0;
  while (from < text.length) {
    from += text.slice(from).match(/^\s*/)![0].length;
    if (from >= text.length) break;
    let to = text.length;
    if (to - from > most) {
      const room = text.slice(from, from + most + 1);
      const cut = (re: RegExp) => [...room.matchAll(re)].map((m) => m.index + m[0].length).filter((n) => n <= most).at(-1);
      to = from + (cut(/[.!?…]+["”’')]*(?=\s)|\n/g) ?? cut(/[,;:](?=\s)/g) ?? cut(/\s/g) ?? most);
    }
    // a piece with no letters has nothing to say
    if (/\p{L}|\d/u.test(text.slice(from, to))) out.push([from, to]);
    from = to;
  }
  return out;
}

interface Sound {
  url: string;
  /** [position in the text of the piece, seconds] */
  words: [number, number][];
}
// the last sounds asked for, so that hearing a sentence again asks for nothing
const kept = new Map<string, Promise<Sound | Why>>();
function fetchPiece(piece: string, speed: Speed): Promise<Sound | Why> {
  const key = `${speed}:${piece}`;
  let sound = kept.get(key);
  if (!sound) {
    sound = listen(piece, speed).then((r) => (r.ok ? { url: r.url, words: r.words.map((w) => [w.start, w.at]) } : r.why), () => "offline" as const);
    sound.then((r) => typeof r === "string" && kept.delete(key));
  } else kept.delete(key);
  kept.set(key, sound); // the newest last
  if (kept.size > 16) {
    const [oldest, old] = kept.entries().next().value!;
    kept.delete(oldest);
    old.then((r) => typeof r !== "string" && URL.revokeObjectURL(r.url));
  }
  return sound;
}

let player: HTMLAudioElement | undefined;
let stopNow: (() => void) | undefined;
const NOTHING = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";

/** Stops what is being read; its speak() resolves. */
export function stopSpeaking() {
  stopNow?.();
}

/**
 * Reads `text`. `starts` holds where each word begins in it. `heard` is called with a word's number when it is heard, and with -1
 * when all is over or stopped. Resolves with why not, if it couldn't be read. `from`: a place in the text; whole pieces before it are left out.
 * Call it straight from a tap: Safari lets only a tap start a sound.
 */
export async function speak(text: string, starts: readonly number[], speed: Speed, heard: (word: number) => void, begun: () => void, from = 0): Promise<Why | undefined> {
  stopSpeaking();
  hush();
  let over = false;
  const stopped = new Promise<void>((done) => {
    stopNow = () => {
      over = true;
      stopNow = undefined;
      player?.pause();
      done();
    };
  });
  if (!player) {
    player = new Audio(NOTHING);
    player.play().catch(() => {});
  }
  const p = player;
  /** plays one sound to its end */
  const play = async ({ url, words }: Sound): Promise<boolean> => {
    p.src = url;
    const ended = new Promise<boolean>((done) => {
      p.onended = () => done(true);
      p.onerror = () => done(false);
    });
    try {
      await p.play();
    } catch {
      return over;
    }
    begun();
    let last = -1;
    let frame = 0;
    const look = () => {
      let i = -1;
      while (i + 1 < words.length && words[i + 1][1] <= p.currentTime + 0.03) i++;
      if (i >= 0 && i !== last) {
        last = i;
        const word = starts.findLastIndex((s) => s <= words[i][0]);
        if (word >= 0) heard(word);
      }
      frame = requestAnimationFrame(look);
    };
    look();
    const fine = await Promise.race([ended, stopped.then(() => true)]);
    cancelAnimationFrame(frame);
    return fine;
  };

  let why: Why | undefined;
  const example = exampleOf(text, speed);
  if (example) {
    const slow = speed === "slow";
    const at = slow ? example.slow! : example.at;
    if (!(await play({ url: asset(`/media/sentences/${example.sound}${slow ? "-slow" : ""}.mp3`), words: at.map((s, i) => [starts[i] ?? 0, s]) }))) why = "offline";
  } else {
    const parts = pieces(text).filter(([, to]) => to > from);
    if (!parts.length) why = "text";
    for (const [n, [start, end]] of parts.entries()) {
      const sound = await Promise.race([fetchPiece(text.slice(start, end), speed), stopped]);
      if (over || !sound) break;
      if (typeof sound === "string") {
        why = sound;
        break;
      }
      const next = parts[n + 1];
      if (next) void fetchPiece(text.slice(...next), speed);
      if (!(await play({ url: sound.url, words: sound.words.map(([at, s]) => [at + start, s]) }))) {
        why = "offline";
        break;
      }
      if (over) break;
    }
  }
  // another text may have taken its place
  if (!over) {
    stopNow = undefined;
  }
  heard(-1);
  return over ? undefined : why;
}
