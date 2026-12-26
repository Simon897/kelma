import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { afterBuild, expectedWordPages, movedPage, navReferences, pageDates, pageFingerprint, publishedDates, referencedPath, splitSitemap, wordPagesFromManifest } from "../scripts/after-build.mjs";

const ROUTE = "/dizzjunarju/[slug]";
let root = "";

/** A small export as Next writes it: on Linux a page's segment files sit flat in its folder, on Windows in subfolders. */
function fixture(files: Record<string, string>, pages: string[], other: Record<string, string> = {}) {
  root = mkdtempSync(join(tmpdir(), "after-build-"));
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, "out", p)), { recursive: true });
    writeFileSync(join(root, "out", p), body);
  }
  const routes = Object.fromEntries([...pages.map((p) => [p, { srcRoute: ROUTE }]), ...Object.entries(other).map(([p, src]) => [p, { srcRoute: src }])]);
  mkdirSync(join(root, ".next"));
  writeFileSync(join(root, ".next", "prerender-manifest.json"), JSON.stringify({ routes, dynamicRoutes: { [ROUTE]: {} } }));
}
const has = (p: string) => existsSync(join(root, "out", p));

/** The book page, a non-word page in the same folder, and word pages with their navigation files. */
const SITE = {
  "dizzjunarju.html": "<html>book</html>",
  "dizzjunarju.txt": "rsc",
  "dizzjunarju/__next._tree.txt": "tree",
  "dizzjunarju/__next.!KG10KQ.dizzjunarju.__PAGE__.txt": "seg",
  "dizzjunarju/antik.html": "<html>antik</html>",
  "dizzjunarju/antik.txt": "rsc",
  "dizzjunarju/antik/__next._tree.txt": "tree",
  "dizzjunarju/kitba.html": '<html><a href="/dizzjunarju/g%C4%A7ajn-2">għajn</a></html>',
  "dizzjunarju/kitba.txt": "rsc",
  "dizzjunarju/kitba/__next._full.txt": "full",
  "dizzjunarju/kitba/__next._tree.txt": "tree",
  "dizzjunarju/kitba/__next.!KG10KQ.dizzjunarju.$d$slug.__PAGE__.txt": "seg", // Linux
  "dizzjunarju/għajn-2.html": "<html>għajn</html>",
  "dizzjunarju/għajn-2.txt": "rsc",
  "dizzjunarju/għajn-2/__next._tree.txt": "tree",
  "dizzjunarju/għajn-2/__next.!KG10KQ/dizzjunarju/$d$slug/__PAGE__.txt": "seg", // Windows
  "dizzjunarju/ta'.html": "<html>ta</html>",
  "dizzjunarju/ta'.txt": "rsc",
  "index.html": '<html><a href="/dizzjunarju/kitba">kitba</a></html>',
  "index.txt": "rsc",
};
const WORDS = ["/dizzjunarju/kitba", "/dizzjunarju/għajn-2", "/dizzjunarju/ta'"];

afterEach(() => root && rmSync(root, { recursive: true, force: true }));

describe("after-build", () => {
  it("deletes only the word pages' navigation files", () => {
    fixture(SITE, WORDS, { "/dizzjunarju": "/dizzjunarju", "/dizzjunarju/antik": "/dizzjunarju/antik" });
    const r = afterBuild({ root, env: {} });
    expect(r.errors).toEqual([]);
    expect(r.lines[0]).toMatch(/3 word pages: deleted 8 files \(3 \.txt files, 2 folders\)/);
    for (const p of ["kitba", "għajn-2", "ta'"]) {
      expect(has(`dizzjunarju/${p}.html`)).toBe(true);
      expect(has(`dizzjunarju/${p}.txt`)).toBe(false);
      expect(has(`dizzjunarju/${p}`)).toBe(false);
    }
    // the book page's own files and the other page's are kept
    for (const p of ["dizzjunarju.txt", "dizzjunarju/__next._tree.txt", "dizzjunarju/__next.!KG10KQ.dizzjunarju.__PAGE__.txt", "dizzjunarju/antik.txt", "dizzjunarju/antik/__next._tree.txt", "index.txt"])
      expect(has(p)).toBe(true);
  });

  it("deletes nothing when a word's folder holds anything but navigation files", () => {
    fixture({ ...SITE, "dizzjunarju/kitba/extra.html": "<html></html>" }, WORDS);
    const r = afterBuild({ root, env: {} });
    expect(r.errors.join()).toMatch(/kitba: its folder holds more than navigation files \(extra\.html\)/);
    expect(has("dizzjunarju/għajn-2.txt")).toBe(true);
  });

  it("fails when a page still refers to a deleted file", () => {
    fixture({ ...SITE, "index.html": '<link rel="prefetch" href="/dizzjunarju/g%C4%A7ajn-2.txt?_rsc=1">' }, WORDS);
    expect(afterBuild({ root, env: {} }).errors.join()).toMatch(/1 reference\(s\) to deleted navigation files.*g%C4%A7ajn-2\.txt/);
  });

  it("fails in CI when a word page has no HTML of its own (names differing by capitals on a case-insensitive disk)", () => {
    fixture(SITE, [...WORDS, "/dizzjunarju/Ingliż"]);
    const r = afterBuild({ root, env: { CI: "true" } });
    expect(r.errors.join()).toMatch(/1 word page\(s\) have no HTML file of their own, e.g. \/dizzjunarju\/Ingliż/);
  });

  it("fails a full build that is missing pages, and an address not in NFC", () => {
    fixture(SITE, [...WORDS, "/dizzjunarju/g\u0127ajn"]);
    mkdirSync(join(root, "data", "dizzjunarju"), { recursive: true });
    writeFileSync(join(root, "data", "dizzjunarju", "words.json"), JSON.stringify([["kitba", "n", "x", "", 1, 0]]));
    writeFileSync(join(root, "out", "dizzjunarju", "għajn.html"), "<html></html>");
    const r = afterBuild({ root, env: { WORD_PAGES: "all" } });
    expect(r.errors.join()).toMatch(/Next generated 4 word pages; words.json asks for 1/);
    rmSync(root, { recursive: true, force: true });
    fixture(SITE, [...WORDS, "/dizzjunarju/z\u0307ejt"]);
    expect(afterBuild({ root, env: {} }).errors.join()).toMatch(/not in Unicode NFC form/);
  });
});

