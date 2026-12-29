// Runs after `next build` (npm run build). Five jobs:
//  1. Deletes the client-navigation files of the dictionary's word pages (/dizzjunarju/<slug>): each page's
//     <slug>.txt and <slug>/ folder of __next.* files. Next writes them for every page so next/link can
//     move between pages without a reload, but word pages are only linked with plain <a> (lib/word-href.ts),
//     so nothing asks for them, and they would add about 36 KB to each of ~12,000 pages.
//  2. Checks the export: no remaining HTML refers to a deleted file, every word page Next generated has its
//     own HTML file (two names differing only by capitals overwrite each other on a case-insensitive disk),
//     a full build has every page words.json asks for, and out/ fits GitHub Pages (1 GB published site).
//  3. Writes a small page at each old address of a respelt word (data/source/moved-addresses.json) that sends
//     the reader to the new one: GitHub Pages has no redirects of its own.
//  4. Splits the sitemap by type (out/sitemaps/pages.xml, english.xml, a-z.xml, words-1.xml … of 1,000 each), with sitemap.xml
//     as their index, so Search Console reports on each type and a browser can open them:
//     one nearly froze showing all 18,864 in one file (the user, 2026-12-25).
//  5. Gives each address in the sitemap the day its page last changed (page-dates.json, see pageDates).
// Word pages are found by their route in Next's own prerender manifest, never by "everything in a folder",
// so the book page's files (out/dizzjunarju.txt, out/dizzjunarju/__next.*) and other pages are never touched.
// Fails the build (exit code 1) on a problem; on a local Windows build a case clash only warns.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** The routes whose pages lose their navigation files (the word and shared-spelling pages). */
export const WORD_ROUTES = ["/dizzjunarju/[slug]"];
/** GitHub Pages: "Published GitHub Pages sites may be no larger than 1 GB" (docs.github.com, Pages limits). */
export const FAIL_BYTES = 900 * 1024 ** 2;
export const WARN_BYTES = 700 * 1024 ** 2;

const MB = (n) => `${(n / 1024 ** 2).toFixed(1)} MB`;

/** The pages Next generated for the given routes, from .next/prerender-manifest.json: their paths, e.g. "/dizzjunarju/għajn-2". */
export function wordPagesFromManifest(manifest, routes = WORD_ROUTES) {
  return Object.entries(manifest.routes ?? {})
    .filter(([, r]) => routes.includes(r.srcRoute))
    .map(([path]) => path)
    .sort();
}

/** Whether a route the manifest lists exists as a dynamic route (so its pages are expected). */
export const hasRoute = (manifest, routes = WORD_ROUTES) => routes.some((r) => r in (manifest.dynamicRoutes ?? {}));

/**
 * How many word pages a full build makes, worked out from words.json rows ([word, pos, meaning, root, level,
 * hn, …]) independently of lib/word-page.ts (allSlugs), as a cross-check: one page per entry (word, or
 * word-n when hn > 0) and one per spelling of a numbered entry (the page listing the words spelt so;
 * numbering runs across capitals, so Ingliż-1 and ingliż-2 give both an Ingliż and an ingliż page).
 */
export function expectedWordPages(words) {
  return words.length + new Set(words.filter((e) => e[5] > 0).map((e) => e[0])).size;
}

/** The page at a word's old address: it opens the new one at once, and search engines read it as a move. */
export function movedPage(to, basePath = "", siteUrl = "https://kelmtejn.mt") {
  const path = `/dizzjunarju/${encodeURIComponent(to).replace(/'/g, "%27")}`;
  return `<!doctype html><html lang="mt"><head><meta charset="utf-8"><title>${to} · Kelmtejn</title><meta name="viewport" content="width=device-width"><link rel="canonical" href="${siteUrl}${path}"><meta http-equiv="refresh" content="0; url=${basePath}${path}"></head><body><p><a href="${basePath}${path}">${to}</a></p></body></html>\n`;
}

/** The version of page-dates.json. A list of another version is not compared with. */
export const DATES_VERSION = 1;

/**
 * What a reader or a search engine gets from a page, as a short fingerprint: its title, description, text,
 * links and pictures. Class names, scripts and Next's own files are left out, since they change with every
 * build of an unchanged page, and so are the header and footer, which many pages share. After a change to
 * this function, raise DATES_VERSION, or every page would count as changed that day.
 */
