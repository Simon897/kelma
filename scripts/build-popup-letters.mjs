/**
 * The outlines of the site's headline letters (Bricolage Grotesque, extra bold, at its narrowest width), for the
 * pop-up dictionary's 3D paper letters: components/popup/letters.json.
 *
 *   node scripts/build-popup-letters.mjs
 *
 * Reads the font files Next has already fetched (.next/dev/static/media), so run the site once first. Only
 * needed again if the font or the list of characters changes. One unit is the height of a capital.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const fontkit = createRequire(import.meta.url)("next/dist/compiled/@next/font/dist/fontkit");
const open = (fontkit.default ?? fontkit).create ?? fontkit.default ?? fontkit;
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZĊĠĦŻÀÈÌÒÙÉ0123456789'-.,?!";
const AXES = [96, 800, 75]; // optical size, weight, width
const dir = ".next/dev/static/media/";
const fonts = readdirSync(dir)
  .filter((f) => f.endsWith(".woff2"))
  .map((f) => open(readFileSync(dir + f)))
  .filter((f) => /^Bricolage/.test(f.familyName));

const point = (x, y) => ({ x, y, onCurve: true, endContour: true, copy: () => point(x, y) });

/** A glyph's points and width at AXES. (The library can't vary a woff2 itself, so its parts are used one by one.) */
function vary(font, id) {
  font.getGlyph(id).path; // unpacks the outlines
  const raw = font._transformedGlyphs[id];
  // a copy of the font that hasn't yet settled on "no variation"
  const { _variationProcessor: _, ...fields } = Object.getOwnPropertyDescriptors(font);
  const at = Object.assign(Object.create(Object.getPrototypeOf(font), fields), { variationCoords: AXES });
  const clone = (p) => ({ x: p.x, y: p.y, onCurve: p.onCurve, endContour: p.endContour, copy() { return clone(this); } });
  const phantom = [point(0, 0), point(font.getGlyph(id).advanceWidth, 0), point(0, 0), point(0, 0)];
  const own = raw.numberOfContours < 0 ? raw.components.map((c) => point(c.dx, c.dy)) : (raw.points ?? []).map(clone);
  const all = [...own, ...phantom];
  at._variationProcessor.transformPoints(id, all);
  const width = all.at(-3).x - all.at(-4).x;
  if (raw.numberOfContours >= 0) return { points: own, width };
  const points = raw.components.flatMap((c, i) =>
    vary(font, c.glyphID).points.map((p) => ({ ...p, x: p.x * c.scaleX + p.y * c.scale01 + own[i].x, y: p.y * c.scaleY + p.x * c.scale10 + own[i].y })),
  );
  return { points, width };
}

const n = (v) => Math.round(v * 1000) / 1000;

/** TrueType points (some of them control points) as an SVG-like path of M, L, Q and Z. */
function path(points, cap) {
  const out = [];
  const put = (k, ...ps) => out.push(k + ps.flatMap((p) => [n(p.x / cap), n(p.y / cap)]).join(" "));
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, onCurve: true });
  for (let from = 0; from < points.length; ) {
    const end = points.findIndex((p, i) => i >= from && p.endContour);
    const ring = points.slice(from, end + 1);
    from = end + 1;
    if (ring.length < 3) continue;
    const first = ring.findIndex((p) => p.onCurve);
    const turn = first < 0 ? [mid(ring.at(-1), ring[0]), ...ring] : [...ring.slice(first), ...ring.slice(0, first)];
    turn.push(turn[0]);
    put("M", turn[0]);
    for (let i = 1; i < turn.length; i++) {
      const p = turn[i];
      if (p.onCurve) put("L", p);
      else {
        const next = turn[i + 1];
        put("Q", p, next.onCurve ? next : mid(p, next));
        if (next.onCurve) i++;
      }
    }
    out.push("Z");
  }
  return out.join("");
}

const out = {};
for (const c of CHARS) {
  const font = fonts.find((f) => f.hasGlyphForCodePoint(c.codePointAt(0)));
  if (!font) throw new Error(`no glyph for ${c}`);
  const { points, width } = vary(font, font.glyphForCodePoint(c.codePointAt(0)).id);
  out[c] = [n(width / font.capHeight), path(points, font.capHeight)];
}
writeFileSync("components/popup/letters.json", JSON.stringify(out) + "\n");
console.log(Object.keys(out).length, "letters,", JSON.stringify(out).length, "bytes");