describe("the sitemap's dates", () => {
  const page = (cls: string, text: string, href = "/a") => `<html><head><title>t</title></head><body class="${cls}"><script>${cls}</script><a class="${cls}" href="${href}">${text}</a><img src="/_next/${cls}.png"></body></html>`;
  const url = (p: string) => `<url>\n<loc>https://kelmtejn.mt${p}</loc>\n</url>`;

  it("a page's fingerprint changes with its text and links, not with a build's class names and scripts", () => {
    expect(pageFingerprint(page("x1", "kelb"))).toBe(pageFingerprint(page("y2", "kelb")));
    expect(pageFingerprint(page("x1", "kelb"))).not.toBe(pageFingerprint(page("x1", "qattus")));
    expect(pageFingerprint(page("x1", "kelb"))).not.toBe(pageFingerprint(page("x1", "kelb", "/b")));
  });

  it("a page keeps its day until it changes; with nothing to compare, no day is given", () => {
    expect(pageDates({ "/a": "1" }, null, "2026-12-27")).toEqual({ "/a": ["1", null] });
    const before = { "/a": ["1", null], "/b": ["1", "2026-12-20"], "/c": ["1", "2026-12-20"], "/gone": ["1", null] };
    expect(pageDates({ "/a": "1", "/b": "1", "/c": "2", "/new": "1" }, before, "2026-12-27")).toEqual({ "/a": ["1", null], "/b": ["1", "2026-12-20"], "/c": ["2", "2026-12-27"], "/new": ["1", "2026-12-27"] });
  });

  it("writes the days in the sitemap and the list the next build compares with", () => {
    const files = { "index.html": page("x", "home"), "dizzjunarju/ta'.html": page("x", "ta"), "sitemap.xml": `<urlset>${url("/")}${url("/dizzjunarju/ta&apos;")}</urlset>` };
    fixture(files, ["/dizzjunarju/ta'"]);
    expect(afterBuild({ root, env: {}, today: "2026-12-27" }).errors).toEqual([]);
    const list = JSON.parse(readFileSync(join(root, "out", "page-dates.json"), "utf8")).pages;
    expect(Object.keys(list)).toEqual(["/", "/dizzjunarju/ta'"]);
    expect(readFileSync(join(root, "out", "sitemaps/pages.xml"), "utf8")).not.toContain("lastmod");
    rmSync(root, { recursive: true, force: true });
    fixture({ ...files, "dizzjunarju/ta'.html": page("z", "of") }, ["/dizzjunarju/ta'"]);
    afterBuild({ root, env: {}, previous: list, today: "2026-12-28" });
    expect(readFileSync(join(root, "out", "sitemaps/pages.xml"), "utf8")).not.toContain("lastmod");
    expect(readFileSync(join(root, "out", "sitemaps/words-1.xml"), "utf8")).toContain("</loc>\n<lastmod>2026-12-28</lastmod>");
    rmSync(root, { recursive: true, force: true });
    fixture({ "sitemap.xml": `<urlset>${url("/nowhere")}</urlset>` }, []);
    expect(afterBuild({ root, env: {} }).errors.join()).toMatch(/1 address\(es\) in the sitemap have no page, e.g. \/nowhere/);
  });

  it("reads the published list, and does without when there is none", async () => {
    const reply = (status: number, body: unknown) => async () => ({ ok: status === 200, status, json: async () => body }) as Response;
    expect(await publishedDates("https://x", reply(200, { v: 1, pages: { "/": ["1", null] } }))).toEqual({ "/": ["1", null] });
    expect(await publishedDates("https://x", reply(200, { v: 0, pages: { "/": ["1", null] } }))).toBeNull();
    expect(await publishedDates("https://x", reply(404, null))).toBeNull();
    expect(await publishedDates("https://x", async () => Promise.reject(new Error("offline")))).toBeNull();
  });
});

