// Common words in Maltese text that the dictionary only has as a form of another headword: are they the
// right headword's form (kienet of kien), or a word of their own hiding under a rare one (ħafna under ħfin)?
//
//   node scripts/discovery/hidden-forms.mjs <project folder> <out.csv> <source> [<source> ...]
//
// Sources as for text-coverage.mjs. Writes the suspicious ones: every headword the word is a form of is
// rare (tier 4-5), or the word is 20 times commoner in the text than its headword.
import { readFileSync, writeFileSync } from "node:fs";
const [root, out, ...sources] = process.argv.slice(2);
const low = (s) => s.toLocaleLowerCase("mt").normalize("NFC").replace(/['’]+$/, "");
const words = JSON.parse(readFileSync(root + "/data/dizzjunarju/words.json", "utf8"));
const forms = JSON.parse(readFileSync(root + "/data/dizzjunarju/forms.json", "utf8"));
const head = new Set(words.map((r) => low(r[0])));
const formOf = new Map();
words.forEach((r, i) => { for (const f of String(forms[i] ?? "").split(" ").filter(Boolean)) { const k = low(f); if (!formOf.has(k)) formOf.set(k, []); formOf.get(k).push(r); } });
const score = new Map();
for (const file of sources) {
  const lines = readFileSync(file, "utf8").split("\n");
  const wiki = lines[0].startsWith("word\tfreq");
  const counts = new Map(); let total = 0;
  for (const l of lines.slice(wiki ? 1 : 0)) { const c = l.split("\t"); const [w, n] = wiki ? [c[0], +c[1]] : [c[1], +c[2]]; if (!w || !n) continue; const k = low(w); counts.set(k, (counts.get(k) ?? 0) + n); total += n; }
  for (const [k, n] of counts) score.set(k, (score.get(k) ?? 0) + (1e6 * n) / total / sources.length);
}
const rows = [];
for (const [k, pm] of score) {
  if (pm < 5 || head.has(k) || !formOf.has(k)) continue;
  const hs = formOf.get(k);
  const best = Math.min(...hs.map((r) => r[4]));
  rows.push({ k, pm, hs, best });
}
rows.sort((a, b) => b.pm - a.pm);
// suspicious: every headword it's a form of is rare (tier 4-5), or it's far commoner than its headword
const hsPm = (r) => score.get(low(r[0])) ?? 0;
const sus = rows.filter((x) => x.best >= 4 || x.hs.every((r) => hsPm(r) < x.pm / 20));
writeFileSync(out, "\ufeffword,per_million,form_of,headword_tier,headword_per_million,headword_meaning\n" + sus.map((x) => [x.k, x.pm.toFixed(1), x.hs.map((r) => r[0]).join(" / "), x.best, x.hs.map((r) => hsPm(r).toFixed(1)).join(" / "), x.hs.map((r) => r[2]).join(" / ").slice(0, 90)].map((v) => /[",]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v).join(",")).join("\n") + "\n");
console.log(rows.length, "common words found only as forms;", sus.length, "suspicious");
for (const x of sus.slice(0, 150)) console.log(`${x.k} ${x.pm.toFixed(0)} <- ${x.hs.map((r) => `${r[0]}(t${r[4]}, ${hsPm(r).toFixed(0)}: ${String(r[2]).slice(0, 30)})`).join(" / ")}`);
