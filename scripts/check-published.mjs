/**
 * What players already have must not change: compares these files with the live version (origin/main, since a
 * push to main is what goes live) and fails on any difference in
 *
 *   - a puzzle or word of the day dated today or earlier (a player can be half way through today's)
 *   - the address of a word page, or which word an address leads to (a respelt word's old address may lead to
 *     the new one: data/source/moved-addresses.json)
 *   - an epoch, or a key saved games are kept under
 *
 * Meanings may be corrected, and later puzzles may change. In the last hour before midnight in Malta,
 * tomorrow's puzzles count as published too, because a release takes a few minutes to go live.
 *
 * A change the user approved goes in ALLOWED, as the exact line this prints and the reason. Remove it once it is live.
 *
 *   node scripts/check-published.mjs      (part of npm run check)
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ALLOWED = {
  // "sellum day 12 changed": "why, and when the user said yes",
  "word page xpruna now shows another word": "the spur is now spelt xprun, and xpruna is a new verb; put to the user with the release of the second lot, 2026-12-22",
};

const LIVE = "origin/main";
const repo = fileURLToPath(new URL("..", import.meta.url));

const git = (...args) => {
  const r = spawnSync("git", args, { cwd: repo, maxBuffer: 1 << 30, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout;
};
const live = (path) => git("show", `${LIVE}:${path}`);
const now = (path) => readFileSync(join(repo, path), "utf8");
const pair = (path) => [JSON.parse(live(path)), JSON.parse(now(path))];

const problems = [];

/* ---------- epochs, day counting and storage keys, from the code itself ---------- */
const temp = mkdtempSync(join(tmpdir(), "kelma-published-"));
let days;
let keyNames; // the live KEYS' values, compared by name below
/** Loads a file of the live version, as it is there. */
const liveModule = async (path) => {
  const file = join(temp, path.replaceAll("/", "-"));
  writeFileSync(file, live(path));
  return import(pathToFileURL(file).href);
};
try {
  const before = await liveModule("lib/day-index.ts");
  const after = await import("../lib/day-index.ts");
  for (const [name, value] of Object.entries(before))
    if (/EPOCH|_START$/.test(name) && after[name] !== value) problems.push(`epoch ${name} changed`);
  // the same moment must give the same puzzle: 08:00 UTC, and either side of midnight in Malta
  for (const count of ["dayIndex", "sellumDayIndex", "gherqDayIndex", "filPuzzleIndex"])
    for (let t = Date.UTC(2026, 10, 1), end = t + 500 * 86_400_000; t < end; t += 86_400_000)
      if ([8, 21.5, 22.5, 23.5].some((h) => before[count](new Date(t + h * 3_600_000)) !== after[count]?.(new Date(t + h * 3_600_000)))) {
        problems.push(`${count} counts days differently`);
        break;
      }
  const keysAt = ({ KEYS }) => new Map(Object.entries(KEYS).flatMap(([name, k]) => (typeof k === "function" ? [1, 20].map((n) => [`${name}(${n})`, k(n)]) : [[name, k]])));
  const keysLater = keysAt(await import("../lib/storage.ts"));
  keyNames = keysAt(await liveModule("lib/storage.ts"));
  for (const [name, key] of keyNames) if (keysLater.get(name) !== key) problems.push(`storage key ${name} changed from ${key}`);
  // the live epochs say what players have seen, whatever these files say
  const soon = new Date(Date.now() + 3_600_000);
  days = { kelma: before.dayIndex(soon), sellum: before.sellumDayIndex(soon), gherq: before.gherqDayIndex(soon), kobba: before.filPuzzleIndex(soon) };
} finally {
  rmSync(temp, { recursive: true, force: true });
}

