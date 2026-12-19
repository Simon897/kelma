"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { asset } from "@/lib/site";
import GEO from "./street-scene-geometry.json";
import type { Phase } from "@/lib/street-time";
import { createWalker, SHEETS, SHEET_NAMES, type Sheet, type WalkEls, type Walker } from "./street-walker";

/**
 * The street scene at the top of the home page, in felt and cut paper: the street (4 depth layers
 * on desktop, one image on phones) with the sun, clouds and bunting over it, the bell and
 * pigeons, butterflies, the lantern, Daisy's blinks, ears and tail, and (every second loop) the
 * neighbour watering her geraniums. The art and the points it is measured at come from
 * scripts/build-street-scene.mjs (street-scene-geometry.json). A 30s loop where everything is a pure
 * function of t, written straight to the SVG inside requestAnimationFrame (no React re-renders).
 * Decorative, so aria-hidden. Reduced motion: frame t = 0, still. Off-screen: the clock pauses.
 * Ported from the Claude Design handoffs "Kelma street scene" and "Kelma street parallax layers".
 */
type Fmt = "desktop" | "mobile";
/** An image placed on the artboard; px, py is the point it turns about (ears, tail). */
type Sprite = { href: string; x: number; y: number; w: number; h: number; px: number; py: number };
type Cfg = {
  W: number;
  H: number;
  sun: [number, number, number];
  clouds: [number, number, number][];
  swags: [number, number, number, number, number][];
  spacing: number;
  fw: number;
  fh: number;
  strW: number;
  bell: [number, number, number];
  pig: [[number, number], [number, number]];
  bf: [[number, number], [number, number]];
  bfS: number;
  daisy: Sprite;
  earL: Sprite;
  earR: Sprite;
  tail: Sprite;
  leafL: Sprite;
  leafR: Sprite;
  pot: Sprite;
  win: [number, number, number, number];
  eyeL: [number, number];
  eyeR: [number, number];
  eyeRad: number;
  glass: string;
  lamp: [number, number, number];
  flags: { si: number; u: number; i: number }[];
  /** The glass of the balconies (x, y, w, h), and the door's fanlight (cx, cy, r): lit at night. */
  panes: [number, number, number, number][];
  fan: [number, number, number];
  /** Stars (x, y, size): only where the sky is never behind a roof. */
  stars: [number, number, number][];
  /** Where the sun sits at dawn and dusk, low behind the roofs. */
  lowSun: [number, number];
};

const MOBILE_QUERY = "(max-width: 767px)";
const LOOP = 30;
/** The scene redraws at most this often (24 fps). */
const FRAME_MS = 1000 / 24;

/**
 * Desktop parallax (from the Claude Design handoff "Kelma street parallax layers"): the plate is
 * re-cut into sky, far, street and near layers, each stacked as its own element and moved with a
 * CSS transform, so following the mouse costs the compositor, not a repaint. Travel is in artboard
 * px, horizontal (vertical is half); sky and bunting stay still, pigeons move with the far layer.
 */
type LayerName = "sky" | "far" | "bunting" | "pigeons" | "street" | "near" | "nightsky" | "glow";
const DEPTH: Partial<Record<LayerName, number>> = {
  far: 4,
  pigeons: 4,
  street: 8,
  near: 12,
  glow: 8,
};

/**
 * The light over the street at dawn, dusk and night, laid on top of it all with multiply: a gradient
 * from the sky down to the pavement for each time of day. Day draws none, so the street is unchanged.
 */
const TINT: Record<"dawn" | "dusk", string> = {
  dawn: "linear-gradient(to bottom, rgb(250,196,200), rgb(255,226,214) 55%, rgb(255,238,228))",
  dusk: "linear-gradient(to bottom, rgb(246,150,112), rgb(255,192,146) 45%, rgb(226,172,156))",
};
/**
 * Night is a "blue hour" (the user's choice, 2026-12-16, over a deep navy night and a lamp-lit amber
 * one): a muted dusky blue, light enough that the street doesn't outweigh the play buttons. Its top and
 * bottom colours stay close to the page's sand (#edd2a4) where the street fades into it, and the extra
 * stops step the colour by hand, so the fade never passes through the muddy grey a two-stop sRGB blend
 * gives. Phones show more sky, so theirs stays darker for longer.
 */
const NIGHT: Record<Fmt, string> = {
  desktop: "linear-gradient(to bottom, rgb(160,152,186), rgb(100,104,158) 9%, rgb(120,120,172) 45%, rgb(152,148,188) 75%, rgb(200,190,204))",
  mobile: "linear-gradient(to bottom, rgb(160,152,186), rgb(88,94,150) 9%, rgb(98,102,158) 24%, rgb(120,120,172) 45%, rgb(152,148,188) 75%, rgb(200,190,204))",
};
/** How brightly the panes are lit at each time of day, and which stay dark. */
const LIT: Record<Phase, { glow: number; dark: number[] }> = {
  dawn: { glow: 0.35, dark: [0, 2, 3, 5, 6, 8, 9, 11, 12, 14] },
  day: { glow: 0, dark: [] },
  dusk: { glow: 0.55, dark: [1, 4, 7, 10, 13] },
  night: { glow: 0.9, dark: [2, 9] },
};
/** A few stars, scattered with a fixed seed so every visit shows the same sky. */
function starField(n: number, w: number, h: number, keep: (x: number, y: number) => boolean) {
  const out: [number, number, number][] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  while (out.length < n) {
    const x = rnd() * w,
      y = rnd() * h,
      s = 0.6 + rnd() * 0.9;
    if (keep(x, y)) out.push([x, y, s]);
  }
  return out;
}
/** The desktop view is inset 12px (6px top and bottom) so the near layer's travel never shows an edge. */
const OVERSCAN = 12;
/** Exponential ease towards the pointer: about 95% of the way in 300ms. */
const EASE_TAU = 0.1;
/** Desktop draws the 4 depth layers; phones (no parallax) draw one plate, half the download. */
const plate = (fmt: Fmt, layer: string) => art(fmt === "desktop" ? `street-${layer}` : "street-mobile");
const REWARD_EVERY = 2;
/**
 * PROTOTYPE (walk): the two pavement planters by the door are covered so Daisy can walk past them:
 * the wall just above each is repeated over it, and a plain stretch of pavement over its base
 * (Codex's patches: left, right, the stone to copy, and the top, ledge and bottom of the planter).
 */
const PLANTERS: Record<Fmt, { top: number; ledge: number; bottom: number; cuts: [number, number, number][] }> = {
  desktop: { top: 547, ledge: 624, bottom: 654, cuts: [[713, 794, 618], [1126, 1208, 1210]] },
  mobile: { top: 878, ledge: 966, bottom: 1005, cuts: [[248, 344, 120], [736, 828, 834]] },
};
const TIMES = { water: 4.0, bell: 14.0, lamp: [21.5, 28.0] as const };
const WING = "M0 -1 C-6 -9 -10 -4 -8 0 C-10 3 -5 6 0 1 Z M0 -1 C6 -9 10 -4 8 0 C10 3 5 6 0 1 Z";
/** The felt pieces, by file name in public/media/scene/; their height for each unit of width. */
const art = (n: string) => asset(`/media/scene/${n}.webp`);
const RATIO = GEO.pieces;
const place = (n: string, b: number[]): Sprite => ({ href: art(n), x: b[0], y: b[1], w: b[2], h: b[3], px: b[4] ?? 0, py: b[5] ?? 0 });
/** Cloud width before each cloud's own scale; the sun is drawn 120 wide. */
const CLOUD_W = 170;
const SUN_W = 120;
/**
 * The neighbour's forearm and watering can, in the window's own units (76 × 119): drawn at x, y,
 * w wide; it turns about the cuff (pivot) to pour, and the water falls from the rose (spout).
 */
