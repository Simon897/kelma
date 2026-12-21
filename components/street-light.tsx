/**
 * The light that falls on the home page's street (live since 2026-12-21). By day the balconies, sills, cornices and the
 * steps between the houses cast shadows that turn and lengthen with Malta's sun; after dark the lantern,
 * the fanlight and the lit balconies lay light on the wall and the pavement, and the windows go out one
 * by one.
 * Flat stepped shapes with crisp edges, like layered card: no new art. Coordinates are the artboard's,
 * measured off the plates in public/media/scene/.
 */
export type StreetLight = { /** Malta's hour, 0 to 24 */ hour: number; sunrise: number; sunset: number };
type Fmt = "desktop" | "mobile";
type Pt = [number, number];
type Box = [x0: number, y0: number, x1: number, y1: number];

type Plan = {
  /** One unit of depth, so phones' bigger houses cast bigger shadows. */
  k: number;
  balconies: { roof: Box; body: Box; ledge: Box; corbels: number[]; foot: number }[];
  /** Window sills, cornices and the niche's shelf: thin things that stick out a little. */
  ledges: { box: Box; depth: number }[];
  /** Where a house stands forward of its neighbour: x, top, and the side the neighbour is on. */
  steps: { x: number; top: number; side: 1 | -1 }[];
  base: number;
  /** The pavement, back edge to front edge, and the door's middle. */
  ground: [number, number];
  door: number;
};

