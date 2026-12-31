import noSound from "../data/dizzjunarju/no-sound.json";
import { asset } from "./site";
import { soundIndex, soundKey, soundPack } from "./sound-pack";

/**
 * Says a dictionary word aloud, in Microsoft's Maltese voice Grace (scripts/build-sounds.mjs). A word's sound is
 * fetched when it is asked for, in one small file with about a dozen others, and kept while the page is open.
 */

const silent = new Set([...noSound.wrong, ...noSound.missing].map(soundKey));
/** Whether there is a sound for a word: some are still to be made, and some the voice says wrongly. */
export const canSay = (w: string) => !silent.has(soundKey(w));

const packs = new Map<string, Promise<Map<string, string>>>();
/** Fetches a word's sound, so that it is there when the finger lifts. */
export function fetchSound(w: string): Promise<Map<string, string>> {
  const name = soundPack(w);
  let pack = packs.get(name);
  if (!pack) {
    pack = fetch(asset(`/sounds/${name}.bin`)).then(async (r) => {
      if (!r.ok) throw new Error(`sounds/${name}.bin: ${r.status}`);
      const data = await r.arrayBuffer();
      return new Map([...soundIndex(data)].map(([word, [start, end]]) => [word, URL.createObjectURL(new Blob([data.slice(start, end)], { type: "audio/mpeg" }))]));
    });
    packs.set(name, pack);
    pack.catch(() => packs.delete(name)); // so the next tap tries again
  }
  return pack;
}

let player: HTMLAudioElement | undefined;
let stop: (() => void) | undefined;
/** Stops the word being said, for something else that is about to speak. */
export function hush() {
  stop?.();
  player?.pause();
}
// an eighth of a millisecond of nothing, for the first tap
const NOTHING = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";

/**
 * Plays a word; `started` is called when it is first heard. Resolves when it has ended, or another word took its
 * place. Rejects if it couldn't be played.
 */
export async function say(w: string, started: () => void): Promise<void> {
  stop?.();
  let mine = true;
  const stopped = new Promise<void>((done) => {
    stop = () => {
      mine = false;
      done();
    };
  });
  if (!player) {
    player = new Audio();
    // Safari lets a page play a sound only from a tap, and by the time the file has come the tap is over; a player
    // that has once played from a tap may go on
    player.src = NOTHING;
    player.play().catch(() => {});
  }
  const p = player;
  const url = (await fetchSound(w)).get(soundKey(w));
  if (!mine) return;
  if (!url) throw new Error(`no sound for ${w}`);
  p.src = url;
  const ended = new Promise<void>((done, failed) => {
    p.onended = () => done();
    p.onerror = () => failed(p.error);
  });
  try {
    await p.play();
  } catch (e) {
    if (!mine) return;
    throw e;
  }
  if (!mine) return;
  started();
  await Promise.race([ended, stopped]);
}
