/**
 * The checks every change has to pass.
 *
 *   npm run check             types, tests, data and published puzzles, on the files as they are now
 *                              (under a minute)
 *   npm run check -- --staged  before a commit: builds exactly what is staged, in a clean copy outside this
 *                              folder, the way GitHub does (npm ci, tests, every word page). About 7 minutes.
 *
 * The staged check catches what the quick one can't: a commit that only works because of a file that
 * isn't in it. It exits with 1 if anything failed.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url));

/** Runs one command, and gives its output only once it ends, so parallel checks don't mix. */
function run(name, command, cwd = repo, env = {}) {
  const started = Date.now();
  return new Promise((done) => {
    const child = spawn(command, { cwd, shell: true, env: { ...process.env, ...env } });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => {
      const ok = code === 0;
      console.log(`${ok ? "ok    " : "FAILED"} ${name} (${Math.round((Date.now() - started) / 1000)} s)`);
      if (!ok) console.log(out.split("\n").slice(-60).join("\n"));
      done(ok);
    });
  });
}

function git(args, options = {}) {
  const r = spawnSync("git", args, { cwd: repo, maxBuffer: 1 << 30, ...options });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout;
}

async function quick() {
  const results = await Promise.all([
    run("types", "npx tsc --noEmit"),
    run("tests", "npx vitest run"),
    run("data", "node scripts/validate-data.mjs"),
    run("published", "node scripts/check-published.mjs"),
  ]);
  return results.every(Boolean);
}

async function staged() {
  const patch = git(["diff", "--cached", "--binary"]);
  if (!patch.length) {
    console.log("Nothing is staged.");
    return false;
  }
  const base = join(tmpdir(), "kelma-check"),
    copy = join(base, "copy"),
    patchFile = join(base, "staged.patch");
  // only ever this script's own folder in the temp directory
  rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  git(["worktree", "prune"]);
  mkdirSync(copy, { recursive: true });
  // GitHub's disk tells kitba from Kitba, and so must this one (needed for the word pages on Windows)
  if (process.platform === "win32") spawnSync("fsutil.exe", ["file", "setCaseSensitiveInfo", copy, "enable"]);
  git(["worktree", "add", "--detach", copy, "HEAD"]);
  writeFileSync(patchFile, patch);
  try {
    git(["apply", "--whitespace=nowarn", patchFile], { cwd: copy });
    const inCopy = (name, command) => run(name, command, copy, { CI: "true" });
    if (!(await inCopy("install", "npm ci --no-audit --no-fund"))) return false;
    const checks = await Promise.all([
      inCopy("types", "npx next typegen && npx tsc --noEmit"),
      inCopy("tests", "npx vitest run"),
      inCopy("published", "node scripts/check-published.mjs"),
    ]);
    return checks.every(Boolean) && (await inCopy("full build", "npm run build"));
  } finally {
    rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
    if (!existsSync(copy)) git(["worktree", "prune"]);
  }
}

const ok = await (process.argv.includes("--staged") ? staged() : quick());
console.log(ok ? "CHECK OK" : "CHECK FAILED");
process.exit(ok ? 0 : 1);
