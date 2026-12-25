/**
 * The dictionary's sounds (public/sounds, made by scripts/build-sounds.mjs): one short mp3 for each spelling, several
 * to a file, so 13,700 words are about 1,000 files and not 13,700. Which file a word is in follows from its letters,
 * so a page needs no list. A file is the length of its index (4 bytes), the index, then the mp3s end to end.
 */
export const SOUND_PACKS = 1024;

/** One recording serves a spelling in both cases: Ewropew, ewropew. */
export const soundKey = (w: string) => w.normalize("NFC").toLowerCase();

export function soundPack(w: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(soundKey(w))) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return String(h % SOUND_PACKS).padStart(4, "0");
}

/** Where each word's mp3 starts and ends in a file. */
export function soundIndex(pack: ArrayBuffer): Map<string, [start: number, end: number]> {
  const size = new DataView(pack).getUint32(0, true);
  const words = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, size))) as [string, number][];
  let at = 4 + size;
  return new Map(words.map(([w, length]) => [w, [at, (at += length)]]));
}
