// Minimal static server for checking the exported `out/` folder locally (clean URLs + 404.html).
// Like GitHub Pages: a percent-encoded address is decoded (/dizzjunarju/g%C4%A7ajn-2 serves għajn-2.html),
// and names must match exactly, capitals included, even on a Windows or macOS disk that ignores case.
import { createServer } from "node:http";
import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, normalize, relative, sep } from "node:path";

const root = join(process.cwd(), "out");
const port = Number(process.env.PORT ?? 4173);
// Mirror a GitHub Pages project site: with BASE_PATH=/kelma, the site is served under /kelma/.
const basePath = process.env.BASE_PATH ?? "";
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
  ".png": "image/png", ".mp4": "video/mp4", ".woff2": "font/woff2", ".json": "application/json", ".txt": "text/plain",
};

/** Whether every part of the path below out/ is spelt exactly as on disk (a case-insensitive disk finds KITBA.html for kitba.html). */
async function exactCase(p) {
  let dir = root;
  for (const part of relative(root, p).split(sep)) {
    if (!(await readdir(dir)).includes(part)) return false;
    dir = join(dir, part);
  }
  return true;
}

async function tryFile(p) {
  try {
    const s = await stat(p);
    return s.isFile() && (await exactCase(p)) ? p : null;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  let url;
  try {
    url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch {
    return res.writeHead(400).end(); // a malformed escape such as %E2%28
  }
  if (basePath) {
    if (url !== basePath && !url.startsWith(basePath + "/")) {
      res.writeHead(404);
      return res.end();
    }
    url = url.slice(basePath.length) || "/";
  }
  const base = normalize(join(root, url));
  if (base !== root && !base.startsWith(root + sep)) return res.writeHead(403).end();
  const file = (await tryFile(base)) ?? (await tryFile(base + ".html")) ?? (await tryFile(join(base, "index.html")));
  if (!file) {
    res.writeHead(404, { "content-type": types[".html"] });
    return res.end(await readFile(join(root, "404.html")));
  }
  const body = await readFile(file);
  const range = req.headers.range;
  if (range && extname(file) === ".mp4") {
    const [s, e] = range.replace("bytes=", "").split("-");
    const start = Number(s), end = e ? Number(e) : body.length - 1;
    res.writeHead(206, { "content-type": "video/mp4", "content-range": `bytes ${start}-${end}/${body.length}`, "accept-ranges": "bytes", "content-length": end - start + 1 });
    return res.end(body.subarray(start, end + 1));
  }
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "accept-ranges": "bytes" });
  res.end(body);
}).listen(port, () => console.log(`Serving out/ on http://localhost:${port}`));