const CAN = { x: 23.5, y: 62, w: 44, h: (44 * 188) / 340, pivot: [66, 74] as const, spout: [26.6, 69.1] as const, tilt: -26 };
/**
 * The neighbour herself, in the window's units. Both pictures are Codex's redrawn Nanna (2026-12-19,
 * prototypes/nanna/, 420 × 862 and 340 × 188), not the build script's cut-outs.
 */
const NANNA = { x: 8, y: 3, w: 60, h: (60 * 862) / 420 };

/** Daisy, the neighbour's window and the lantern, where the build measured them. */
function parts(g: (typeof GEO)["desktop"]) {
  return {
    daisy: place("daisy", g.daisy),
    earL: place("daisy-ear-l", g.earL),
    earR: place("daisy-ear-r", g.earR),
    tail: place("daisy-tail", g.tail),
    leafL: place("street-shutter-l", g.leafL),
    leafR: place("street-shutter-r", g.leafR),
    pot: place("street-pot", g.pot),
    win: g.win as Cfg["win"],
    eyeL: g.eyeL as [number, number],
    eyeR: g.eyeR as [number, number],
    eyeRad: g.eyeRad,
    glass: g.glass,
    lamp: g.lamp as Cfg["lamp"],
  };
}

const cache: Partial<Record<Fmt, Cfg>> = {};
function cfg(fmt: Fmt): Cfg {
  const hit = cache[fmt];
  if (hit) return hit;
  const g = GEO[fmt];
  const c: Omit<Cfg, "flags"> =
    fmt === "desktop"
      ? {
          W: 1920,
          H: 720,
          sun: [1272, 98, 1],
          clouds: [
            [180, 100, 0.88],
            [860, 95, 0.75],
            [1490, 120, 0.82],
            [1810, 80, 0.62],
          ],
          swags: [
            [-30, -6, 640, -8, 70],
            [630, -8, 1290, -2, 72],
            [1280, -4, 1960, 6, 66],
          ],
          spacing: 50,
          fw: 28,
          fh: 36,
          strW: 2,
          bell: g.bell as Cfg["bell"],
          pig: [
            [500, 92],
            [2000, -40],
          ],
          bf: [
            [757, 548],
            [1160, 545],
          ],
          bfS: 1.1,
          panes: [
            [35, 278, 47, 34],
            [95, 278, 50, 34],
            [156, 278, 49, 34],
            [545, 260, 45, 35],
            [600, 260, 43, 35],
            [653, 260, 44, 35],
            [860, 192, 58, 40],
            [930, 192, 60, 40],
            [1000, 192, 58, 40],
            [1220, 250, 45, 38],
            [1275, 250, 45, 38],
            [1330, 250, 45, 38],
            [1713, 270, 50, 35],
            [1775, 270, 50, 35],
            [1837, 270, 50, 35],
          ],
          fan: [961, 430, 67],
          stars: starField(34, 1920, 200, (x, y) => y < 112 || ((x < 330 || x > 1590) && y < 190)),
          lowSun: [1340, 168],
          ...parts(g),
        }
      : {
          W: 1080,
          H: 1080,
          sun: [875, 122, 1.25],
          clouds: [
            [418, 100, 0.74],
            [18, 175, 0.66],
            [1092, 160, 0.6],
          ],
          swags: [[-30, -6, 1110, -6, 86]],
          spacing: 60,
          fw: 36,
          fh: 46,
          strW: 2.4,
          bell: g.bell as Cfg["bell"],
          pig: [
            [52, 300],
            [1150, 40],
          ],
          bf: [
            [290, 845],
            [790, 835],
          ],
          bfS: 1.45,
          panes: [
            [50, 538, 50, 34],
            [113, 538, 52, 34],
            [178, 538, 52, 34],
            [422, 458, 68, 45],
            [505, 458, 67, 45],
            [588, 458, 67, 45],
            [848, 527, 52, 41],
            [912, 527, 51, 41],
            [977, 527, 50, 41],
          ],
          fan: [541, 741, 78],
          stars: starField(30, 1080, 380, (x, y) => y < 270 || (x > 240 && y < 370)),
          lowSun: [880, 360],
          ...parts(g),
        };
  const flags: Cfg["flags"] = [];
  c.swags.forEach((s, si) => {
    const n = Math.floor((s[2] - s[0]) / c.spacing);
    for (let i = 0; i < n; i++) flags.push({ si, u: (i + 0.5) / n, i: flags.length });
  });
  return (cache[fmt] = { ...c, flags });
}

type Els = Record<string, SVGElement | null>;

/**
 * Daisy, livelier: where she looks (eased lx, ly towards the target tx, ty,
 * each -1…1, held until `until`), when she was last petted (`purr`), and the scene's clock (seconds).
 */
type Live = { lx: number; ly: number; tx: number; ty: number; until: number; purr: number; clock: number };
/** How long a purr lasts, and the hearts that float up from her head during it. */
const PURR = 2.6;
const HEARTS = 3;
const HEART =
  "M0 3 C-4 0 -6 -2 -6 -4 C-6 -6 -4 -7 -2.6 -7 C-1.4 -7 -0.4 -6.2 0 -5.2 C0.4 -6.2 1.4 -7 2.6 -7 C4 -7 6 -6 6 -4 C6 -2 4 0 0 3 Z";
/** Pupil width for each time of day, as a share of the eye: slits in the sun, round in the dark. */
const PUPIL = { dawn: 0.34, day: 0.24, dusk: 0.42, night: 0.62 } as const;
/** Towards (dx, dy) from her eyes, squashed into -1…1 (far away = all the way). */
const toward = (dx: number, dy: number, k: number) => [dx / (Math.abs(dx) + k), dy / (Math.abs(dy) + k)] as const;

