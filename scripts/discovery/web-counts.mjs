// Word discovery: merge the news, web and subtitle word counts (kelma-discovery/freq, downloaded for the
// levels check of 2026-12-19) into one table find-candidates.mjs can read in place of Wikipedia's.
//
//   node --max-old-space-size=6000 scripts/discovery/web-counts.mjs <out.tsv>
//
// These texts are less formal than Wikipedia. The "articles" column is not articles here: it is the
// word's frequency per 10 million words, averaged over the corpora (so 3+ means at least 0.3 per million).
// A word must be in two corpora or more. Examples come from Wikipedia when it has the word.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { WORK, lc, loadWiki } from "./weekly-lib.mjs";

const F = join(WORK, "freq");
const CORPORA = [
  ["leipzig/mlt_news_2020_30K/mlt_news_2020_30K-words.txt", "leipzig", true],
  ["leipzig/mlt_newscrawl_2012_100K-words.txt", "leipzig", true],
  ["opus/MaCoCu_v2.freq.gz", "opus", true],
  ["opus/HPLT_v1.1.freq.gz", "opus", true],
  ["opus/ParaCrawl_v9.freq.gz", "opus", false],
  ["opus/QED_v2.0a.freq.gz", "opus", false],
];
// Leipzig keeps the article on the word (fil-konfront)
const ARTICLE = /^(?:[a-zġħ]{0,4}[ilrnstdxzċż]-)(?=.{2})/;
const out = new Map();
for (const [file, kind, cased] of CORPORA) {
  const raw = readFileSync(join(F, file));
  const text = (file.endsWith(".gz") ? gunzipSync(raw) : raw).toString("utf8");
  const here = new Map();
  let tokens = 0;
  for (const line of text.split("\n")) {
    const m = kind === "opus" ? line.match(/^\s*(\d+)\s+(\S+)\s*$/) : line.match(/^\d+\t(\S+)\t(\d+)/);
    if (!m) continue;
    let [w, n] = kind === "opus" ? [m[2], +m[1]] : [m[1], +m[2]];
    if (!/\p{L}/u.test(w)) continue;
    tokens += n;
    w = w.replace(ARTICLE, "");
    const k = lc(w);
    const r = here.get(k) ?? { n: 0, low: 0 };
    r.n += n;
    if (w[0] === w[0].toLowerCase()) r.low += n;
    here.set(k, r);
  }
  for (const [w, r] of here) {
    const o = out.get(w) ?? { n: 0, fpm: 0, in: 0, cased: 0, low: 0 };
    o.n += r.n;
    o.fpm += (r.n / tokens) * 1e6;
    o.in++;
    if (cased) (o.cased += r.n), (o.low += r.low);
    out.set(w, o);
  }
}
const wiki = loadWiki();
const rows = [...out]
  .filter(([, o]) => o.in >= 2)
  .map(([w, o]) => [w, o.n, Math.round((o.fpm / CORPORA.length) * 10), o.cased, o.low, 0, wiki.get(w)?.example ?? "", wiki.get(w)?.title ?? ""])
  .filter((r) => r[2] >= 3)
  .sort((a, b) => b[2] - a[2]);
writeFileSync(process.argv[2], "word\tfreq\tarticles\tnon_initial\tlower\tenglish_next\texample\ttitle\n" + rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(rows.length, "words");