describe("after-build helpers", () => {
  it("splits the sitemap by type, keeping every address once", () => {
    const at = ["", "en/dizzjunarju", "dizzjunarju", "dizzjunarju/a-z", "dizzjunarju/a-z/g%C4%A7", "dizzjunarju/aba", "dizzjunarju/kelb", "dizzjunarju/ta&apos;"];
    const loc = (t: string) => [...t.matchAll(/<loc>https:\/\/kelmtejn\.mt\/(.*?)</g)].map((m) => m[1]);
    const s = splitSitemap(`<urlset>${at.map((a) => `<url>\n<loc>https://kelmtejn.mt/${a}</loc>\n</url>`).join("\n")}</urlset>`, "https://kelmtejn.mt", 2)!;
    expect(s.parts.map((p) => [p.name, loc(p.xml)])).toEqual([["pages", at.slice(0, 3)], ["a-z", at.slice(3, 5)], ["words-1", at.slice(5, 7)], ["words-2", at.slice(7)]]);
    expect(loc(s.index)).toEqual(["pages", "a-z", "words-1", "words-2"].map((n) => `sitemaps/${n}.xml`));
    expect(splitSitemap("<urlset></urlset>")).toBeNull();
  });

  it("counts the pages words.json asks for: entries, and the spellings of numbered entries", () => {
    const rows = [["kitba", "", "", "", 1, 0], ["għajn", "", "", "", 1, 1], ["għajn", "", "", "", 1, 2], ["Ingliż", "", "", "", 1, 1], ["ingliż", "", "", "", 1, 2]];
    expect(expectedWordPages(rows)).toBe(5 + 3);
  });

  it("finds word pages by their route in Next's manifest", () => {
    const m = { routes: { "/dizzjunarju": { srcRoute: "/dizzjunarju" }, "/dizzjunarju/kitba": { srcRoute: ROUTE }, "/prototip/dizzjunarju/kitba": { srcRoute: "/prototip/dizzjunarju/[slug]" } } };
    expect(wordPagesFromManifest(m)).toEqual(["/dizzjunarju/kitba"]);
  });

  it("finds references to navigation files, and where they point", () => {
    const html = `<a href="/x">x</a><script src="/_next/static/a.js"></script>"/dizzjunarju/kitba.txt?_rsc=1" '/dizzjunarju/kitba/__next._tree.txt' /robots.txt`;
    expect(navReferences(html)).toEqual(["/dizzjunarju/kitba.txt", "/dizzjunarju/kitba/__next._tree.txt", "/robots.txt"]);
    expect(referencedPath("/kelma/dizzjunarju/g%C4%A7ajn-2.txt", "/kelma")).toBe("dizzjunarju/għajn-2.txt");
    expect(referencedPath("https://kelmtejn.mt/dizzjunarju/kitba.txt")).toBe("dizzjunarju/kitba.txt");
    expect(referencedPath("kitba.txt")).toBeNull();
  });

  it("writes a page at each old address that leads to the new spelling", () => {
    fixture(SITE, WORDS);
    mkdirSync(join(root, "data", "source"), { recursive: true });
    const moved = (list: Record<string, string>) => writeFileSync(join(root, "data", "source", "moved-addresses.json"), JSON.stringify(list));
    moved({ "għajn-9": "għajn-2" });
    expect(afterBuild({ root, env: { NEXT_PUBLIC_BASE_PATH: "/kelma" } }).errors).toEqual([]);
    const html = readFileSync(join(root, "out", "dizzjunarju/għajn-9.html"), "utf8");
    expect(html).toContain('content="0; url=/kelma/dizzjunarju/g%C4%A7ajn-2"');
    expect(html).toContain('<a href="/kelma/dizzjunarju/g%C4%A7ajn-2">għajn-2</a>');
    // never over a word's own page
    moved({ kitba: "għajn-2" });
    expect(afterBuild({ root, env: {} }).errors.join()).toMatch(/kitba still has a page of its own/);
    expect(readFileSync(join(root, "out", "dizzjunarju/kitba.html"), "utf8")).toBe(SITE["dizzjunarju/kitba.html"]);
    expect(movedPage("ta'")).toContain("url=/dizzjunarju/ta%27\"");
  });
});
