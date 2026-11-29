// Word discovery, step 1: count the words of Maltese Wikipedia.
//
//   node scripts/discovery/count-wikipedia.mjs <mtwiki-latest-pages-articles.xml> <out-dir>
//
// Reads every article (namespace 0, no redirects), drops the wiki markup, splits the text into words
// the Maltese way (see maltese-text.mjs) and writes <out-dir>/wiki-counts.tsv:
//   word, frequency, articles it appears in, times seen not first in a sentence, how many of those in
//   lower case, times next to an English function word, and the first lower-case example sentence
//   with its article's title.
// Keep the dump and the output outside the project folder (it syncs to Google Drive).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ENGLISH_FUNCTION, sentences, stripWiki, words } from "./maltese-text.mjs";

const [xmlPath, outDir] = process.argv.slice(2);
if (!xmlPath || !outDir) {
  console.error("Usage: node scripts/discovery/count-wikipedia.mjs <pages-articles.xml> <out-dir>");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const unescape = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&");

const xml = readFileSync(xmlPath, "utf8");
const stats = new Map(); // word -> [freq, docs, lastDoc, nonInitial, lower, example, title]
let pages = 0;
let doc = 0;
for (const m of xml.matchAll(/<page>([\s\S]*?)<\/page>/g)) {
  const page = m[1];
  if (!/<ns>0<\/ns>/.test(page) || /<redirect\b/.test(page)) continue;
  const title = unescape(/<title>([\s\S]*?)<\/title>/.exec(page)?.[1] ?? "");
  const body = /<text[^>]*>([\s\S]*?)<\/text>/.exec(page)?.[1];
  if (!body) continue;
  const text = stripWiki(unescape(body));
  pages++;
  doc++;
  for (const s of sentences(text)) {
    const ws = words(s);
    ws.forEach(({ w, cap, first }, i) => {
      let st = stats.get(w);
      if (!st) stats.set(w, (st = [0, 0, -1, 0, 0, "", "", 0]));
      if (ENGLISH_FUNCTION.has(ws[i - 1]?.w) || ENGLISH_FUNCTION.has(ws[i + 1]?.w)) st[7]++;
      st[0]++;
      if (st[2] !== doc) {
        st[1]++;
        st[2] = doc;
      }
      if (!first) {
        st[3]++;
        if (!cap) {
          st[4]++;
          if (!st[5] && s.length >= 30 && s.length <= 300) {
            st[5] = s;
            st[6] = title;
          }
        }
      }
    });
  }
}

const clean = (s) => s.replace(/[\t\n]/g, " ");
const lines = ["word\tfreq\tarticles\tnon_initial\tlower\tenglish_next\texample\ttitle"];
for (const [w, st] of [...stats].sort((a, b) => b[1][0] - a[1][0])) {
  lines.push([w, st[0], st[1], st[3], st[4], st[7], clean(st[5]), clean(st[6])].join("\t"));
}
writeFileSync(join(outDir, "wiki-counts.tsv"), lines.join("\n") + "\n");
console.log(`${pages} articles, ${stats.size} distinct words → ${join(outDir, "wiki-counts.tsv")}`);