export function pageFingerprint(html) {
  const head = [/<title>([^<]*)/, /<meta name="description" content="([^"]*)/].map((r) => html.match(r)?.[1] ?? "");
  const body = html
    .slice(Math.max(0, html.indexOf("<body")))
    .replace(/<(script|style|header|footer)\b[\s\S]*?<\/\1>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]*>/g, (tag) => ` ${[...tag.matchAll(/\s(?:href|src|alt)="([^"]*)"/g)].map((m) => m[1]).filter((v) => !v.includes("/_next/")).join(" ")} `)
    .replace(/\s+/g, " ");
  return createHash("sha256").update([...head, body].join("\n")).digest("base64url").slice(0, 10);
}

/**
 * The day each page last changed: { path: [fingerprint, "2026-12-27" or null] }. `previous` is the same list
 * from the site as published (page-dates.json), so a page keeps its day until its fingerprint changes. Without
 * a previous list the days aren't known: null, and the sitemap says nothing, because Google stops trusting
 * dates that turn out wrong.
 */
export function pageDates(prints, previous, today) {
  return Object.fromEntries(
    Object.entries(prints).map(([path, print]) => {
      if (!previous) return [path, [print, null]];
      const old = Object.hasOwn(previous, path) ? previous[path] : null;
      return [path, [print, old && old[0] === print ? old[1] : today]];
    }),
  );
}

/** The path a sitemap <url> names, as spelt: "/dizzjunarju/ta'". */
export function sitemapPath(url) {
  const loc = (url.match(/<loc>([^<]*)/)?.[1] ?? "").replace(/&(apos|quot|lt|gt|amp);/g, (_, e) => ({ apos: "'", quot: '"', lt: "<", gt: ">", amp: "&" })[e]);
  return decodeURIComponent(new URL(loc).pathname);
}

/** The published list, or null when there is none yet or it can't be fetched. */
export async function publishedDates(siteUrl, get = fetch) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await get(`${siteUrl}/page-dates.json?${Date.now()}`, { signal: AbortSignal.timeout(20_000) });
      if (r.status === 404) return null;
      if (r.ok) {
        const list = await r.json();
        return list.v === DATES_VERSION ? (list.pages ?? null) : null;
      }
    } catch {
      /* try again */
    }
  }
  return null;
}

/** How many words each sitemap file holds. */
export const SITEMAP_PART = 1000;

/** One sitemap as an index and its files by type, every <url> kept as written; null if it lists nothing. */
export function splitSitemap(xml, siteUrl = "https://kelmtejn.mt", size = SITEMAP_PART) {
  const urls = xml.match(/<url>[\s\S]*?<\/url>/g) ?? [];
  if (!urls.length) return null;
  const head = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  const ns = `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`;
  const isAz = (u) => /\/dizzjunarju\/a-z[/<]/.test(u);
  const isEnglish = (u) => /\/en\/in-maltese\/[^<]/.test(u);
  const isWord = (u) => !isAz(u) && /\/dizzjunarju\/[^<]/.test(u);
  const words = urls.filter(isWord);
  const groups = [["pages", urls.filter((u) => !isAz(u) && !isWord(u) && !isEnglish(u))], ["english", urls.filter(isEnglish)], ["a-z", urls.filter(isAz)]];
  for (let i = 0; i < words.length; i += size) groups.push([`words-${i / size + 1}`, words.slice(i, i + size)]);
  const parts = groups
    .filter(([, list]) => list.length)
    .map(([name, list]) => ({ name, count: list.length, xml: `${head}<urlset ${ns}>\n${list.join("\n")}\n</urlset>\n` }));
  const index = `${head}<sitemapindex ${ns}>\n${parts.map((p) => `<sitemap>\n<loc>${siteUrl}/sitemaps/${p.name}.xml</loc>\n</sitemap>`).join("\n")}\n</sitemapindex>\n`;
  return { index, parts, count: urls.length };
}

/** Names in a folder, exactly as stored (so on a case-insensitive disk "Ingliż" doesn't find "ingliż"). */
function namesIn(dir, cache) {
  if (!cache.has(dir)) cache.set(dir, existsSync(dir) ? new Set(readdirSync(dir)) : new Set());
  return cache.get(dir);
}