const PLAN: Record<Fmt, Plan> = {
  desktop: {
    k: 1,
    balconies: [
      { roof: [17, 243, 222, 262], body: [27, 262, 213, 371], ledge: [18, 371, 222, 383], corbels: [55, 121, 186], foot: 411 },
      { roof: [529, 226, 715, 245], body: [539, 245, 705, 358], ledge: [529, 358, 715, 371], corbels: [563, 622, 681], foot: 398 },
      { roof: [843, 157, 1077, 176], body: [853, 176, 1068, 303], ledge: [843, 303, 1077, 317], corbels: [883, 960, 1038], foot: 347 },
      { roof: [1204, 216, 1392, 235], body: [1213, 235, 1381, 352], ledge: [1204, 352, 1392, 365], corbels: [1238, 1298, 1357], foot: 391 },
      { roof: [1697, 239, 1904, 257], body: [1707, 257, 1894, 367], ledge: [1697, 367, 1904, 379], corbels: [1735, 1801, 1868], foot: 407 },
    ],
    ledges: [
      { box: [62, 573, 179, 585], depth: 16 },
      { box: [568, 571, 674, 584], depth: 16 },
      { box: [1243, 571, 1352, 584], depth: 16 },
      { box: [1742, 574, 1859, 587], depth: 16 },
      { box: [0, 218, 347, 235], depth: 14 },
      { box: [347, 187, 742, 203], depth: 14 },
      { box: [1178, 160, 1573, 177], depth: 14 },
      { box: [1573, 209, 1920, 226], depth: 14 },
      { box: [736, 317, 1183, 330], depth: 12 },
      { box: [768, 249, 827, 272], depth: 14 },
    ],
    steps: [
      { x: 347, top: 203, side: -1 },
      { x: 742, top: 160, side: -1 },
      { x: 1178, top: 160, side: 1 },
      { x: 1573, top: 177, side: 1 },
    ],
    base: 645,
    ground: [646, 695],
    door: 960,
  },
  mobile: {
    k: 1.2,
    balconies: [
      { roof: [31, 497, 250, 520], body: [43, 520, 238, 654], ledge: [31, 654, 250, 668], corbels: [72, 141, 211], foot: 699 },
      { roof: [402, 416, 678, 438], body: [414, 438, 666, 589], ledge: [402, 589, 678, 604], corbels: [450, 540, 633], foot: 640 },
      { roof: [828, 486, 1049, 508], body: [840, 508, 1038, 645], ledge: [828, 645, 1049, 662], corbels: [868, 939, 1009], foot: 692 },
    ],
    ledges: [
      { box: [77, 904, 202, 920], depth: 16 },
      { box: [874, 904, 1001, 920], depth: 16 },
      { box: [0, 452, 282, 471], depth: 14 },
      { box: [205, 382, 803, 404], depth: 14 },
      { box: [798, 419, 1080, 439], depth: 14 },
      { box: [276, 603, 804, 619], depth: 12 },
      { box: [314, 524, 381, 552], depth: 14 },
    ],
    steps: [
      { x: 282, top: 404, side: -1 },
      { x: 798, top: 404, side: 1 },
    ],
    base: 990,
    ground: [993, 1050],
    door: 540,
  },
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** The day so far: 0 at sunrise, 1 at sunset (beyond either, the sun is down). */
const dayPart = (l: StreetLight) => (l.hour - l.sunrise) / (l.sunset - l.sunrise);

/** 0 to 1 as x goes from 0 to 1, easing in and out. */
const ramp = (x: number) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
/**
 * How much of dawn, dusk and night there is (0 to 1 each), so the street's colours fade into one another
 * over half an hour instead of jumping when the phase changes (phaseAt in lib/street-time.ts: dusk begins
 * 45 minutes before sunset, night half an hour after it; dawn is the mirror image). Night only shows
 * while the phase is night, so its stars and lamplight fade in after it begins and out before it ends.
 * `glow` is how brightly the windows are lit, `sun` how clearly the sun still shows.
 */
export function skyMix({ hour, sunrise, sunset }: StreetLight) {
  const morning = hour < 12;
  // hours from the nearer end of the day; the light of an evening read backwards is a morning's
  const h = morning ? sunrise - hour : hour - sunset;
  const low = ramp((h + 0.75) / 0.5) * (1 - ramp((h - 0.5) / 0.5)),
    night = ramp((h - 0.5) / 0.5);
  return {
    dawn: morning ? low : 0,
    dusk: morning ? 0 : low,
    night,
    glow: 0.9 * night + (morning ? 0.35 : 0.55) * low,
    sun: 1 - ramp(h / 0.5),
  };
}

/** Where the sun hangs: up over the left-hand roofs, high at noon, down over the right-hand ones. */
export function sunSpot(l: StreetLight, fmt: Fmt): Pt {
  const p = clamp(dayPart(l), 0, 1),
    up = Math.sin(Math.PI * p);
  return fmt === "desktop" ? [250 + 1410 * p, 165 - 130 * up] : [330 + 560 * p, 318 - 200 * up];
}

/**
 * Which way shadows fall for each unit something sticks out (x, y), and how dark they are. Long and
 * sideways when the sun is low; straight down at noon, further down in summer, when it is higher.
 */
function fall(l: StreetLight) {
  const p = dayPart(l);
  if (p <= 0 || p >= 1) return null;
  const up = Math.sin(Math.PI * p),
    summer = clamp((l.sunset - l.sunrise - 9.6) / 4.8, 0, 1);
  return { x: 1.25 * Math.cos(Math.PI * p), y: 0.28 + (0.62 + 0.5 * summer) * up, dark: Math.min(1, p * 25, (1 - p) * 25) };
}

const poly = (pts: Pt[]) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
const rect = ([a, b, c, d]: Box) => `M${a} ${b}H${c}V${d}H${a}Z`;
/** A box standing out from the wall and its shadow, as one outline: the box swept along (dx, dy), dy > 0. */
function sweep([a, b, c, d]: Box, dx: number, dy: number) {
  return poly(
    dx >= 0
      ? [[a, b], [c, b], [c + dx, b + dy], [c + dx, d + dy], [a + dx, d + dy], [a, d]]
      : [[a, b], [c, b], [c, d], [c + dx, d + dy], [a + dx, d + dy], [a + dx, b + dy]],
  );
}

/** The shadows on the walls, for the layer between the street and the pavement. */
export function Shade({ light, fmt, lamp, id }: { light: StreetLight; fmt: Fmt; lamp: [number, number, number]; id: string }) {
  const f = fall(light);
  if (!f) return null;
  const P = PLAN[fmt],
    k = P.k;
  const out = (b: Box, depth: number) => sweep(b, f.x * depth * k, f.y * depth * k);
  const walls = [
    ...P.balconies.flatMap((b) => [
      out(b.roof, 62),
      out(b.body, 52),
      out(b.ledge, 60),
      ...b.corbels.map((x) => out([x - 9 * k, b.ledge[3], x + 9 * k, b.foot], 26)),
    ]),
    ...P.ledges.map((s) => out(s.box, s.depth)),
    ...P.steps
      .filter((s) => s.side * f.x > 0)
      .map((s) => poly([[s.x, s.top], [s.x + f.x * 30 * k, s.top + f.y * 30 * k], [s.x + f.x * 30 * k, P.base], [s.x, P.base]])),
  ].join("");
  // the lantern hangs clear of the wall, so its shadow stands apart from it
  const [lx, ly, s] = lamp;
  const at = (x: number, y: number): Pt => [lx + x * s + f.x * 30 * k, ly + y * s + f.y * 30 * k];
  const lantern =
    poly([at(0, -26), at(15, -14), at(10, 14), at(-10, 14), at(-15, -14)]) + poly([at(-1, -30), at(24, -34), at(24, -29), at(2, -24)]);
  // the balconies stand in front of the wall, and the ledges catch the sun, so no shadow falls on them
  const W = fmt === "desktop" ? 1920 : 1080,
    H = fmt === "desktop" ? 720 : 1080;
  const clear = rect([0, 0, W, H]) + P.balconies.map((b) => rect(b.roof) + rect(b.body) + rect(b.ledge)).join("") + P.ledges.map((s) => rect(s.box)).join("");
  return (
    <>
      <defs>
        <clipPath id={`${id}-wall`}>
          <path d={clear} clipRule="evenodd" />
        </clipPath>
      </defs>
      <g opacity={(0.62 * f.dark).toFixed(3)} fill="#b08f8d">
        <path d={walls} clipPath={`url(#${id}-wall)`} />
        <path d={lantern} />
        {/* under each balcony's roof */}
        <path
          d={P.balconies
            .map(({ roof, body }) => rect([body[0], roof[3], body[2], roof[3] + f.y * 11 * k]))
            .join("")}
        />
      </g>
    </>
  );
}

/** When each window goes dark (25 is one in the morning), balcony by balcony, left to right. */
const BED = [22.5, 23.25, 21.75, 23.75, 22.25, 24.5, 25.25, 24.75, 23, 22, 23.5, 24.25, 21.5, 24, 22.75];
/** Early risers' windows, and how long before sunrise they light up. */
const EARLY: Record<number, number> = { 1: 0.6, 4: 1.1, 7: 0.8, 10: 0.4, 13: 0.9 };
/** The windows that are dark at this hour; phones show the three middle houses. */
export function darkPanes(l: StreetLight, fmt: Fmt): number[] {
  const first = fmt === "desktop" ? 0 : 3,
    count = PLAN[fmt].balconies.length * 3;
  const dark: number[] = [];
  for (let i = 0; i < count; i++) {
    const n = i + first,
      h = l.hour < 12 ? l.hour + 24 : l.hour;
    const evening = h >= l.sunset - 0.5 + ((n * 7) % 15) * 0.07 && h < BED[n];
    const morning = EARLY[n] != null && l.hour >= l.sunrise - EARLY[n] && l.hour < l.sunrise + 0.75;
    if (!evening && !morning) dark.push(i);
  }
  return dark;
}

/** The fanlight's six panes, laid out on the pavement in front of the door. */
function fanOnGround(cx: number, top: number, rx: number, ry: number) {
  const at = (a: number, r: number): Pt => [cx + Math.cos(a) * rx * r, top + Math.sin(a) * ry * r];
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * i) / 6 + 0.05,
      z = (Math.PI * (i + 1)) / 6 - 0.05;
    d += poly([at(a, 0.2), ...Array.from({ length: 7 }, (_, j) => at(a + ((z - a) * j) / 6, 1)), at(z, 0.2)]);
  }
  return d;
}

