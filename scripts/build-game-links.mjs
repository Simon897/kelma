// Writes data/game-links/<game>.json: which numbered dictionary entry each game word links to (lib/game-links.ts),
// where the book numbers words spelt the same (Nofsinhar-1, nofsinhar-2). Run it after any game or dictionary
// rebuild; scripts/validate-data.mjs fails the build while a table is out of date.
//   node scripts/build-game-links.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { bookIndex, linkNumbers } from "../lib/game-link-check.ts";
import { bookSpelling } from "../lib/game-links.ts";
import { LINK_GAMES, bookRows, gameLinkedWords } from "./lib/game-linked-words.mjs";

const ix = bookIndex(...bookRows());
const words = gameLinkedWords();
const dir = new URL("../data/game-links/", import.meta.url);
mkdirSync(dir, { recursive: true });
for (const game of LINK_GAMES) {
  const table = linkNumbers(words[game], ix, bookSpelling);
  const text = JSON.stringify(table) + "\n";
  writeFileSync(new URL(`${game}.json`, dir), text);
  console.log(`data/game-links/${game}.json: ${Object.keys(table).length} words, ${text.length} bytes`);
}