/** Every file under a folder, with sizes. */
function walk(dir) {
  const files = [];
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) files.push(...walk(p));
    else files.push({ path: p, size: statSync(p).size });
  }
  return files;
}

/**
 * Works out what to delete for each word page, deleting nothing. A page's navigation files are its
 * <slug>.txt and its <slug>/ folder, and the folder may hold only __next.* entries: anything else (an HTML
 * page below the word, say) stops the build rather than being deleted.
 */
export function planTrim(outDir, pages) {
  const out = resolve(outDir);
  const names = new Map();
  const problems = [];
  const missingHtml = [];
  const remove = []; // { page, path, files, bytes }
  for (const page of pages) {
    const slug = page.slice(page.lastIndexOf("/") + 1);
    const parent = resolve(out, "." + page.slice(0, page.lastIndexOf("/")));
    // A page path is a word as spelt: never empty, "." or "..", never a Next file name, never encoded.
    const outside = parent !== out && !parent.startsWith(out + sep);
    if (!slug || slug === "." || slug === ".." || slug.startsWith("__next") || /[\\%]/.test(slug) || outside) {
      problems.push(`${page}: not a word page address, left alone`);
      continue;
    }
    const here = namesIn(parent, names);
    if (!here.has(`${slug}.html`)) {
      missingHtml.push(page);
      continue; // without its HTML the page is broken anyway: keep its files for whoever looks into it
    }
    if (here.has(`${slug}.txt`)) {
      const p = join(parent, `${slug}.txt`);
      remove.push({ page, path: p, files: 1, bytes: statSync(p).size });
    }
    if (here.has(slug)) {
      const p = join(parent, slug);
      if (!statSync(p).isDirectory()) {
        problems.push(`${page}: ${p} is a file, not Next's folder`);
        continue;
      }
      const odd = readdirSync(p).filter((n) => !n.startsWith("__next."));
      if (odd.length) {
        problems.push(`${page}: its folder holds more than navigation files (${odd.slice(0, 3).join(", ")}), left alone`);
        continue;
      }
      const files = walk(p);
      remove.push({ page, path: p, files: files.length, bytes: files.reduce((s, f) => s + f.size, 0) });
    }
  }
  return { remove, missingHtml, problems };
}

