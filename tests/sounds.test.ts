import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import noSound from "../data/dizzjunarju/no-sound.json";
import words from "../data/dizzjunarju/words.json";
import { SOUND_PACKS, soundIndex, soundKey, soundPack } from "../lib/sound-pack";

const read = (name: string) => {
  const b = readFileSync(`public/sounds/${name}.bin`);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
};
const files = readdirSync("public/sounds");
const packs = new Map(files.map((f) => [f.slice(0, 4), read(f.slice(0, 4))]));
const spellings = [...new Set((words as unknown as [string][]).map(([w]) => w))];

describe("the dictionary's sounds", () => {
  it("has a sound for every word, or lists it as having none", () => {
    const silent = new Set([...noSound.wrong, ...noSound.missing].map(soundKey));
    const wrong = spellings.filter((w) => {
      const there = soundIndex(packs.get(soundPack(w))!).has(soundKey(w));
      return there === silent.has(soundKey(w));
    });
    expect(wrong, "run node scripts/build-sounds.mjs, which lists the words without a sound").toEqual([]);
  });

  it("keeps each sound whole, in the file its letters point to", () => {
    expect(files).toHaveLength(SOUND_PACKS);
    const seen = new Set<string>();
    for (const [name, pack] of packs) {
      const bytes = new Uint8Array(pack);
      let end = 0;
      for (const [w, [from, to]] of soundIndex(pack)) {
        expect(soundPack(w)).toBe(name);
        expect(seen.has(w)).toBe(false);
        seen.add(w);
        expect(to - from).toBeGreaterThan(1500);
        // an mp3's first frame
        expect(bytes[from] === 0xff && (bytes[from + 1] & 0xe0) === 0xe0, w).toBe(true);
        end = to;
      }
      if (end) expect(end).toBe(bytes.length);
    }
  });

  it("gives both cases of a word the same sound", () => {
    expect(soundPack("Ewropew")).toBe(soundPack("ewropew"));
    expect(soundPack("G\u0307enna")).toBe(soundPack("ġenna")); // the dot typed apart
  });
});
