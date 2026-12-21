/**
 * Screenshots of a page as a visitor with reduced motion (or without) sees it, for the verify checklist:
 *
 *   node scripts/shoot.mjs <url> <folder> [--moving]
 *
 * Writes phone.png (375 × 812) and desktop.png (1280 × 800) to the folder, with the Chrome installed on
 * this computer and a throwaway profile. The page must already be running (npm run dev).
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const [url, folder] = process.argv.slice(2);
if (!url || !folder) throw new Error("usage: node scripts/shoot.mjs <url> <folder> [--moving]");
const chrome = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((p) => p && existsSync(p));
if (!chrome) throw new Error("Chrome not found: set CHROME_PATH");
mkdirSync(folder, { recursive: true });
// Chrome's own window can't be narrower than 500 px, so the phone is a 375 px frame in a page served from here
const server = createServer((_, res) => {
  res.setHeader("content-type", "text/html");
  res.end(`<body style="margin:0"><iframe src="${encodeURI(url)}" style="border:0;width:375px;height:812px"></iframe>`);
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const framePage = `http://localhost:${server.address().port}/`;
const run = (args) =>
  new Promise((done) => {
    const child = spawn(chrome, args, { stdio: "ignore", timeout: 60_000 });
    child.on("close", done);
  });
for (const [name, w, h] of [["phone", 375, 812], ["desktop", 1280, 800]]) {
  const profile = mkdtempSync(join(tmpdir(), "kelma-shoot-"));
  const file = resolve(folder, `${name}.png`);
  await run([
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", `--user-data-dir=${profile}`,
    ...(process.argv.includes("--moving") ? [] : ["--force-prefers-reduced-motion"]),
    `--window-size=${w < 500 ? 500 : w},${h}`, "--virtual-time-budget=10000", `--screenshot=${file}`, w < 500 ? framePage : url,
  ]);
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  console.log(existsSync(file) ? file : `no screenshot of ${name}: is ${url} running?`);
}
server.close();
