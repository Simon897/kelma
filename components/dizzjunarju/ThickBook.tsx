import type { CSSProperties, ReactNode } from "react";

/**
 * The body of the Dizzjunarju's book: a thick old dictionary with cloth boards that stand out past the pages, a rounded
 * spine with gold lines, and a deep block of page edges. CSS 3D, so there is nothing to download before the book can open,
 * and the pages inside are the same HTML as in the open book.
 *
 * Closed, the book lies on the table and is seen from a corner. As it opens (`flat` 0 to 1) the reader comes to stand over
 * it, and its depth `T` turns into the slant of the page edges (`dx`, `dy`) that the open book is drawn with. So the last
 * frame of the opening is the open book, with no swap to see.
 *
 * The origin is the hinge at the top of the pages: the right page runs from 0 to W, and the table is below, at -T.
 */

const ink = (a: number) => `rgb(46 38 24 / ${a.toFixed(3)})`;
/** Rounded: the page is first drawn on the server, and the browser must come to the very same numbers. */
const n2 = (n: number) => Math.round(n * 100) / 100 || 0;
const px = (n: number) => `${n2(n)}px`;

/** How far the boards stand out past the pages, how thick they are, and the page edges seen when the book lies open. */
export interface Bulk {
  over: number;
  board: number;
  /** depth of the closed block of pages */
  T: number;
  /** the open book's page edges at most: beside the page, and under it */
  dx: number;
  dy: number;
  /** how much of the spine shows beside a single page, once it lies open */
  spine?: number;
}
export const BULK: Bulk = { over: 12, board: 9, T: 186, dx: 36, dy: 28 };
export const smallBulk = (W: number): Bulk => ({ over: 6, board: 6, T: Math.round(W * 0.35), dx: 12, dy: 14, spine: 6 });