/** Every reference in an HTML file to a .txt file or a __next.* path, as written. */
export function navReferences(html) {
  // Finds each ".txt" or "/__next." and widens it to the surrounding token: linear, unlike a regex that
  // backtracks over the long runs of text in an HTML file.
  const stop = new Set([..." \t\n\r\"'<>()\\`"]);
  const refs = [];
  for (const needle of [".txt", "/__next."]) {
    for (let i = html.indexOf(needle); i >= 0; i = html.indexOf(needle, i + 1)) {
      let a = i;
      while (a > 0 && !stop.has(html[a - 1])) a--;
      let b = i + needle.length;
      while (b < html.length && !stop.has(html[b])) b++;
      const ref = html.slice(a, b).replace(/[?#].*$/, "");
      if (needle === "/__next." || ref.endsWith(".txt")) refs.push(ref);
    }
  }
  return [...new Set(refs)];
}

/** The out/ path a reference points to ("/dizzjunarju/g%C4%A7ajn-2.txt" → "dizzjunarju/għajn-2.txt"), or null if it's elsewhere. */
export function referencedPath(ref, basePath = "") {
  let p = ref.replace(/^https?:\/\/[^/]+/, "");
  if (!p.startsWith("/")) return null;
  if (basePath && p.startsWith(basePath + "/")) p = p.slice(basePath.length);
  try {
    return decodeURIComponent(p).slice(1);
  } catch {
    return p.slice(1);
  }
}

/** The whole step. Returns { errors, warnings, lines }; deletes only when the plan has no problems. */
export function afterBuild({ root = process.cwd(), routes = WORD_ROUTES, env = process.env, previous = null, today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Malta" }).format(new Date()) } = {}) {
  const out = join(root, "out");
  const errors = [];
  const warnings = [];
  const lines = [];
  const ci = env.CI === "true";
  const full = ci || env.WORD_PAGES === "all";
  const manifestPath = join(root, ".next", "prerender-manifest.json");
  if (!existsSync(out) || !existsSync(manifestPath)) return { errors: ["no out/ or .next/prerender-manifest.json: did next build run?"], warnings, lines };
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const pages = wordPagesFromManifest(manifest, routes);

  // 1. Navigation files of the word pages
  const plan = planTrim(out, pages);
  errors.push(...plan.problems);
  if (plan.missingHtml.length) {
    // Two addresses differing only by capitals (Ingliż, ingliż) share one file on Windows and macOS disks.
    const msg = `${plan.missingHtml.length} word page(s) have no HTML file of their own, e.g. ${plan.missingHtml.slice(0, 5).join(", ")}: on a case-insensitive disk, names differing only by capitals overwrite each other`;
    if (ci || process.platform === "linux") errors.push(msg);
    else warnings.push(`${msg}. This local build is incomplete; GitHub's Linux build is not affected.`);
  }
  if (!errors.length) {
    for (const r of plan.remove) rmSync(r.path, { recursive: true, force: true });
    const files = plan.remove.reduce((s, r) => s + r.files, 0);
    const bytes = plan.remove.reduce((s, r) => s + r.bytes, 0);
    const txt = plan.remove.filter((r) => r.path.endsWith(".txt")).length;
    lines.push(`navigation files of ${pages.length} word pages: deleted ${files} files (${txt} .txt files, ${plan.remove.length - txt} folders), ${MB(bytes)}`);
  } else {
    lines.push("Navigation files: nothing deleted (see the errors)");
  }

  // 2. The deleted files are gone for good, so nothing may refer to them, and every page keeps its HTML
  const deleted = new Set(plan.remove.map((r) => r.path.slice(out.length + 1).split(sep).join("/")));
  const isDeleted = (p) => [...prefixes(p)].some((q) => deleted.has(q));
  const all = walk(out);
  const htmlFiles = all.filter((f) => f.path.endsWith(".html"));
  const basePath = env.NEXT_PUBLIC_BASE_PATH || "";
  const dangling = [];
  for (const f of htmlFiles) {
    for (const ref of navReferences(readFileSync(f.path, "utf8"))) {
      const p = referencedPath(ref, basePath);
      if (p && isDeleted(p)) dangling.push(`${f.path.slice(out.length + 1)} → ${ref}`);
    }
  }
  if (dangling.length) errors.push(`${dangling.length} reference(s) to deleted navigation files, e.g. ${dangling.slice(0, 5).join("; ")}`);
  const gone = plan.remove.filter((r) => !existsSync(join(dirname(r.path), r.page.slice(r.page.lastIndexOf("/") + 1) + ".html")));
  if (gone.length) errors.push(`${gone.length} word page(s) lost their HTML, e.g. ${gone[0].page}`);

  // 3. A full build has every page the dictionary asks for (12,221 on 2026-12-20)
  const wordsPath = join(root, "data", "dizzjunarju", "words.json");
  if (full && hasRoute(manifest, routes) && existsSync(wordsPath)) {
    const expected = expectedWordPages(JSON.parse(readFileSync(wordsPath, "utf8")));
    if (pages.length !== expected) errors.push(`Next generated ${pages.length} word pages; words.json asks for ${expected} (if the rule for which pages exist changed, update expectedWordPages here too)`);
  }
  const notNfc = pages.filter((p) => p !== p.normalize("NFC"));
  if (notNfc.length) errors.push(`${notNfc.length} word page address(es) not in Unicode NFC form (letters typed on a keyboard won't match), e.g. ${notNfc[0]}`);

  // 4. Old addresses of respelt words lead to the new ones
  const movedPath = join(root, "data", "source", "moved-addresses.json");
  if (hasRoute(manifest, routes) && existsSync(movedPath)) {
    const moved = Object.entries(JSON.parse(readFileSync(movedPath, "utf8")));
    const built = new Set(pages);
    for (const [from, to] of moved) {
      if (built.has(`/dizzjunarju/${from}`)) errors.push(`moved-addresses.json: ${from} still has a page of its own`);
      else if (full && !built.has(`/dizzjunarju/${to}`)) errors.push(`moved-addresses.json: ${from} leads to ${to}, which has no page`);
      else writeFileSync(join(out, "dizzjunarju", `${from}.html`), movedPage(to, basePath, env.NEXT_PUBLIC_SITE_URL || undefined));
    }
    lines.push(`old addresses that lead to a new spelling: ${moved.length}`);
  }

  // 5. The sitemap in small files
  const sitemapFile = join(out, "sitemap.xml");
  let sitemap = existsSync(sitemapFile) ? readFileSync(sitemapFile, "utf8") : "";
  if (sitemap) {
    // a page's address starts with the base path, its file doesn't
    const file = (path) => join(out, `${path.slice(basePath.length).replace(/^\/$/, "/index") || "/index"}.html`);
    const paths = (sitemap.match(/<url>[\s\S]*?<\/url>/g) ?? []).map(sitemapPath);
    const lost = paths.filter((p) => !existsSync(file(p)));
    if (lost.length) errors.push(`${lost.length} address(es) in the sitemap have no page, e.g. ${lost[0]}`);
    const dates = pageDates(Object.fromEntries(paths.filter((p) => existsSync(file(p))).map((p) => [p, pageFingerprint(readFileSync(file(p), "utf8"))])), previous, today);
    writeFileSync(join(out, "page-dates.json"), JSON.stringify({ v: DATES_VERSION, pages: dates }));
    sitemap = sitemap.replace(/<url>[\s\S]*?<\/url>/g, (u) => {
      const day = dates[sitemapPath(u)]?.[1];
      return day ? u.replace("</loc>", `</loc>\n<lastmod>${day}</lastmod>`) : u;
    });
    const days = Object.values(dates).map(([, day]) => day);
    lines.push(`page dates: ${days.filter((day) => day === today).length} changed today, ${days.filter((day) => !day).length} with no known date${previous ? "" : " (no published list to compare with)"}`);
  }
  const split = sitemap ? splitSitemap(sitemap, env.NEXT_PUBLIC_SITE_URL || undefined) : null;
  if (split) {
    mkdirSync(join(out, "sitemaps"), { recursive: true });
    for (const p of split.parts) writeFileSync(join(out, "sitemaps", `${p.name}.xml`), p.xml);
    writeFileSync(sitemapFile, split.index);
    lines.push(`sitemap: ${split.count} addresses in ${split.parts.length} files`);
  }

  // 6. Size: GitHub Pages publishes at most 1 GB
  const total = all.reduce((s, f) => s + f.size, 0);
  const wordHtml = new Set(pages.map((p) => join(out, "." + p + ".html")));
  const wordFiles = htmlFiles.filter((f) => wordHtml.has(f.path));
  const wordBytes = wordFiles.reduce((s, f) => s + f.size, 0);
  lines.push(`out/: ${all.length} files, ${MB(total)}; word pages: ${wordFiles.length} (${full ? "all" : "a sample"}), ${MB(wordBytes)}${wordFiles.length ? `, ${(wordBytes / wordFiles.length / 1024).toFixed(1)} KB each on average` : ""}`);
  if (total > FAIL_BYTES) errors.push(`out/ is ${MB(total)}, over the ${MB(FAIL_BYTES)} guard (GitHub Pages publishes at most 1 GB)`);
  else if (total > WARN_BYTES) warnings.push(`out/ is ${MB(total)}, over ${MB(WARN_BYTES)}: close to GitHub Pages' 1 GB; the build fails at ${MB(FAIL_BYTES)}`);
  return { errors, warnings, lines };
}

/** "a/b/c.txt" → "a/b/c.txt", "a/b", "a": a file inside a deleted folder counts as deleted. */
function* prefixes(p) {
  const parts = p.split("/");
  for (let i = parts.length; i > 0; i--) yield parts.slice(0, i).join("/");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // only GitHub's build is published, so only it needs the published site's dates
  const previous = process.env.CI === "true" ? await publishedDates(process.env.NEXT_PUBLIC_SITE_URL || "https://kelmtejn.mt") : null;
  const { errors, warnings, lines } = afterBuild({ previous });
  for (const l of lines) console.log(`after-build: ${l}`);
  for (const w of warnings) console.warn(`after-build: WARNING: ${w}`);
  for (const e of errors) console.error(`after-build: ERROR: ${e}`);
  if (errors.length) process.exitCode = 1;
}
