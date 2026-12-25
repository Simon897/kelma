/**
 * The dictionary's sounds: packs the finished recordings (one mp3 for each spelling) into public/sounds, and lists the
 * words that have none in data/dizzjunarju/no-sound.json, which get no listen button.
 *
 *   node scripts/build-sounds.mjs <folder of mp3s>   packs them all
 *   node scripts/build-sounds.mjs                    only renews the list, after words were added or removed
 *
 * The recordings are Microsoft's Maltese voice Grace, made on the user's paid Azure account, which allows using them on
 * the site; it must be said that the voice is a computer's. They and the scripts that made them are outside this
 * project (kelma-voice-tool/grace: soundName() in name.mjs gives a word's file name).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SOUND_PACKS, soundIndex, soundKey, soundPack } from "../lib/sound-pack.ts";

const repo = fileURLToPath(new URL("..", import.meta.url));
const out = join(repo, "public/sounds");
const from = process.argv[2];
const spellings = [...new Set(JSON.parse(readFileSync(join(repo, "data/dizzjunarju/words.json"), "utf8")).map(([w]) => w))].sort((a, b) => (a < b ? -1 : 1));
// words marked as said wrongly keep their place in the list whatever recordings there are
const list = join(repo, "data/dizzjunarju/no-sound.json");
const wrong = existsSync(list) ? JSON.parse(readFileSync(list, "utf8")).wrong : [];
const silent = new Set(wrong.map(soundKey));

if (from) {
  const fileName = (w) => encodeURIComponent(soundKey(w)).replace(/['*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()) + ".mp3";
  const packs = new Map();
  for (const key of new Set(spellings.map(soundKey))) {
    const file = join(from, fileName(key));
    if (silent.has(key) || !existsSync(file)) continue;
    const pack = soundPack(key);
    if (!packs.has(pack)) packs.set(pack, []);
    packs.get(pack).push([key, readFileSync(file)]);
  }
  mkdirSync(out, { recursive: true });
  let changed = 0;
  for (let i = 0; i < SOUND_PACKS; i++) {
    const name = String(i).padStart(4, "0");
    const words = packs.get(name) ?? [];
    const index = Buffer.from(JSON.stringify(words.map(([w, mp3]) => [w, mp3.length])));
    const size = Buffer.alloc(4);
    size.writeUInt32LE(index.length);
    const pack = Buffer.concat([size, index, ...words.map(([, mp3]) => mp3)]);
    const file = join(out, `${name}.bin`);
    if (existsSync(file) && readFileSync(file).equals(pack)) continue; // an untouched file isn't written, so it isn't synced again
    writeFileSync(file, pack);
    changed++;
  }
  console.log(`${changed} of ${SOUND_PACKS} files written`);
}

const have = new Set();
let bytes = 0;
for (const f of readdirSync(out)) {
  const b = readFileSync(join(out, f));
  bytes += b.length;
  for (const w of soundIndex(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).keys()) have.add(w);
}
const missing = spellings.filter((w) => !have.has(soundKey(w)) && !silent.has(soundKey(w)));
writeFileSync(list, JSON.stringify({ wrong, missing }, null, 1) + "\n");
console.log(`${have.size} sounds, ${(bytes / 1e6).toFixed(1)} MB; without one: ${missing.length} not made yet, ${wrong.length} said wrongly`);
