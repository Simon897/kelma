// The English words that the learners page recognises in a Maltese text (lib/reader.ts): "il-meeting", "sorry".
// node scripts/build-english-words.mjs
// Run it again whenever public/dizzjunarju-search/english.txt changes: they are the words of that table (the 20,000 commonest; where they
// come from is in build-dizzjunarju-english.mjs), and tests/read-words.test.ts fails when the two differ.
import { readFileSync, writeFileSync } from "node:fs";

/** Too new, or too much a name, for that list. */
export const NEWER = "aircon app covid facebook google inbox instagram iphone selfie sms tiktok vlog whatsapp wifi youtube".split(" ");

export function englishWords() {
  const table = readFileSync(new URL("../public/dizzjunarju-search/english.txt", import.meta.url), "utf8").trim().split("\n").slice(1);
  return [...new Set([...table.map((l) => l.split(" ", 1)[0]), ...NEWER])].join(" ");
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop()))
  writeFileSync(new URL("../data/dizzjunarju/english-words.json", import.meta.url), `${JSON.stringify(englishWords())}\n`);