/* ---------- keys kept outside lib/storage.ts: every other "kelma:…" string must still be there ---------- */
const keysIn = (text) => text.match(/(?<=["'`])kelma:[\w:-]+/g) ?? [];
const keysBefore = new Set(keysIn(git("grep", "-hE", "kelma:", LIVE, "--", "lib", "components", "app")));
const source = (dir) =>
  readdirSync(join(repo, dir), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.tsx?$/.test(f.name))
    .map((f) => readFileSync(join(f.parentPath, f.name), "utf8"))
    .join("\n");
const keysNow = new Set(keysIn(["lib", "components", "app"].filter((d) => existsSync(join(repo, d))).map(source).join("\n")));
const EVENTS = new Set(["kelma:new-day", "kelma:suggest"]); // browser events, not saved anywhere
const named = new Set(keyNames.values());
for (const key of keysBefore) if (!keysNow.has(key) && !EVENTS.has(key) && !named.has(key)) problems.push(`storage key ${key} is gone`);

/* ---------- puzzles: what is played, not the meanings ---------- */
const published = (game, path, last, played) => {
  const [before, after] = pair(path);
  for (let i = 0; i <= last && i < before.length; i++)
    if (JSON.stringify(played(before[i])) !== JSON.stringify(after[i] && played(after[i]))) problems.push(`${game} day ${i} changed`);
};
published("kelma", "data/kelma/answers.json", days.kelma, (p) => [p.day, p.word]);
// the word of the day skips every Kelma answer, whatever its day, so compare the words really shown (pickWordOfDay)
const [list, answers] = [pair("data/kelma/word-of-day.json"), pair("data/kelma/answers.json")];
const shown = [0, 1].map((side) => {
  const taken = new Set(answers[side].map((a) => a.word));
  return (day) => {
    for (let i = 0; i < list[side].length; i++) {
      const { word } = list[side][(day + i) % list[side].length];
      if (!taken.has(word.toLocaleUpperCase("mt"))) return word;
    }
  };
});
for (let day = 0; day <= days.kelma; day++) if (shown[0](day) !== shown[1](day)) problems.push(`word of the day ${day} changed`);
published("sellum", "data/sellum/puzzles.json", days.sellum, (p) => [p.day, p.start, p.target]);
published("gherq", "data/gherq/puzzles.json", days.gherq, (p) => [p.day, p.root, p.words.map((w) => [w.word, w.alts, w.points])]);
published("kobba", "data/fil/puzzles.json", days.kobba, (p) => [p.number, p.id, p.grid, p.words.map((w) => [w.word, w.path]), p.bonus]);

/* ---------- word pages: the same address, for the same word ---------- */
const [wordsBefore, wordsNow] = pair("data/dizzjunarju/words.json");
const address = ([word, , , , , n]) => (n ? `${word}-${n}` : word);
const byAddress = new Map(wordsNow.map((r) => [address(r), r]));
const spellings = new Set(wordsNow.map((r) => r[0]));
/** Old addresses that lead to a new one, live and now: once live, such a link must keep working too. */
const MOVED = "data/source/moved-addresses.json";
const moved = JSON.parse(now(MOVED));
const isPage = (at) => byAddress.has(at) || spellings.has(at);
const works = (at) => isPage(at) || isPage(moved[at]);
if (git("ls-tree", "--name-only", LIVE, "--", MOVED).trim()) for (const at of Object.keys(JSON.parse(live(MOVED)))) if (!works(at)) problems.push(`old address ${at} leads nowhere`);
const meanings = new Map(); // "word|meaning" -> its address now
for (const r of wordsNow) meanings.set(`${r[0]}|${r[2]}`, address(r));
/** Whether a live word's meaning is now at another address, one that didn't already have it (eżatt-1 and eżatt-2 shared one). */
const before = new Map(wordsBefore.map((r) => [address(r), r[2]]));
const movedTo = (r) => meanings.has(`${r[0]}|${r[2]}`) && before.get(meanings.get(`${r[0]}|${r[2]}`)) !== r[2];
/** Whether a live word was respelt, and its old address is now another word's (xpruna "spur", now xprun). */
const respellings = JSON.parse(now("data/source/dizzjunarju-review.json")).filter((x) => x.do === "respell");
const respelt = (r) => respellings.some((x) => x.of === r[0] && wordsNow.some((w) => w[0] === x.to && w[2] === r[2]));
for (const r of wordsBefore) {
  const at = address(r);
  if (!byAddress.has(at)) {
    // a word that gained a namesake (dar → dar-1, dar-2): its old address is now the page listing both
    if (moved[at] ? !works(at) : r[5] || !spellings.has(at)) problems.push(`word page ${at} is gone`);
  } else if (byAddress.get(at)[2] !== r[2] && (movedTo(r) || respelt(r))) problems.push(`word page ${at} now shows another word`);
}

// the pages listing words spelt the same
for (const w of new Set(wordsBefore.filter((r) => r[5]).map((r) => r[0]))) if (!works(w)) problems.push(`page ${w}, which lists words spelt the same, is gone`);

const left = problems.filter((p) => !(p in ALLOWED));
for (const p of problems) if (p in ALLOWED) console.log(`allowed: ${p} (${ALLOWED[p]})`);
if (left.length) {
  console.error(`Published things changed (${left.length}). Players already have these:\n  ${left.slice(0, 40).join("\n  ")}`);
  process.exit(1);
}
console.log(`Nothing published has changed (up to Kelma day ${days.kelma}, Kobba puzzle ${days.kobba + 1}).`);
