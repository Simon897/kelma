// Renders the share images (Open Graph, 1200×630) from template.html into public/og/.
//   node scripts/share-images/render.mjs [path to chrome.exe] [names, e.g. dizzjunarju; all when left out]
// Needs Google Chrome (or Edge) and an internet connection for the font. The images are committed,
// so this only runs again when the design or a game's text changes.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WORD_TOTAL } from "../../lib/site.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, "../../public/og");
const template = pathToFileURL(join(here, "template.html")).href;
const ALL = ["site", "kelma", "sellum", "gherq", "kobba", "dizzjunarju"];
const args = process.argv.slice(2);
const named = args.filter((a) => ALL.includes(a));
const IMAGES = named.length ? named : ALL;

const candidates = [
  args.find((a) => !ALL.includes(a)),
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter(Boolean);
const chromePath = candidates.find((p) => existsSync(p));
if (!chromePath) throw new Error("No Chrome found: pass its path as the first argument.");

const port = 9334;
const chrome = spawn(chromePath, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
  `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "og-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  let wsUrl;
  for (let i = 0; i < 50 && !wsUrl; i++) {
    try {
      const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      wsUrl = tabs.find((t) => t.type === "page")?.webSocketDebuggerUrl;
    } catch {}
    if (!wsUrl) await sleep(200);
  }
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) (pending.get(m.id)(m), pending.delete(m.id));
  });
  const send = (method, params = {}) => new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });

  mkdirSync(out, { recursive: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  for (const k of IMAGES) {
    await send("Page.navigate", { url: `${template}?k=${k}&words=${encodeURIComponent(WORD_TOTAL)}` });
    await sleep(500);
    // wait for the font and the pictures
    await send("Runtime.evaluate", { expression: "Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))])", awaitPromise: true });
    const font = await send("Runtime.evaluate", { expression: "document.fonts.check('700 40px \"Bricolage Grotesque\"')", returnByValue: true });
    if (!font.result.result.value) throw new Error("The font didn't load: check the internet connection.");
    await sleep(300);
    const { result } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(out, `${k}.png`), Buffer.from(result.data, "base64"));
    // the test compares this with the site's number, as it can't read the picture
    if (k === "dizzjunarju") writeFileSync(join(here, "drawn.json"), JSON.stringify({ words: WORD_TOTAL }) + "\n");
    console.log(`public/og/${k}.png`);
  }
  ws.close();
} finally {
  chrome.kill();
}