/**
 * Lamplight, for a layer above the dark that brightens what is under it (color-dodge), so the stone keeps
 * its grain: a soft round of it on the wall by the lantern, and cut shapes on the pavement.
 */
export function Pools({ fmt, id, lamp, panes, dark }: { fmt: Fmt; id: string; lamp: [number, number, number]; panes: [number, number, number, number][]; dark: number[] }) {
  const P = PLAN[fmt],
    k = P.k,
    [g0, g1] = P.ground,
    gh = g1 - g0;
  const [lx, ly] = lamp;
  return (
    <g fill="#6e591c">
      <defs>
        <radialGradient id={`${id}-wash`} cx="0.5" cy="0.5" r="0.5" fy="0.36">
          <stop offset="0" stopColor="#8a7424" />
          <stop offset="0.35" stopColor="#7c6820" stopOpacity="0.72" />
          <stop offset="0.7" stopColor="#66581a" stopOpacity="0.25" />
          <stop offset="1" stopColor="#66581a" stopOpacity="0" />
        </radialGradient>
        {/* the wall it falls on, not the sky behind */}
        <clipPath id={`${id}-lampwall`}>
          <rect x="0" y={P.steps[P.steps.length > 2 ? 1 : 0].top - 14 * k} width="1920" height="1080" />
        </clipPath>
      </defs>
      <ellipse cx={lx} cy={ly + 80 * k} rx={205 * k} ry={270 * k} fill={`url(#${id}-wash)`} clipPath={`url(#${id}-lampwall)`} />
      {[1, 0.62].map((r) => (
        <ellipse key={r} cx={lx} cy={g0 + gh * 0.42} rx={150 * k * r} ry={gh * 0.42 * r} opacity="0.4" />
      ))}
      <path d={fanOnGround(P.door, g0 - 2, 165 * k, gh * 0.98)} opacity="0.75" />
      {/* a patch of light under each window still lit */}
      <g opacity="0.3">
        {panes.map(([x, , w], i) =>
          dark.includes(i) ? null : <path key={i} d={poly([[x + 2, g0 + 6], [x + w - 2, g0 + 6], [x + w + 5, g1 - 8], [x - 5, g1 - 8]])} />,
        )}
      </g>
    </g>
  );
}

/**
 * Daisy's shadow, read off where the walker put her: it lies away from the sun by day; at night away from
 * the lantern, short beneath it and longer as she leaves it.
 */
export function castShadow(el: SVGEllipseElement | null, daisy: SVGGElement | null, l: StreetLight, lampX: number, fmt: Fmt) {
  const m = daisy?.getAttribute("transform")?.match(/translate\(([-\d.]+),([-\d.]+)\)/);
  if (!el || !m) return;
  const x = Number(m[1]),
    y = Number(m[2]),
    k = PLAN[fmt].k,
    f = fall(l);
  const d = (x - lampX) / k;
  const reach = f ? f.x * 105 : clamp(d * 0.42, -150, 150);
  const dark = f ? 0.24 * f.dark : 0.34 * (1 - clamp(Math.abs(d) / 620, 0, 1));
  el.setAttribute("cx", (x + (reach * k) / 2).toFixed(1));
  el.setAttribute("cy", (y + 5 * k).toFixed(1));
  el.setAttribute("rx", ((46 + Math.abs(reach) / 2) * k).toFixed(1));
  el.setAttribute("ry", (7 * k).toFixed(1));
  el.setAttribute("opacity", dark.toFixed(3));
}