const noise = (freq: string, matrix: string, w: number, h: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><filter id='n' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='3' seed='4' stitchTiles='stitch'/><feColorMatrix values='${matrix}'/></filter><rect width='${w}' height='${h}' filter='url(#n)'/></svg>`)}")`;
/** Hundreds of thin pages seen from the side: noise drawn out along the page. */
const LEAVES = "0.75 0 0 0 0.52  0.8 0 0 0 0.44  0.95 0 0 0 0.21  0 0 0 0 1";
const LEAVES_ACROSS = noise("0.003 0.55", LEAVES, 512, 256);
const LEAVES_DOWN = noise("0.55 0.003", LEAVES, 256, 512);
/** Book cloth: ink specks, so it works on any cover colour. */
const CLOTH = noise("0.7 0.9", "0 0 0 0 0.1  0 0 0 0 0.09  0 0 0 0 0.05  0.9 0 0 0 -0.26", 200, 200);
const GOLD = "color-mix(in srgb, var(--color-tile-present) 82%, var(--color-limestone-50))";

const at = (left: number, top: number, width: number, height: number): CSSProperties => ({ position: "absolute", left: n2(left), top: n2(top), width: n2(width), height: n2(height) });
/** Lays a flat piece so that its own x and y run along these directions, from this corner. */
const along = (x: number[], y: number[], from: number[]): CSSProperties => ({
  transformOrigin: "0 0",
  // the third direction only has to stand clear of the other two, or the browser draws nothing
  transform: `matrix3d(${[...x, 0, ...y, 0, x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0], 0, ...from, 1].map((n) => +n.toFixed(5)).join(",")})`,
});

/**
 * The block of pages under a page: its near edge and its outer edge, going down by (dx, dy, -T). `round`: how much the
 * outer edge curves in and the spine curves out, as in a closed book.
 */
export function PageBlock({ W, H, dx, dy, T = 0, round = 0 }: { W: number; H: number; dx: number; dy: number; T?: number; round?: number }) {
  const deep = Math.hypot(dx, dy, T);
  if (deep < 1) return null;
  const down = [dx / deep, dy / deep, -T / deep];
  const b = round;
  const w = W + b;
  return (
    <>
      <div
        aria-hidden
        style={{
          ...at(0, 0, deep, H),
          ...along(down, [0, 1, 0], [W - b * 0.6, 0, 0]),
          backgroundColor: "var(--color-limestone-200)", // until the paper is drawn
          backgroundImage: `linear-gradient(to right, ${ink(0.05)}, ${ink(0.12)} 60%, ${ink(0.34)}), ${LEAVES_DOWN}`,
        }}
      />
      <div
        aria-hidden
        style={{
          ...at(0, 0, w, deep),
          ...along([1, 0, 0], down, [-b, H, 0]),
          backgroundColor: "var(--color-limestone-200)",
          backgroundImage: `linear-gradient(to bottom, ${ink(0.02)}, ${ink(0)} 20%, ${ink(0.1)} 72%, ${ink(0.36)}), linear-gradient(to right, ${ink(0.3)}, ${ink(0)} 9%, ${ink(0)} 92%, ${ink(0.1)}), ${LEAVES_ACROSS}`,
          clipPath: b > 0.5 ? `path("M${n2(b)} 0H${n2(w)}Q${n2(w - b * 1.3)} ${n2(deep / 2)} ${n2(w)} ${n2(deep)}H${n2(b)}Q${n2(-b)} ${n2(deep / 2)} ${n2(b)} 0Z")` : undefined,
        }}
      />
    </>
  );
}

/** A cloth board seen from above. Light on its far edge only: the open book's two boards meet at the spine without a line. */
export const clothStyle = (color: string): CSSProperties => ({
  backgroundColor: color,
  backgroundImage: CLOTH,
  boxShadow: `inset 0 1px 0 rgb(248 242 226 / 0.2), inset 0 -2px 0 ${ink(0.35)}`,
});

/**
 * One half of the open book's boards, under a page: `side` 1 right, -1 left. `spine`: what shows past the hinge. As pages
 * move from one side to the other, the board slides under them (a transform, so that Google doesn't count it as a jump).
 */
export function OpenBoard({ W, H, over, dx, most, dy, side, color, spine = 0 }: { W: number; H: number; over: number; dx: number; /** dx at its most */ most: number; dy: number; side: 1 | -1; color: string; spine?: number }) {
  const w = W + most + over + spine;
  // the pages cover the hinge, so the end that slides over it doesn't show; a single page's spine does, so there the board shrinks
  const slid = spine ? 0 : side * (dx - most);
  return <div aria-hidden style={{ ...at(side > 0 ? -spine : -w, -over, spine ? w + dx - most : w, H + dy + 2 * over), ...clothStyle(color), borderRadius: side > 0 ? "0 3px 3px 0" : "3px 0 0 3px", transform: `translateX(${px(slid)})`, transition: "transform .3s, width .3s, height .3s" }} />;
}

/** The soft shadow the open book lies in: `left` and `right` are how far its boards reach from the hinge. */
export function OpenShadow({ H, over, left, right, dy }: { H: number; over: number; left: number; right: number; dy: number }) {
  return <div aria-hidden style={{ ...at(0, 4, left + right - 12, H + dy + over - 8), transform: `translateX(${px(6 - left)})`, transition: "transform .3s", boxShadow: `0 6px 14px ${ink(0.34)}, 0 14px 34px ${ink(0.2)}`, borderRadius: 4 }} />;
}

export interface Pose {
  /** 0 seen from a corner, 1 from straight above */
  flat: number;
  /** degrees the front board has swung: 0 closed, 180 lying open */
  swing: number;
  /** where the middle of the closed book shows, from the hinge, and its size there */
  x: number;
  y: number;
  scale: number;
  opacity?: number;
  /** the board, once it has swung over, fades: with one page at a time there is nowhere for it to lie */
  coverOpacity?: number;
}

const TILT = 53;
const SPIN = -34;
const SPINE_STRIPS = 20;

export function ThickBook({ W, H, bulk, pose, colors, title, name, cover, inside, page }: { W: number; H: number; bulk: Bulk; pose: Pose; colors: { book: string; board: string }; /** on the spine */ title: string; name: string; cover: ReactNode; /** what is on the back of the front board */ inside: ReactNode; /** the first page */ page: ReactNode }) {
  const { over, board } = bulk;
  const { flat, swing } = pose;
  const up = 1 - flat;
  const T = bulk.T * up;
  const dx = bulk.dx * flat;
  const dy = bulk.dy * flat;
  const thick = board * up;
  const spine = (bulk.spine ?? 0) * flat;
  const bw = W + over;
  const bh = H + 2 * over;
  const mix = (from: number, to: number) => from + (to - from) * flat;
  const rad = (swing * Math.PI) / 180;
  const deep = colors.board;
  const face: CSSProperties = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };

  // the spine: an arc from the back board round to the front one
  // its top edge goes over with the front board
  const top = thick * Math.cos(rad);
  const R = (T + thick + top) / 2;
  const bulge = bulk.T * 0.17 * up;
  const point = (i: number) => {
    const a = Math.PI * (1 - i / SPINE_STRIPS);
    return [-bulge * Math.sin(a), top - R + R * Math.cos(a)];
  };
  const strips = Array.from({ length: SPINE_STRIPS }, (_, i) => {
    const [x0, z0] = point(i);
    const [x1, z1] = point(i + 1);
    const l = Math.hypot(x1 - x0, z1 - z0);
    return { x0, z0, l, d: [(x1 - x0) / (l || 1), 0, (z1 - z0) / (l || 1)] };
  });
  const arc = strips.reduce((s, p) => s + p.l, 0);
  let run = 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 0,
        height: 0,
        transformStyle: "preserve-3d",
        transform: `translate(${px(mix(pose.x, W / 2))}, ${px(mix(pose.y, H / 2) + 0.085 * H * Math.sin(Math.PI * flat))}) scale(${mix(pose.scale, 1).toFixed(4)}) rotateX(${(TILT * up).toFixed(3)}deg) rotateZ(${(SPIN * up).toFixed(3)}deg) translate3d(${px(-W / 2)}, ${px(-H / 2)}, ${px(T / 2)})`,
      }}
    >
      {/* on the way, it dips a little to stay clear of the search box. On the table: a soft shadow all round, and a dark line where the book touches it */}
      <div aria-hidden style={{ ...at(-bulge * 0.6 + 6 * flat, 4 - over * up, bw + bulge * 0.6 + dx - 12 * flat, H + dy + over - 8 + (over + 4) * up), transform: `translateZ(${px(-T - thick - 0.5)})`, borderRadius: 4, background: ink(0.4 * up), boxShadow: `0 6px 14px ${ink(0.34)}, ${px(14 * up)} 14px 34px ${ink(0.2)}, ${px(30 * up)} ${px(24 * up)} 80px ${ink(0.24 * up)}` }} />

      {/* the back board: its top, and its near and outer edges */}
      <div aria-hidden style={{ ...at(-spine, -over, bw + dx + spine, bh + dy), ...clothStyle(deep), transform: `translateZ(${px(-T - 0.4)})`, borderRadius: "0 3px 3px 0" }} />
      {thick > 0.3 && (
        <>
          <div aria-hidden style={{ ...at(0, 0, bw + dx, thick), ...along([1, 0, 0], [0, 0, -1], [0, H + over + dy, -T]), background: `linear-gradient(${ink(0)}, ${ink(0.4)}), ${colors.book}` }} />
        </>
      )}

      <PageBlock W={W} H={H} dx={dx} dy={dy} T={T} round={bulge * 0.8} />

      {/* the first page, and the shadow of the board swinging over it */}
      <div style={{ ...at(0, 0, W, H), transform: "translateZ(0.2px)", visibility: swing > 0.5 ? "visible" : "hidden" }}>
        {page}
        <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: 3, background: `linear-gradient(to right, ${ink(0.5)}, ${ink(0.12)} 70%, ${ink(0.04)})`, opacity: n2(Math.max(0, Math.cos(rad / 2)) ** 1.4), pointerEvents: "none" }} />
      </div>

      {/* the spine, in strips; each shows its part of the lettering */}
      {up > 0.02 &&
        (bulk.spine || swing < 100) &&
        strips.map((s, i) => {
          const from = run;
          run += s.l;
          // lit from above: the light falls off as it turns under
          const t = (i + 0.5) / SPINE_STRIPS;
          const dark = 0.52 * (1 - t) ** 1.7;
          const shine = 0.16 * Math.exp(-(((t - 0.76) / 0.13) ** 2));
          return (
            <div key={i} aria-hidden style={{ ...at(0, 0, s.l + 0.7, bh), ...along(s.d, [0, 1, 0], [s.x0, -over, s.z0]), overflow: "hidden", background: colors.book }}>
              <div style={{ ...at(-from, 0, arc, bh), backgroundImage: CLOTH, opacity: n2(Math.min(1, Math.max(0, up * 5 - 1))) }}>
                {[0.045, 0.058, 0.071, 0.929, 0.942, 0.955].map((y, k) => (
                  <div key={k} style={{ position: "absolute", left: 0, right: 0, top: `${n2(y * 100)}%`, height: n2(Math.max(2, W * 0.0055)), background: GOLD }} />
                ))}
                <div style={{ position: "absolute", left: "50%", top: "50%", width: bh, transform: "translate(-50%, -50%) rotate(90deg)", display: "flex", justifyContent: "space-between", alignItems: "center", padding: `0 ${px(bh * 0.115)}`, fontFamily: "var(--font-sans)", fontWeight: 700, textTransform: "uppercase", lineHeight: 1, color: GOLD, whiteSpace: "nowrap" }}>
                  <span lang="mt" style={{ fontSize: n2(Math.min(bulk.T * 0.34, bh * 0.078)), letterSpacing: "0.04em" }}>
                    {title}
                  </span>
                  <span style={{ fontSize: n2(Math.min(bulk.T * 0.125, bh * 0.03)), letterSpacing: "0.06em" }}>{name}</span>
                </div>
              </div>
              <div style={{ position: "absolute", inset: 0, background: `linear-gradient(rgb(248 242 226 / ${shine.toFixed(3)}), rgb(248 242 226 / ${shine.toFixed(3)})), ${ink(dark)}` }} />
            </div>
          );
        })}

      {/* the bookmark, sewn in at the spine and hanging out over the near edge */}
      {up > 0.02 && (
        <div aria-hidden style={{ ...at(0, 0, bulk.T * 0.1, T * 0.86), ...along([1, 0, 0], [0.12, 0.34, -0.93], [W * 0.11, H + 1, -T * 0.16]), opacity: Math.min(1, up * 3), background: `linear-gradient(to right, ${ink(0.3)}, ${ink(0)} 25%, rgb(248 242 226 / 0.16) 50%, ${ink(0)} 75%, ${ink(0.3)}), var(--color-tile-correct)`, clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 93%, 0 100%)" }} />
      )}

      {/* the front board */}
      {(pose.coverOpacity ?? 1) > 0 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d", transform: `rotateY(${(-swing).toFixed(3)}deg)` }}>
          <div style={{ ...at(0, -over, bw, bh), ...face, opacity: pose.coverOpacity, transform: `translateZ(${px(thick + 0.6)})`, borderRadius: "0 3px 3px 0", overflow: "hidden", visibility: swing < 179 ? "visible" : "hidden" }}>
            {cover}
            {/* the groove the board folds on, and the light on it */}
            <div aria-hidden style={{ position: "absolute", inset: 0, background: `linear-gradient(to right, ${ink(0.1)} 0, ${ink(0)} 1%, rgb(248 242 226 / 0.14) 1.8%, ${ink(0.5)} 3.2%, ${ink(0.12)} 4.4%, rgb(248 242 226 / 0.13) 5.2%, transparent 6.5%), linear-gradient(115deg, rgb(248 242 226 / ${(0.13 * up).toFixed(3)}), transparent 55%, ${ink(0.12 * up)})`, boxShadow: `inset -1px -1px 0 ${ink(0.3)}` }} />
            <div aria-hidden style={{ position: "absolute", inset: 0, background: ink(1), opacity: n2(0.45 * Math.sin(Math.min(rad, Math.PI / 2))) }} />
          </div>
          <div style={{ ...at(0, -over, bw, bh + dy), ...face, opacity: pose.coverOpacity, transform: "rotateY(180deg)", ...clothStyle(deep), borderRadius: "3px 0 0 3px", visibility: swing > 1 ? "visible" : "hidden" }}>
            <div style={at(over, over, W, H)}>{inside}</div>
            <div aria-hidden style={{ position: "absolute", inset: 0, zIndex: 3, background: ink(1), opacity: n2(0.4 * (1 - Math.sin(Math.max(0, rad - Math.PI / 2)))), pointerEvents: "none" }} />
          </div>
          {thick > 0.3 && (
            <>
              <div aria-hidden style={{ ...at(0, 0, bw, thick + 0.6), ...along([1, 0, 0], [0, 0, -1], [0, H + over, thick + 0.6]), opacity: pose.coverOpacity, background: `linear-gradient(rgb(248 242 226 / 0.16), ${ink(0.25)}), ${colors.book}` }} />
              <div aria-hidden style={{ ...at(0, 0, thick + 0.6, bh), ...along([0, 0, -1], [0, 1, 0], [bw, -over, thick + 0.6]), opacity: pose.coverOpacity, background: `linear-gradient(${ink(0.2)}, ${ink(0.2)}), ${colors.book}` }} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
