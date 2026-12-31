/**
 * Everything that has to be rebuilt after a change to the dictionary's source files, in the right order,
 * then the checks:
 *
 *   npm run dictionary                 the unpacked Ġabra dump is found in the word discovery work folder
 *   npm run dictionary -- <folder>     or say where it is
 *
 * About 4 minutes when words or meanings changed (15 if the vectors kept in ~/.cache/kelma-models are gone),
 * nearly all of it the English table, which is skipped
 * when it already matches. It stops at the first step that fails.
 *
 * Not included, because they are only needed now and then, or change a game's schedule: the Għerq and Kelma builds, scripts/build-word-pages.mjs (Ġabra's examples and
 * verb tables on word pages) and the games' accepted guesses (docs/claude/games.md, "New dictionary words").
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { filPuzzleIndex } from "../lib/day-index.ts";
import { fnv1a } from "./build-dizzjunarju-english.mjs";

const repo = fileURLToPath(new URL("..", import.meta.url));
const work = process.env.KELMA_DISCOVERY ?? join(process.env.LOCALAPPDATA ?? join(homedir(), ".local/share"), "kelma-discovery");
const dump = process.argv[2] ?? join(work, "gabra", "tmp", "gabra");
if (!existsSync(join(dump, "lexemes.bson"))) {
  console.error(`No Ġabra dump in ${dump}.\nUnpack ~/Downloads/gabra_data_2026-06-01.tar.gz outside this project and pass its tmp/gabra folder.`);
  process.exit(1);
}

function step(name, script, ...args) {
  const started = Date.now();
  const r = spawnSync(process.execPath, [join("scripts", script), ...args], { cwd: repo, encoding: "utf8", maxBuffer: 1 << 28 });
  console.log(`${r.status === 0 ? "ok    " : "FAILED"} ${name} (${Math.round((Date.now() - started) / 1000)} s)`);
  const said = `${r.stdout}${r.stderr}`.trim().split("\n");
  console.log(said.slice(r.status === 0 ? -3 : -40).map((l) => `         ${l}`).join("\n"));
  if (r.status !== 0) process.exit(1);
}

/** Whether english.txt was made from the words and meanings there are now (its first line says). */
function englishMatches() {
  const rows = JSON.parse(readFileSync(join(repo, "data/dizzjunarju/words.json"), "utf8"));
  const table = join(repo, "public/dizzjunarju-search/english.txt");
  if (!existsSync(table)) return false;
  const [, count, check] = readFileSync(table, "utf8").split("\n", 1)[0].split(" ");
  return Number(count) === rows.length && check === String(fnv1a(rows));
}

step("words and forms", "build-dizzjunarju.mjs", dump);
step("typos in Ġabra's meanings", "fix-gloss-typos.mjs");
step("what each form is, for the text reader", "build-form-tags.mjs", dump);
step("related words: meanings", "build-dizzjunarju-embeddings.mjs");
step("related words: the home page", "build-dizzjunarju-home.mjs");
if (englishMatches()) console.log("ok     related words: English (already matches)");
else step("related words: English", "build-dizzjunarju-english.mjs");
step("English words in a Maltese text", "build-english-words.mjs");
// Tomorrow's puzzle stays too: the change may be published after midnight, when people are playing it.
step("Kobba: meanings, and bonus words from the day after tomorrow", "build-fil.mjs", "--from", String(filPuzzleIndex() + 2));
step("Sellum: meanings", "build-sellum-glosses.mjs");
step("links from the games to word pages", "build-game-links.mjs");
step("words that have no sound yet", "build-sounds.mjs");
step("all checks", "check.mjs");