/** Writes one frame: t seconds into the loop, `loop` loops in. */
function apply(c: Cfg, el: Els, t: number, loop: number, asleep = false, night = false, live?: Live, walk = false, mobile = false) {
  // nobody waters the geraniums in the dark
  const reward = loop % REWARD_EVERY === 0 && !night;
  const S = (k: string, a: string, v: string) => {
    const node = el[k];
    if (node && node.getAttribute(a) !== v) node.setAttribute(a, v);
  };
  const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const seg = (a: number, b: number) => cl((t - a) / (b - a));
  const io = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const TAU = Math.PI * 2;
  const wave = (per: number, ph = 0) => Math.sin((TAU * t) / per + ph);

  if (!walk) {
    // bunting
    const sw = c.swags.map((s, si) => {
      const low = s[4] + 3 * wave(6, si * 1.7);
      return { s, cx: (s[0] + s[2]) / 2 + 6 * wave(10, si), cy: 2 * low - (s[1] + s[3]) / 2 };
    });
    sw.forEach((w, si) => S(`str${si}`, "d", `M${w.s[0]} ${w.s[1]} Q${w.cx.toFixed(1)} ${w.cy.toFixed(1)} ${w.s[2]} ${w.s[3]}`));
    c.flags.forEach((f) => {
      const w = sw[f.si],
        u = f.u,
        s = w.s;
      const x = (1 - u) * (1 - u) * s[0] + 2 * u * (1 - u) * w.cx + u * u * s[2];
      const y = (1 - u) * (1 - u) * s[1] + 2 * u * (1 - u) * w.cy + u * u * s[3];
      const dx = 2 * (1 - u) * (w.cx - s[0]) + 2 * u * (s[2] - w.cx),
        dy = 2 * (1 - u) * (w.cy - s[1]) + 2 * u * (s[3] - w.cy);
      const a = (Math.atan2(dy, dx) * 180) / Math.PI + 5 * wave(30 / 6, f.i * 0.45);
      S(`flag${f.i}`, "transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${a.toFixed(2)})`);
    });
  }
  // stars twinkle, each at its own pace
  if (night && mobile) {
    // Five soft, staggered twinkles. The moon keeps its paper filter.
    const beat = Math.floor(t * 6) / 6;
    for (let i = 0; i < c.stars.length; i += 6)
      S(`star${i}`, "opacity", (0.7 + 0.26 * Math.sin(beat * 1.25 + i * 0.45)).toFixed(2));
  } else if (night)
    c.stars.forEach((_, i) => S(`star${i}`, "opacity", (0.55 + 0.45 * Math.sin(TAU * t * (0.12 + (i % 5) * 0.03) + i)).toFixed(3)));
  // clouds
  c.clouds.forEach((k, i) =>
    S(`cloud${i}`, "transform", `translate(${(k[0] + 16 * wave(30, i * 2.1)).toFixed(1)},${(k[1] + 1.5 * wave(15, i)).toFixed(1)}) scale(${k[2]})`),
  );
  if (!night) {
    // sun
    S("sunRays", "transform", `rotate(${t.toFixed(2)})`);
    S("sunCore", "transform", `scale(${(1 + 0.025 * wave(6)).toFixed(4)})`);
  }
  // the lantern switches on with a stutter, glows, then goes off
  const [c0, c1] = TIMES.lamp,
    ss = c.sun[2];
  const cp = seg(c0, c1);
  let lamp = 0;
  if (cp > 0.25 && cp < 0.86) {
    const k = t - (c0 + 0.25 * (c1 - c0));
    lamp = k < 0.08 ? 1 : k < 0.16 ? 0 : k < 0.23 ? 0.8 : k < 0.3 ? 0.1 : 1;
    lamp *= 0.92 + 0.08 * Math.sin(t * 23) * Math.sin(t * 7);
  }
  // at night the lantern stays on (and the glow layer above the dark carries its light)
  if (night) lamp = 0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 3);
  S("lamp", "opacity", lamp.toFixed(3));
  // bell
  const b0 = TIMES.bell,
    bp = seg(b0, b0 + 3.6);
  const env = bp <= 0 || bp >= 1 ? 0 : bp < 0.12 ? bp / 0.12 : Math.pow(1 - (bp - 0.12) / 0.88, 1.4);
  S("bell", "transform", `rotate(${(28 * env * Math.sin((TAU * (t - b0)) / 1.15)).toFixed(2)})`);
  // pigeons, startled by the bell
  (
    [
      ["pig1", "pig1w", 0.25, 0],
      ["pig2", "pig2w", 0.55, 14],
    ] as const
  ).forEach(([g, wg, d, oy]) => {
    const p = seg(b0 + d, b0 + d + 5.2);
    if (p <= 0 || p >= 1) return S(g, "transform", "translate(-300,-300)");
    const [a, b] = c.pig,
      e = p * p * (3 - 2 * p) * 0.35 + p * 0.65;
    const x = a[0] + (b[0] - a[0]) * e,
      y = a[1] + oy + (b[1] - a[1]) * e - 60 * Math.sin(Math.PI * p) * ss;
    S(g, "transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${ss.toFixed(2)})`);
    S(wg, "transform", `translate(0,-1) scale(1,${Math.cos(TAU * (t * 5.5 + d)).toFixed(3)}) translate(0,1)`);
  });
  // butterflies
  const bfAt: [number, number][] = [];
  if (!night) {
    (
      [
        ["bf1", "bf1w", 0],
        ["bf2", "bf2w", 2.4],
      ] as const
    ).forEach(([g, wg, ph], i) => {
      const [x0, y0] = c.bf[i];
      const x = x0 + 30 * Math.sin((TAU * t) / 15 + ph) + 8 * Math.sin((TAU * t) / 5 + ph);
      const y = y0 - 18 + 12 * Math.sin((TAU * t) / 10 + ph * 1.3) + 3 * Math.sin((TAU * t) / 2);
      bfAt.push([x, y]);
      S(g, "transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      S(wg, "transform", `scale(${(0.25 + 0.75 * Math.abs(Math.sin(TAU * t * 2.6 + ph))).toFixed(3)},1)`);
    });
  }
  if (!walk) {
    // the cat: blinks, ears, tail
    // Once the day's games are done she keeps her eyes shut.
    let lid = asleep ? 1 : 0;
    [3.2, 11.6, 11.98, 20.8, 27.4].forEach((b) => {
      const k = t - b;
      if (k > 0 && k < 0.3) lid = Math.max(lid, k < 0.1 ? k / 0.1 : k < 0.16 ? 1 : 1 - (k - 0.16) / 0.14);
    });
    // petted, she narrows her eyes happily for a moment (pk: 0…1 through the purr; pe: how strong)
    const pk = live ? (live.clock - live.purr) / PURR : 2;
    const pe = pk > 0 && pk < 1 ? Math.min(1, pk * 8, (1 - pk) * 5) : 0;
    lid = Math.max(lid, 0.6 * pe);
    if (live) {
      const ex = (c.eyeL[0] + c.eyeR[0]) / 2,
        ey = c.eyeL[1];
      // where she looks: the pointer or a tap for a moment; else the bell while it rings, a butterfly
      // now and then, or a slow look around
      let tx = 0.25 * wave(13),
        ty = 0.15 * wave(9, 1);
      const at = (x: number, y: number) => toward(x - ex, y - ey, 120);
      if (live.clock < live.until) [tx, ty] = [live.tx, live.ty];
      else if (t > b0 - 0.2 && t < b0 + 3.4) [tx, ty] = at(c.bell[0], c.bell[1]);
      else if (!night && t > 5 && t < 9.5) [tx, ty] = at(...bfAt[1]);
      else if (!night && t > 20 && t < 24) [tx, ty] = at(...bfAt[0]);
      live.lx += (tx - live.lx) * 0.2;
      live.ly += (ty - live.ly) * 0.2;
      const r0 = c.eyeRad;
      (["L", "R"] as const).forEach((s) =>
        S(`pupil${s}`, "transform", `translate(${(live.lx * r0 * 0.42).toFixed(2)},${(live.ly * r0 * 0.3).toFixed(2)})`),
      );
      // she breathes, slower asleep
      const base = c.daisy.y + c.daisy.h;
      S("daisyAll", "transform", `translate(0,${base}) scale(1,${(1 + 0.012 * wave(asleep ? 4.5 : 3.2)).toFixed(4)}) translate(0,${-base})`);
      // hearts float up from her head while she purrs
      for (let j = 0; j < HEARTS; j++) {
        const hk = (pk * PURR - 0.15 - j * 0.4) / 1.6;
        const on = hk > 0 && hk < 1;
        const hx = ex + (j - 1) * c.eyeRad * 1.6 + 4 * Math.sin(hk * 7 + j);
        const hy = c.earL.y - 4 - hk * c.eyeRad * 6;
        S(
          `heart${j}`,
          "transform",
          `translate(${hx.toFixed(1)},${hy.toFixed(1)}) scale(${((c.eyeRad / 9) * (0.8 + 0.4 * Math.min(1, hk * 4))).toFixed(3)})`,
        );
        S(`heart${j}`, "opacity", on ? Math.min(1, hk * 6, (1 - hk) * 3).toFixed(3) : "0");
      }
    }
    const er = c.eyeRad + 1,
      ls = er * 2;
    (
      [
        ["lidL", "lashL", c.eyeL],
        ["lidR", "lashR", c.eyeR],
      ] as const
    ).forEach(([lr, la, e]) => {
      const top = e[1] - er;
      S(lr, "transform", `translate(0,${top}) scale(1,${lid.toFixed(3)}) translate(0,${-top})`);
      S(la, "transform", `translate(0,${(lid * ls - 1.6).toFixed(2)})`);
      S(la, "opacity", lid > 0.02 ? "1" : "0");
    });
    const twitch = (times: number[]) => {
      let a = 0;
      times.forEach((x) => {
        const k = (t - x) / 0.38;
        if (k > 0 && k < 1) a += Math.sin(Math.PI * k) * Math.sin(3 * Math.PI * k);
      });
      return a;
    };
    const eL = c.earL,
      eR = c.earR;
    // petted, her ears flick and her tail swishes
    const flick = 6 * pe * Math.sin(pk * PURR * 18);
    S("earL", "transform", `rotate(${(-11 * twitch([9.4, b0 + 1.6, 4.8]) - flick).toFixed(2)} ${eL.px} ${eL.py})`);
    S("earR", "transform", `rotate(${(11 * twitch([b0 + 0.4, 4.6, 26.2]) + flick).toFixed(2)} ${eR.px} ${eR.py})`);
    let ta = 1.1 + 1.1 * wave(7.5) + 7 * pe * (1 + Math.sin(pk * PURR * 8));
    [6.5, 15.8, 25.1].forEach((x) => {
      const k = (t - x) / 0.9;
      if (k > 0 && k < 1) ta += 4.5 * Math.sin(Math.PI * k);
    });
    // the tip of her tail lifts off the step (it lies to the right of its root, so it turns anticlockwise)
    S("tail", "transform", `rotate(${(-ta).toFixed(2)} ${c.tail.px} ${c.tail.py})`);
  }
  // the neighbour opens the shutters and waters the geraniums
  const ws = TIMES.water,
    wt = t - ws;
  const active = reward && wt > 0 && wt < 6.7;
  const winIn = el.winIn as SVGGElement | null;
  if (winIn && winIn.style.display !== (active ? "" : "none")) winIn.style.display = active ? "" : "none";
  if (active) {
    const open = io(seg(ws, ws + 0.8)) * (1 - io(seg(ws + 5.8, ws + 6.6)));
    const sxl = 1 - 0.86 * open;
    const L = c.leafL,
      Rr = c.leafR;
    S("leafL", "transform", `translate(${L.x},0) scale(${sxl.toFixed(3)},1) translate(${-L.x},0)`);
    S("leafR", "transform", `translate(${Rr.x + Rr.w},0) scale(${sxl.toFixed(3)},1) translate(${-(Rr.x + Rr.w)},0)`);
    S("leafLd", "opacity", (0.35 * open).toFixed(3));
    S("leafRd", "opacity", (0.35 * open).toFixed(3));
    const nin = io(seg(ws + 0.8, ws + 1.4)) * (1 - io(seg(ws + 5.2, ws + 5.7)));
    S("nanna", "opacity", nin.toFixed(3));
    S("nanna", "transform", `translate(0,${(10 * (1 - nin)).toFixed(2)})`);
    const arm = io(seg(ws + 1.6, ws + 2.1)) * (1 - io(seg(ws + 4.7, ws + 5.1)));
    S("canArm", "opacity", arm.toFixed(3));
    S("canArm", "transform", `translate(0,${(12 * (1 - arm)).toFixed(2)})`);
    const tilt = io(seg(ws + 2.1, ws + 2.5)) * (1 - io(seg(ws + 4.3, ws + 4.7)));
    const [px, py] = CAN.pivot;
    S("can", "transform", `rotate(${(CAN.tilt * tilt + 1.5 * Math.sin(t * 3) * tilt).toFixed(2)} ${px} ${py})`);
    const a = (CAN.tilt * tilt * Math.PI) / 180,
      sx = CAN.spout[0] - px,
      sy = CAN.spout[1] - py,
      tx = px + sx * Math.cos(a) - sy * Math.sin(a),
      ty = py + sx * Math.sin(a) + sy * Math.cos(a);
    const pour = wt > 2.45 && wt < 4.4;
    S("drops", "opacity", pour ? "1" : "0");
    if (pour)
      ["d1", "d2", "d3", "d4", "d5"].forEach((d, i) => {
        const k = (t * 2.4 + i / 5) % 1;
        S(d, "transform", `translate(${(tx + (i % 2 ? 1.2 : -1) * k * 3).toFixed(2)},${(ty + 2 + k * 14).toFixed(2)})`);
        S(d, "opacity", (1 - k * 0.6).toFixed(2));
      });
  } else {
    S("leafL", "transform", "");
    S("leafR", "transform", "");
    S("leafLd", "opacity", "0");
    S("leafRd", "opacity", "0");
    S("canArm", "opacity", "0");
    S("drops", "opacity", "0");
  }
}

export function StreetScene({
  fill = false,
  asleep = false,
  phase = "day",
  lively = false,
  walk = false,
  className = "",
}: {
  /** Daisy walks the street (frame-by-frame), with no bunting and no planters: the home page since 2026-12-19. */
  walk?: boolean;
  /** Daisy's eyes follow the pointer and things in the street, she breathes, and she purrs when petted. */
  lively?: boolean;
  /** The time of day in Malta (day draws the street as it always was). */
  phase?: Phase;
  /**
   * Fill the parent (absolute), cropped from the bottom so the pavement and Daisy always show; the
   * pavement then fades into the page, so the cards standing on it sit on plain beige.
   */
  fill?: boolean;
  /** All of today's games are done: Daisy naps. */
  asleep?: boolean;
  className?: string;
} = {}) {
  const wrap = useRef<HTMLDivElement>(null);
  const els = useRef<Els>({});
  const r = (k: string) => (node: SVGElement | null) => {
    els.current[k] = node;
  };
  const [fmt, setFmt] = useState<Fmt | null>(null);
  const [reduced, setReduced] = useState(false);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const live = useRef<Live>({ lx: 0, ly: 0, tx: 0, ty: 0, until: -1, purr: -99, clock: 0 });
  const clock = useRef(0);
  const layers = useRef<Partial<Record<LayerName, SVGSVGElement | null>>>({});
  const layerRef = (k: LayerName) => (node: SVGSVGElement | null) => {
    layers.current[k] = node;
  };
  /** Pointer target and eased position (each -1…1), and the scene's size on screen. */
  const parallax = useRef({ tx: 0, ty: 0, x: 0, y: 0, w: 0, h: 0 });
  const walker = useRef<Walker | null>(null);
  const walkEls = useRef<WalkEls>({ root: null, shadow: null, cells: {}, eyes: null, pupils: [], lids: [], scleras: [], hearts: [], fly: null, flyWing: null });
  const nearSvg = useRef<SVGSVGElement | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const url = (k: string) => `url(#${uid}-${k})`;

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setFmt(mq.matches ? "mobile" : "desktop");
      setReduced(rm.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    rm.addEventListener("change", sync);
    const node = wrap.current;
    // The artwork loads once the scene is near; the clock runs only while it's on screen.
    const nearObs = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px 0px" });
    let inView = false;
    const syncVisibility = () => setVisible(inView && !document.hidden);
    document.addEventListener("visibilitychange", syncVisibility);
    const visObs = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      syncVisibility();
    }, { threshold: 0.02 });
    if (node) {
      nearObs.observe(node);
      visObs.observe(node);
    }
    return () => {
      mq.removeEventListener("change", sync);
      rm.removeEventListener("change", sync);
      nearObs.disconnect();
      visObs.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  // Mouse only, desktop only, and never with reduced motion; touch never moves the scene.
  const parallaxOn = fmt === "desktop" && !reduced;
  useEffect(() => {
    const node = wrap.current;
    if (!node || !parallaxOn) return;
    const p = parallax.current;
    const size = () => {
      const b = node.getBoundingClientRect();
      p.w = b.width;
      p.h = b.height;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(node);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const b = node.getBoundingClientRect();
      p.tx = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1));
      p.ty = Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1));
    };
    const leave = () => {
      p.tx = 0;
      p.ty = 0;
    };
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerleave", leave);
    return () => {
      ro.disconnect();
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
      Object.assign(p, { tx: 0, ty: 0, x: 0, y: 0 });
      for (const el of Object.values(layers.current)) if (el) el.style.transform = "";
    };
  }, [parallaxOn]);

  useEffect(() => { walker.current = null; }, [fmt, walk]);

  useEffect(() => {
    if (!fmt || !near) return;
    const c = cfg(fmt);
    if (walk && !walker.current) walker.current = createWalker(fmt);
    const stepWalk = (T: number, still: boolean) =>
      walker.current?.step(walkEls.current, {
        clock: T,
        t: T % LOOP,
        water: Math.floor(T / LOOP) % REWARD_EVERY === 0 && phase !== "night" ? TIMES.water : -1,
        night: phase === "night",
        tired: asleep,
        still,
        bell: [c.bell[0], c.bell[1]],
        lamp: [c.lamp[0], c.lamp[1]],
      });
    if (reduced) {
      apply(c, els.current, 0, 0, asleep, phase === "night", lively ? live.current : undefined, walk, fmt === "mobile");
      if (walk) stepWalk(0, true);
      return;
    }
    // Drawn at 24 fps, and not at all off screen: every moving part carries the paper filter,
    // which the browser re-renders each time it moves, so 60 fps kept phones busy (and warm).
    let raf = 0;
    let last: number | null = null;
    if (!visible) return;
    let nextDraw = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = last == null ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      clock.current += dt;
      // The parallax eases every frame while it's moving (a transform only, so it's cheap); the
      // drawing itself stays at 24 fps.
      const p = parallax.current;
      if (fmt === "desktop" && (Math.abs(p.tx - p.x) > 1e-4 || Math.abs(p.ty - p.y) > 1e-4)) {
        const k = 1 - Math.exp(-dt / EASE_TAU);
        p.x += (p.tx - p.x) * k;
        p.y += (p.ty - p.y) * k;
        const scale = Math.max(p.w / (c.W - 2 * OVERSCAN), p.h / (c.H - OVERSCAN)); // artboard px -> screen px (slice)
        for (const [name, d] of Object.entries(DEPTH)) {
          const el = layers.current[name as LayerName];
          if (el) el.style.transform = `translate3d(${(-p.x * d * scale).toFixed(2)}px,${(-p.y * d * 0.5 * scale).toFixed(2)}px,0)`;
        }
      }
      // Carry the fractional frame so 60 Hz screens do not round 24 fps down to 20.
      if (now + 0.1 < nextDraw) return;
      if (!nextDraw || now - nextDraw >= FRAME_MS) nextDraw = now;
      nextDraw += FRAME_MS;
      const T = clock.current;
      live.current.clock = T;
      apply(c, els.current, T % LOOP, Math.floor(T / LOOP), asleep, phase === "night", lively ? live.current : undefined, walk, fmt === "mobile");
      if (walk) stepWalk(T, false);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fmt, near, reduced, asleep, phase, lively, walk, visible]);

  // PROTOTYPE (walk): a new walker for each format; she keeps to the part of the street on screen,
  // looks where the pointer is, and answers taps (on her: a purr; on the pavement: she comes)
  useEffect(() => {
    const svg = nearSvg.current;
    if (!walk || !svg || !fmt) return;
    const toArt = (cx: number, cy: number) => {
      const m = svg.getScreenCTM();
      if (!m) return null;
      const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
      return [p.x, p.y] as const;
    };
    const fit = () => {
      const b = svg.getBoundingClientRect();
      const a = toArt(b.left, b.top),
        z = toArt(b.right, b.bottom);
      if (a && z) walker.current?.bounds(a[0], z[0]);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(svg);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = toArt(e.clientX, e.clientY);
      if (p) walker.current?.lookAt(p[0], p[1]);
    };
    window.addEventListener("pointermove", move);
    return () => {
      ro.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, [walk, fmt, near]);
  const walkTap = (e: React.PointerEvent) => {
    const m = nearSvg.current?.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    walker.current?.lookAt(p.x, p.y);
    if (!reduced) walker.current?.tap(p.x, p.y);
  };

  // she looks at the mouse while it moves, or where a finger taps, for a couple of seconds
  useEffect(() => {
    if (!lively || reduced || walk) return;
    const look = (e: PointerEvent) => {
      const eyes = els.current.eyes;
      if (!eyes) return;
      const b = eyes.getBoundingClientRect();
      if (!b.width) return;
      const [tx, ty] = toward(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2), 140);
      Object.assign(live.current, { tx, ty, until: live.current.clock + 2.5 });
    };
    const move = (e: PointerEvent) => e.pointerType === "mouse" && look(e);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", look);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", look);
    };
  }, [lively, reduced, walk]);
  const pet = () => {
    if (live.current.clock - live.current.purr > PURR * 0.7) live.current.purr = live.current.clock;
  };
  const night = phase === "night";
  const lit = LIT[phase];

  const c = fmt ? cfg(fmt) : null;
  const er = c ? c.eyeRad + 1 : 0;
  const layerHref = (layer: string) => (fmt ? plate(fmt, layer) : "");
  // the art the balcony glass and the fanlight are cut from, for the lit windows (see the glow layer)
  const glassHref = layerHref(fmt === "desktop" ? "3-street" : "1-sky");
  // the fanlight glass, inside its green arch (cut 7% in, so the frame keeps the night tint)
  const fr = c ? c.fan[2] * 0.93 : 0;
  const fanPath = c ? `M${c.fan[0] - fr} ${c.fan[1]} A${fr} ${fr} 0 0 1 ${c.fan[0] + fr} ${c.fan[1]} Z` : "";

  // Every layer shares one view of the artboard, so they stay in register.
  const svgProps = c && {
    viewBox: fmt === "desktop" ? `${OVERSCAN} ${OVERSCAN / 2} ${c.W - 2 * OVERSCAN} ${c.H - OVERSCAN}` : `0 0 ${c.W} ${c.H}`,
    preserveAspectRatio: fill ? "xMidYMax slice" : "xMidYMid slice",
    className: `absolute inset-0 block size-full${parallaxOn ? " will-change-transform" : ""}`,
  };
  const lid = (e: [number, number]) => ({ x: e[0] - er, y: e[1] - er, s: er * 2 });
  const img = (k: string, s: Sprite) => (
    <g ref={r(k)}>
      <image href={s.href} x={s.x} y={s.y} width={s.w} height={s.h} />
    </g>
  );
  const shutter = (k: "leafL" | "leafR", s: Sprite) => (
    <g ref={r(k)}>
      <image href={s.href} x={s.x} y={s.y} width={s.w} height={s.h} />
      <rect ref={r(`${k}d`)} x={s.x} y={s.y} width={s.w} height={s.h} fill="#1c140c" opacity="0" />
    </g>
  );
  const pigeon = (k: string, body: string, head: string, wing: string) => (
    <g ref={r(k)} transform="translate(-300,-300)">
      <polygon points="-8,-1 -15,-3 -15,2 -8,1.5" fill="#77737b" />
      <ellipse cx="0" cy="0" rx="9" ry="4.5" fill={body} />
      <circle cx="8" cy="-2.5" r="3.2" fill={head} />
      <polygon points="11,-3 14,-2.2 11,-1.4" fill="#d8a23a" />
      <g ref={r(`${k}w`)}>
        <path d="M-4 -1 L4 -1 L-3 -14 Z" fill={wing} />
      </g>
    </g>
  );
  const butterfly = (k: string, fill: string) => (
    <g ref={r(k)} transform="translate(-300,-300)">
      <g transform={`scale(${c?.bfS ?? 1})`}>
        <g ref={r(`${k}w`)}>
          <path d={WING} fill={fill} />
        </g>
        <rect x="-0.8" y="-4" width="1.6" height="8" fill="#5e5139" />
      </g>
    </g>
  );

  /** PROTOTYPE (walk): the planters covered with the wall above them and a plain stretch of pavement. */
  const planterPatches = (href: string) => {
    if (!walk || !c || !fmt) return null;
    const P = PLANTERS[fmt],
      h = P.ledge - P.top;
    return P.cuts.map(([l, r0, stone]) => {
      const w = r0 - l;
      return (
        <Fragment key={l}>
          <svg x={l} y={P.top} width={w} height={h} viewBox={`${l} ${P.top - h} ${w} ${h}`} preserveAspectRatio="none">
            <image href={href} x="0" y="0" width={c.W} height={c.H} />
          </svg>
          <svg x={l} y={P.ledge} width={w} height={P.bottom - P.ledge} viewBox={`${stone} ${P.ledge} ${w} ${P.bottom - P.ledge}`} preserveAspectRatio="none">
            <image href={href} x="0" y="0" width={c.W} height={c.H} />
          </svg>
        </Fragment>
      );
    });
  };
  const W_ = walkEls.current;
  const walkDir = fmt === "mobile" ? "phone" : "desktop";

  return (
    <div
      ref={wrap}
      aria-hidden="true"
      className={`${fill ? `absolute inset-0 ${walk ? "[mask-image:linear-gradient(to_bottom,transparent,black_9%,black_93%,transparent)]" : "[mask-image:linear-gradient(to_bottom,transparent,black_9%,black_80%,transparent)]"}` : "relative aspect-square w-full md:aspect-[1920/720] [mask-image:linear-gradient(to_bottom,transparent,black_9%)]"} overflow-hidden bg-bg ${className}`}
    >
      {c && near && (
        <Fragment key={fmt}>
          <svg ref={layerRef("sky")} {...svgProps}>
            <defs>
              <filter id={`${uid}-paper`} x="-15%" y="-15%" width="130%" height="140%">
                <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={4} result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale={1.6} xChannelSelector="R" yChannelSelector="G" result="d" />
                <feColorMatrix in="d" type="matrix" values="0 0 0 0 0.18  0 0 0 0 0.15  0 0 0 0 0.09  0 0 0 0.3 0" result="sa" />
                <feGaussianBlur in="sa" stdDeviation={1.3} result="sb" />
                <feOffset in="sb" dx={1.5} dy={2.2} result="so" />
                <feTurbulence type="fractalNoise" baseFrequency="1.7" numOctaves={1} seed={9} result="g" />
                <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.18  0 0 0 0 0.14  0 0 0 0 0.08  -0.7 0 0 0 0.42" result="g2" />
                <feComposite in="g2" in2="d" operator="in" result="g3" />
                <feMerge>
                  <feMergeNode in="so" />
                  <feMergeNode in="d" />
                  <feMergeNode in="g3" />
                </feMerge>
              </filter>
              <filter id={`${uid}-dist`} x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves={1} seed={2} result="g" />
                <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.12  0 0 0 0 0.08  -0.6 0 0 0 0.36" result="g2" />
                <feComposite in="g2" in2="SourceGraphic" operator="in" result="g3" />
                <feMerge>
                  <feMergeNode in="SourceGraphic" />
                  <feMergeNode in="g3" />
                </feMerge>
              </filter>
              <clipPath id={`${uid}-win`}>
                <rect x="0" y="0" width="76" height="119" />
              </clipPath>
              <clipPath id={`${uid}-eyeL`}>
                <circle cx={c.eyeL[0]} cy={c.eyeL[1]} r={er} />
              </clipPath>
              <clipPath id={`${uid}-eyeR`}>
                <circle cx={c.eyeR[0]} cy={c.eyeR[1]} r={er} />
              </clipPath>
            </defs>

            {/* desktop: the sky layer of the re-cut; phones: the whole plate in one image (nothing moves there) */}
            <image href={layerHref("1-sky")} x="0" y="0" width={c.W} height={c.H} />
            {fmt === "mobile" && planterPatches(layerHref("1-sky"))}

            <g
              transform={`translate(${phase === "dawn" || phase === "dusk" ? c.lowSun.join(",") : `${c.sun[0]},${c.sun[1]}`}) scale(${c.sun[2]})`}
              style={night ? { display: "none" } : undefined}
            >
              <g ref={r("sunRays")}>
                <image href={art("sun")} x={-SUN_W / 2} y={(-SUN_W * RATIO.sun) / 2} width={SUN_W} height={SUN_W * RATIO.sun} />
              </g>
              <g ref={r("sunCore")}>
                <image href={art("sun-core")} x={(-SUN_W * RATIO.sunCore) / 2} y={(-SUN_W * RATIO.sunCore) / 2} width={SUN_W * RATIO.sunCore} height={SUN_W * RATIO.sunCore} />
              </g>
            </g>

            {c.clouds.map((k, i) => {
              const n = (i % 3) + 1;
              const h = CLOUD_W * RATIO[`cloud${n}` as "cloud1"];
              return (
                <g key={i} ref={r(`cloud${i}`)} transform={`translate(${k[0]},${k[1]}) scale(${k[2]})`}>
                  <image href={art(`cloud-${n}`)} x={-CLOUD_W / 2} y={-h} width={CLOUD_W} height={h} />
                </g>
              );
            })}
          </svg>
          <svg ref={layerRef("far")} {...svgProps}>
            {fmt === "desktop" && <image href={layerHref("2-far")} x="0" y="0" width={c.W} height={c.H} />}
            <g transform={`translate(${c.bell[0]},${c.bell[1]}) scale(${c.bell[2]})`} filter={url("dist")}>
              <rect x="-6" y="-2" width="12" height="2.5" fill="#7d5a45" />
              <g ref={r("bell")}>
                <path d="M-1 0 L1 0 L1 1.5 C4 2 4.5 5 4.6 8 C4.8 10 6 11 6.5 12 L-6.5 12 C-6 11 -4.8 10 -4.6 8 C-4.5 5 -4 2 -1 1.5 Z" fill="#8f6247" />
                <circle cx="0" cy="12.6" r="1.4" fill="#6d4a36" />
              </g>
            </g>
          </svg>
          <svg ref={layerRef("bunting")} {...svgProps} style={walk ? { display: "none" } : undefined}>
            <g filter={url("paper")}>
              {c.swags.map((_, i) => (
                <path key={`s${i}`} ref={r(`str${i}`)} d="" fill="none" stroke="#3b3024" strokeWidth={c.strW} />
              ))}
            </g>
            {c.flags.map((f) => {
              const n = (f.i % 5) + 1;
              const h = c.fw * RATIO[`flag${n - 1}` as "flag0"];
              // the string runs through the folded hem at the top
              return (
                <g key={`f${f.i}`} ref={r(`flag${f.i}`)} transform="translate(-100,-100)">
                  <image href={art(`flag-${n}`)} x={-c.fw / 2} y={-0.07 * h} width={c.fw} height={h} />
                </g>
              );
            })}
          </svg>
          <svg ref={layerRef("pigeons")} {...svgProps}>
            <g filter={url("paper")}>
              {pigeon("pig1", "#8e8a92", "#7d7982", "#a8a4ac")}
              {pigeon("pig2", "#9a96a0", "#87838c", "#b3afb6")}
            </g>
          </svg>
          <svg ref={layerRef("street")} {...svgProps}>
            {fmt === "desktop" && <image href={layerHref("3-street")} x="0" y="0" width={c.W} height={c.H} />}
            {fmt === "desktop" && planterPatches(layerHref("3-street"))}

            <g ref={r("winIn")} transform={`translate(${c.win[0]},${c.win[1]}) scale(${c.win[2]},${c.win[3]})`} style={{ display: "none" }}>
              <rect x="0" y="0" width="76" height="119" fill="#33251a" />
              <rect x="6" y="10" width="64" height="109" fill="#3d2d20" />
              {/* she stands back in the room, her face clear of the geraniums; the window frames her */}
              <g clipPath={url("win")}>
                <g ref={r("nanna")}>
                  <image href={art("neighbour")} x={NANNA.x} y={NANNA.y} width={NANNA.w} height={NANNA.h} />
                </g>
              </g>
              <path d="M0 0H76V8Q72 13 68 8Q64 13 60 8Q56 13 52 8Q48 13 44 8Q40 13 36 8Q32 13 28 8Q24 13 20 8Q16 13 12 8Q8 13 4 8Q2 11 0 8Z" fill="#efe2c6" />
            </g>

            {shutter("leafL", c.leafL)}
            {shutter("leafR", c.leafR)}
            <image href={c.pot.href} x={c.pot.x} y={c.pot.y} width={c.pot.w} height={c.pot.h} />

            <g transform={`translate(${c.win[0]},${c.win[1]}) scale(${c.win[2]},${c.win[3]})`}>
              <g ref={r("canArm")} opacity="0">
                <g ref={r("can")}>
                  <image href={art("neighbour-can")} x={CAN.x} y={CAN.y} width={CAN.w} height={CAN.h} />
                </g>
              </g>
              <g ref={r("drops")} opacity="0">
                {["d1", "d2", "d3", "d4", "d5"].map((k) => (
                  <ellipse key={k} ref={r(k)} cx="0" cy="0" rx="0.9" ry="1.8" fill="#8cc3d8" />
                ))}
              </g>
            </g>

            <g ref={r("lamp")} opacity="0">
              <circle cx={c.lamp[0]} cy={c.lamp[1]} r={44 * c.lamp[2]} fill="#ffd66b" opacity="0.14" />
              <circle cx={c.lamp[0]} cy={c.lamp[1]} r={24 * c.lamp[2]} fill="#ffd66b" opacity="0.22" />
              <polygon points={c.glass} fill="#ffc94a" style={{ mixBlendMode: "multiply" }} />
            </g>
          </svg>
          <svg
            ref={(n) => {
              layers.current.near = n;
              nearSvg.current = n;
            }}
            {...svgProps}
          >
            {fmt === "desktop" && <image href={layerHref("4-near")} x="0" y="0" width={c.W} height={c.H} />}
            <g filter={url("paper")} style={night ? { display: "none" } : undefined}>
              {butterfly("bf1", "#f3d36b")}

              {butterfly("bf2", "#f6efe0")}
            </g>
            {/* Daisy: her body, then the ears and the tip of her tail that move */}
            <g ref={r("daisyAll")} style={walk ? { display: "none" } : undefined}>
              <image href={c.daisy.href} x={c.daisy.x} y={c.daisy.y} width={c.daisy.w} height={c.daisy.h} />
              {/* eyes drawn over hers, so the pupils can move (slits by day, round in the dark) */}
              {lively && (
                <g ref={r("eyes")}>
                  {(["L", "R"] as const).map((s) => {
                    const e = s === "L" ? c.eyeL : c.eyeR,
                      rr = c.eyeRad;
                    return (
                      <g key={s} clipPath={url(`eye${s}`)}>
                        <circle cx={e[0]} cy={e[1]} r={er} fill="#e8dd84" />
                        <g ref={r(`pupil${s}`)}>
                          <ellipse cx={e[0]} cy={e[1]} rx={rr * PUPIL[phase]} ry={rr * 0.82} fill="#2e221b" />
                          <circle cx={e[0] + rr * 0.3} cy={e[1] - rr * 0.38} r={rr * 0.15} fill="#fbf6e6" />
                        </g>
                      </g>
                    );
                  })}
                </g>
              )}

              {img("earL", c.earL)}
              {img("earR", c.earR)}
              {img("tail", c.tail)}
              {(["L", "R"] as const).map((s) => {
                const l = lid(s === "L" ? c.eyeL : c.eyeR);
                return (
                  <g key={s} clipPath={url(`eye${s}`)}>
                    <rect ref={r(`lid${s}`)} x={l.x} y={l.y} width={l.s} height={l.s} fill={GEO.fur} transform="scale(1,0)" />
                    <rect ref={r(`lash${s}`)} x={l.x} y={l.y} width={l.s} height="2" fill="#3a2a1f" opacity="0" />
                  </g>
                );
              })}
            </g>
            {walk && (
              <>
                {/* PROTOTYPE (walk): the butterfly she stalks */}
                <g ref={(n) => { W_.fly = n; }} transform="translate(-300,-300)" filter={url("paper")}>
                  <g transform={`scale(${c.bfS})`}>
                    <g ref={(n) => { W_.flyWing = n; }}>
                      <path d={WING} fill="#f3d36b" />
                    </g>
                    <rect x="-0.8" y="-4" width="1.6" height="8" fill="#5e5139" />
                  </g>
                </g>
                {/* PROTOTYPE (walk): Daisy, one 256-unit cell of a sheet at a time, feet at her origin */}
                <g ref={(n) => { W_.root = n; }} transform={`translate(-999,-999)`}>
                  <ellipse ref={(n) => { W_.shadow = n; }} cx="0" cy="0" rx="53" ry="5" fill="#2e2618" opacity="0.17" />
                  {SHEET_NAMES.map((n: Sheet) => {
                    const { cols, rows } = SHEETS[n];
                    return (
                      <svg
                        key={n}
                        ref={(el) => { W_.cells[n] = el; }}
                        x="-128"
                        y="-224"
                        width="256"
                        height="256"
                        viewBox="0 0 256 256"
                        style={{ display: "none", overflow: "hidden" }}
                      >
                        <image href={asset(`/media/scene/walk/${walkDir}/${n}.webp`)} x="0" y="0" width={cols * 256} height={rows * 256} />
                      </svg>
                    );
                  })}
                  <g ref={(n) => { W_.eyes = n; }} style={{ display: "none" }}>
                    {[0, 1].map((k) => (
                      <g key={k}>
                        <circle ref={(n) => { W_.scleras[k] = n; }} cx="0" cy="0" r="10" fill="#f8e995" />
                        <ellipse ref={(n) => { W_.pupils[k] = n; }} cx="0" cy="0" rx="3.1" ry="8" fill="#2e2119" />
                        <g ref={(n) => { W_.lids[k] = n; }} style={{ display: "none" }}>
                          <ellipse cx="0" cy="0" rx="13" ry="14" fill="#887264" />
                          <path d="M-10 0 Q0 8 10 0" fill="none" stroke="#38281f" strokeWidth="4" strokeLinecap="round" />
                        </g>
                      </g>
                    ))}
                  </g>
                  <g filter={url("paper")}>
                    {[0, 1, 2].map((k) => (
                      <path
                        key={k}
                        ref={(n) => { W_.hearts[k] = n; }}
                        d="M0 9L-10 -1C-16 -10 -4 -16 0 -7C4 -16 16 -10 10 -1Z"
                        fill="#b3372b"
                        opacity="0"
                      />
                    ))}
                  </g>
                </g>
                {/* tap the pavement to call her, or tap her to make her purr */}
                <rect
                  x="0"
                  y={fmt === "mobile" ? 700 : 400}
                  width={c.W}
                  height={fmt === "mobile" ? 380 : 320}
                  fill="transparent"
                  style={{ cursor: "pointer", pointerEvents: "all" }}
                  onPointerDown={walkTap}
                />
              </>
            )}
            {lively && !walk && (
              <>
                <g filter={url("paper")}>
                  {Array.from({ length: HEARTS }, (_, j) => (
                    <path key={j} ref={r(`heart${j}`)} d={HEART} fill="#d9604f" opacity="0" />
                  ))}
                </g>
                {/* pet her: a tap or a click on Daisy, or the doorstep around her (she is small on phones) */}
                <rect
                  x={c.daisy.x - c.daisy.w * 0.2}
                  y={c.daisy.y - c.daisy.h * 0.7}
                  width={c.daisy.w * 1.4}
                  height={c.daisy.h * 1.7}

                  fill="transparent"
                  style={{ cursor: "pointer", pointerEvents: "all" }}
                  onPointerDown={pet}
                />
              </>
            )}
          </svg>
          {phase !== "day" && (
            <div className="pointer-events-none absolute inset-0 mix-blend-multiply" style={{ background: phase === "night" ? NIGHT[fmt ?? "desktop"] : TINT[phase] }}
 />
          )}
          {/* above the dark: the moon and stars, which give their own light */}
          {night && (
            <svg ref={layerRef("nightsky")} {...svgProps} style={{ pointerEvents: "none" }}>
              {night && (
                <g filter={fmt === "mobile" ? undefined : url("paper")}>
                  <g filter={fmt === "mobile" ? url("paper") : undefined}>
                  {/* the moon rides lower than the sun, so the phone crop shows it */}
                  <circle cx={c.lowSun[0]} cy={c.lowSun[1] - 70} r={30 * c.sun[2]} fill="#f6eed6" />
                  <circle
                    cx={c.lowSun[0] + 11 * c.sun[2]}
                    cy={c.lowSun[1] - 70 - 6 * c.sun[2]}
                    r={25 * c.sun[2]}
                    fill="#d9cfb2"
                    opacity="0.35"
                  />
                  </g>
                  {c.stars.map(([x, y, s], i) => (
                    <path
                      key={i}
                      ref={r(`star${i}`)}
                      opacity={fmt === "mobile" ? 0.46 + (i % 5) * 0.1 : undefined}
                      transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(s * c.sun[2]).toFixed(2)})`}
                      d="M0 -6 L1.4 -1.4 L6 0 L1.4 1.4 L0 6 L-1.4 1.4 L-6 0 L-1.4 -1.4 Z"
                      fill="#f6eed6"
                    />
                  ))}
                </g>
              )}
            </svg>
          )}
          {phase !== "day" && (
            <svg ref={layerRef("glow")} {...svgProps} style={{ pointerEvents: "none" }}>
              {/* The windows are the street's own art, not shapes drawn over it: the glass is cut out of the
                  plate above the tint and warmed with multiply, so each pane keeps its bars and paper grain
                  as by day; a soft blur spills a little light onto the frames. At night the unlit glass is
                  the same art, darkened. */}
              <defs>
                <clipPath id={`${uid}-litglass`}>
                  {c.panes.map(([x, y, w, h], i) => (lit.dark.includes(i) ? null : <rect key={i} x={x} y={y} width={w} height={h} />))}
                  <path d={fanPath} />
                </clipPath>
                <clipPath id={`${uid}-darkglass`}>
                  {c.panes.map(([x, y, w, h], i) => (lit.dark.includes(i) ? <rect key={i} x={x} y={y} width={w} height={h} /> : null))}
                </clipPath>
                <filter id={`${uid}-spill`} x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="5" />
                </filter>
                <radialGradient id={`${uid}-panelight`} cx="0.5" cy="0.6" r="0.7">
                  <stop offset="0" stopColor="#fff1c4" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#fff1c4" stopOpacity="0" />
                </radialGradient>
              </defs>
              {night && lit.dark.length > 0 && (
                <g clipPath={url("darkglass")}>
                  <image href={glassHref} x="0" y="0" width={c.W} height={c.H} />
                  <rect x="0" y="0" width={c.W} height={c.H} fill="#4b5286" style={{ mixBlendMode: "multiply" }} />
                </g>
              )}
              <g opacity={lit.glow}>
                <g filter={url("spill")} opacity="0.3">
                  {c.panes.map(([x, y, w, h], i) => (lit.dark.includes(i) ? null : <rect key={i} x={x - 2} y={y - 2} width={w + 4} height={h + 4} fill="#ffb347" />))}
                  <path d={fanPath} fill="#ffb347" />
                </g>
                <g clipPath={url("litglass")}>
                  <image href={glassHref} x="0" y="0" width={c.W} height={c.H} />
                  <rect x="0" y="0" width={c.W} height={c.H} fill="#ffcf7e" style={{ mixBlendMode: "multiply" }} />
                  {c.panes.map(([x, y, w, h], i) =>
                    lit.dark.includes(i) ? null : (
                      <rect key={i} x={x} y={y} width={w} height={h} fill={url("panelight")} style={{ mixBlendMode: "screen" }} />
                    ),
                  )}
                </g>
              </g>
              <g style={{ mixBlendMode: "screen" }}>
                {night && (
                  <>
                    <defs>
                      <radialGradient id={`${uid}-lampglow`}>
                        <stop offset="0" stopColor="#ffd66b" stopOpacity="0.85" />
                        <stop offset="0.35" stopColor="#ffc94a" stopOpacity="0.35" />
                        <stop offset="1" stopColor="#ffc94a" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <circle cx={c.lamp[0]} cy={c.lamp[1]} r={70 * c.lamp[2]} fill={url("lampglow")} />
                  </>
                )}
              </g>
            </svg>
          )}
        </Fragment>
      )}
    </div>
  );
}
