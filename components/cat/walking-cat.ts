/**
 * One cat for every movement (the user, 2027-01-01: "the same model used throughout all animations"): the sitting cat of seated-cat.ts, who can
 * also turn side-on, walk, run, crouch and eat. Nothing is swapped: each part has one shape, and every position is worked out from a few
 * numbers that move smoothly. Use her for any new movement.
 * x = 0, y = 0 is the middle of her feet. Side-on shapes are written facing right, and mirrored for left.
 */
import { SeatedCat } from "./seated-cat";

type P = number[];
type Joint = "hip" | "mid" | "sh" | "head" | Leg;
/** Near and far, front and hind. */
type Leg = "nf" | "ff" | "nh" | "fh";
type Pose = Record<Joint, P>;
const FUR = "#7a6555",
  DARK = "#3a2b21",
  LINE = "#54412f",
  CREAM = "#f3e4d0",
  PAW = "#f5e7d4",
  FAR = "#cdb99d",
  MID = "#b9a68b";
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const r = (v: number) => Math.round(v * 100) / 100;
const mixp = (a: P[], b: P[], t: number): P[] => a.map((p, i) => p.map((v, j) => lerp(v, b[i][j], t)));
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const tint = (a: string, b: string, t: number) => {
  const x = hex(a),
    y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t)))})`;
};
/* ---- the head at five turns: -2 side-on to the left, -1, 0 facing us, 1, 2 side-on to the right ---- */
const L: Record<string, P[]> = {
  out: [
    [-12.4, -168, -29.8, -184.8, -34.5, -187, -38.7, -181.5, -38, -158, -37.7, -148, -40, -135, -36.6, -122, -26.6, -111.4],
    [-6.4, -174, -27.2, -189.2, -32.7, -190.8, -38.5, -183, -37.4, -162, -35.6, -147.7, -36.6, -136.6, -33.3, -124.3, -24.4, -112.7],
    [-10.3, -176.6, -24.2, -195.6, -28.9, -196.8, -32.5, -191, -34.4, -168, -38.6, -157, -43.9, -138, -41.2, -124.3, -32.3, -114.3],
    [-8.2, -174.2, -19.2, -185.2, -25.3, -186.7, -30.6, -178, -33, -159, -32.4, -146.6, -33.5, -134.3, -27.5, -118.6, -11, -106.4],
    [4.9, -176.5, -0.5, -187, -3.5, -188.5, -7, -184.7, -11, -169.5, -23.5, -160, -32.6, -136, -30, -115.5, -19.2, -105.4],
  ],
  pink: [
    [-31.6, -175.7, -18, -164, -30.9, -152.9],
    [-28.6, -181.6, -10.8, -169.3, -24.9, -155.7],
    [-30.3, -188.2, -19.5, -173.4, -32.5, -163.8],
    [-20.5, -177.5, -1.8, -163.7, -15.1, -150.9],
    [-5.5, -179, -6, -176, -6.2, -175],
  ],
  eye: [
    [-15.7, -141.4, 9.4, 9.75, 0],
    [-1.8, -143.8, 10.3, 10.7, 0],
    [-31.9, -148, 7.5, 10.2, 7],
    [15.9, -140, 9, 10.3, 0],
    [-41, -147, 3.5, 9, 8],
  ],
  bar: [
    [-8.4, -164, -8.4, -152.7],
    [-0.5, -170.4, 3.7, -156.8],
    [-16.9, -171.2, -21.7, -159],
    [8.4, -161.7, 14.6, -153.7],
    [-34, -166, -39, -152],
  ],
  upper: [
    [-36, -136.8, -22, -136.8],
    [-25.5, -133.8, -9.9, -136.2],
    [-44, -144.4, -38, -145],
    [-9.5, -132.2, 4.5, -133.8],
    [-53, -141, -47, -141],
  ],
  lower: [
    [-34.4, -125.4, -22.6, -129],
    [-19.9, -122.3, -6.6, -128.4],
    [-44, -134.6, -36.2, -136.6],
    [-5.4, -120.5, 8.5, -125],
    [-53, -131, -46, -132],
  ],
};
const M: Record<string, P[]> = {
  low: [
    [0, -103],
    [5.1, -105],
    [4.4, -103],
  ],
  top: [
    [0, -169.6],
    [2.3, -175.8],
    [-6.5, -174.6],
  ],
  bar: [
    [0, -165.4, 0, -150.7],
    [8.2, -172, 13.2, -156.6],
    [16.4, -162, 22.4, -154],
  ],
  muzzle: [
    [0, -121.5, 16.7, 13.5, 0],
    [19.5, -124.3, 17.3, 14.6, -9],
    [29.2, -121, 11.6, 13.6, 12],
  ],
  nose: [
    [-4.4, -127.9, 4.4, -127.9, 0, -122],
    [17.6, -131.9, 27.3, -132.7, 22.8, -126.3],
    [33.6, -128.8, 40.5, -129.6, 38.6, -122.8],
  ],
};
const COLLAR = [
  [-27.5, -112, -31, -107, -28, -103.5, -24, -101.5, -9, -94.5, 9, -94.5, 24, -101.5, 28, -103.5, 31, -107, 27.5, -112, 10, -104, -10, -104, -27.5, -112],
  [-27.5, -120, -30, -114, -29, -110, -25, -107, -14, -97.5, -5, -94, 6, -93.5, 12, -93.5, 15.5, -98, 14.5, -106, 0, -105, -17, -109, -27.5, -120],
];
const flip = (p: P, e = false): P => p.map((v, i) => ((e ? i === 0 || i === 4 : i % 2 === 0) ? -v : v));
/* the smooth curve through the turns */
const thru = (k: P[], t: number): P => {
  const i = clamp(Math.floor(t) + 2, 0, 3),
    u = t + 2 - i,
    b = k[i],
    c = k[i + 1],
    a = k[i - 1],
    d = k[i + 2];
  return b.map((_, n) => {
    const q = (x: number, y: number, z: number, s: number) => y + (s * (z - x)) / 2 + s * s * ((z + x) / 2 - y);
    const A = a ? q(a[n], b[n], c[n], u) : null,
      B = d ? q(b[n], c[n], d[n], u - 1) : null;
    return A === null ? B! : B === null ? A : lerp(A, B, u);
  });
};
const HL: Record<string, P[]> = {};
const HR: Record<string, P[]> = {};
const HM: Record<string, P[]> = {};
for (const n in L) {
  const [f, a, b, a2, b2] = L[n],
    e = n === "eye";
  HL[n] = [b2, b, f, a, a2];
  HR[n] = [flip(a2, e), flip(a, e), flip(f, e), flip(b, e), flip(b2, e)];
}
for (const n in M) {
  const [f, a, b] = M[n],
    m = (p: P) => (n === "nose" ? [-p[2], p[3], -p[0], p[1], -p[4], p[5]] : flip(p, n === "muzzle"));
  HM[n] = [m(b), m(a), f, a, b];
}
const pairs = (a: P): P[] => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i], a[2 * i + 1]]);
function curve(p: P[]) {
  let d = "";
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i],
      c = p[i + 1],
      a = p[i - 1] ?? b,
      e = p[i + 2] ?? c,
      n = Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.36,
      u = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
      w = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1;
    d += `C${[b[0] + ((c[0] - a[0]) / u) * n, b[1] + ((c[1] - a[1]) / u) * n, c[0] - ((e[0] - b[0]) / w) * n, c[1] - ((e[1] - b[1]) / w) * n, c[0], c[1]].map(r)}`;
  }
  return d;
}
/* ---- bodies and limbs: a soft line through circles ---- */
const along = (c: P[], n: number) => {
  const o: P[] = [],
    k = c.length - 1;
  for (let j = 0; j < n; j++) {
    const x = (j / (n - 1)) * k,
      i = Math.min(k - 1, Math.floor(x)),
      u = x - i,
      p = c[i],
      q = c[i + 1],
      a = c[i - 1] ?? p.map((v, m) => 2 * v - q[m]),
      b = c[i + 2] ?? q.map((v, m) => 2 * v - p[m]);
    o.push(p.map((v, m) => 0.5 * (2 * v + (q[m] - a[m]) * u + (2 * a[m] - 5 * v + 4 * q[m] - b[m]) * u * u + (3 * v - a[m] - 3 * q[m] + b[m]) * u * u * u)));
  }
  return o;
};
/* one side, round the far end, and back along the other side; `cap` points at each end */
const hull = (c: P[], n: number, cap = 7): P[] => {
  const s = along(c, n),
    N = s.map((p, i) => {
      const a = s[Math.max(0, i - 1)],
        b = s[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    }),
    A = s.map((p, i) => [p[0] + N[i][0] * p[2], p[1] + N[i][1] * p[2]]),
    B = s.map((p, i) => [p[0] - N[i][0] * p[2], p[1] - N[i][1] * p[2]]).reverse();
  const end = (p: P, m: P, sg: number) =>
    Array.from({ length: cap }, (_, i) => {
      const a = ((i + 1) / (cap + 1)) * Math.PI,
        t = [m[1] * sg, -m[0] * sg];
      return [p[0] + (m[0] * sg * Math.cos(a) + t[0] * Math.sin(a)) * p[2], p[1] + (m[1] * sg * Math.cos(a) + t[1] * Math.sin(a)) * p[2]];
    });
  return [...A, ...end(s[n - 1], N[n - 1], 1), ...B, ...end(s[0], N[0], -1)];
};
const soft = (p: P[]) => {
  const n = p.length,
    m = (a: P, b: P) => `${r((a[0] + b[0]) / 2)} ${r((a[1] + b[1]) / 2)}`;
  let d = "M" + m(p[n - 1], p[0]);
  for (let i = 0; i < n; i++) d += `Q${r(p[i][0])} ${r(p[i][1])} ${m(p[i], p[(i + 1) % n])}`;
  return d + "Z";
};
const area = (p: P[]) =>
  p.reduce((a, q, i) => {
    const z = p[(i + 1) % p.length];
    return a + q[0] * z[1] - z[0] * q[1];
  }, 0);
const discs = (c: P[], n: number, sg: number, k = 0.97) =>
  along(c, n)
    .map(([x, y, q]) => {
      const R = r(Math.max(0.1, q * k)),
        t = sg > 0 ? 1 : 0;
      return `M${r(x - R)} ${r(y)}a${R} ${R} 0 1 ${t} ${2 * R} 0a${R} ${R} 0 1 ${t} ${-2 * R} 0Z`;
    })
    .join("");
const full = (c: P[], n: number, cap: number) => {
  const h = hull(c, n, cap);
  return soft(h) + discs(c, 9, area(h));
};
const cub = (p: P, n: number) => {
  const o: P[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * ((p.length - 2) / 6),
      k = Math.min((p.length - 2) / 6 - 1, Math.floor(x)),
      u = x - k,
      q = p.slice(k * 6, k * 6 + 8),
      v = 1 - u;
    o.push([0, 1].map((m) => v * v * v * q[m] + 3 * v * v * u * q[2 + m] + 3 * v * u * u * q[4 + m] + u * u * u * q[6 + m]));
  }
  return o;
};
/* facing us: her trunk (the sitting drawing's, evened left and right) */
const TN = 26,
  TC = 9,
  SIDE = [-24, -104, -32, -94, -34, -85, -36.5, -77, -39, -72, -41, -69, -43.3, -65.5, -50, -56, -53.2, -48, -52.8, -38, -52.4, -32, -50, -27, -46, -24];
const F_TRUNK = (() => {
  const a = cub(SIDE, TN),
    bot = Array.from({ length: TC }, (_, i) => {
      const x = lerp(-42, 42, i / (TC - 1));
      return [x, -12 - 9 * (x / 42) ** 2];
    }),
    b = a.map(([x, y]) => [-x, y]).reverse(),
    top = Array.from({ length: TC }, (_, i) => [lerp(20, -20, i / (TC - 1)), -107]);
  return [...a, ...bot, ...b, ...top];
})();
const BIB = [
    -24, -104, -28, -97, -28.5, -89, -25.7, -80, -21.5, -66, -11, -58.4, 0, -58.2, 11, -58.4, 21.5, -66, 25.7, -80, 28.5, -89, 28, -97, 24, -104, 10, -104, -10, -104,
    -24, -104,
  ],
  F_BIB = cub(BIB, 41).slice(0, 40);
/* two bones between a and b; `s` chooses the side the joint bends to */
const joint = (a: P, b: P, l1: number, l2: number, s: number): P => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.1, l1 + l2 - 0.1),
    k = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - k * k)),
    n = Math.hypot(dx, dy) || 1;
  return [a[0] + (dx / n) * k - (dy / n) * h * s, a[1] + (dy / n) * k + (dx / n) * h * s];
};
/* side-on: sitting, standing, crouching at the bowl. Places are x, y (and how round) */
const POSE: Record<"sit" | "up" | "low", Pose> = {
  sit: { hip: [-21, -35, 33], mid: [-9, -58, 29], sh: [5, -78, 24], head: [9, 0], nf: [11, 0], ff: [24, 0], nh: [-17, 0], fh: [-4, 0] },
  up: { hip: [-38, -76, 30], mid: [-2, -76, 29.5], sh: [33, -77, 29], head: [58, 19], nf: [39, 0], ff: [52, 0], nh: [-46, 0], fh: [-31, 0] },
  low: { hip: [-24, -50, 37], mid: [6, -56, 33], sh: [36, -52, 28], head: [71.6, 50], nf: [41, 0], ff: [54, 0], nh: [-28, 0], fh: [-12, 0] },
};
const TAIL = {
  front: [
    [-44, -29],
    [-56, -25],
    [-57, -14],
    [-47, -10.5],
    [-36, -10.3],
    [-27, -10.5],
  ],
  out: [
    [-44, -29],
    [-58, -25],
    [-70, -22],
    [-81, -21],
    [-91, -23],
    [-99, -29],
  ],
  sit: [
    [-26, 12],
    [-44, 20],
    [-58, 20],
    [-70, 13],
    [-75, 1],
    [-71, -11],
  ],
  up: [
    [-20, 2],
    [-40, 10],
    [-54, 5],
    [-60, -11],
    [-53, -26],
    [-40, -32],
  ],
  low: [
    [-28, 2],
    [-46, 7],
    [-60, 2],
    [-64, -11],
    [-59, -22],
    [-48, -28],
  ],
};

let ids = 0;
const svg = (id: string) => {
  const limb = (k: string) => `<path data-k="${k}"/>`;
  return `<svg viewBox="-128 -224 256 256" style="display:block;width:100%;height:100%;overflow:visible" aria-hidden="true"><defs>
<linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f6959"/><stop offset="1" stop-color="#6f5b4b"/></linearGradient><linearGradient id="h${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f6a5a"/><stop offset="1" stop-color="#735e4e"/></linearGradient>
<linearGradient id="e${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f9eb9c"/><stop offset="1" stop-color="#ecdc82"/></linearGradient>
<clipPath id="c${id}"><path data-k="clip"/></clipPath><clipPath id="n${id}"><path data-k="collarc"/></clipPath><clipPath id="t${id}"><path data-k="trunkc"/></clipPath><clipPath id="p${id}"><ellipse data-k="p0"/></clipPath><clipPath id="q${id}"><ellipse data-k="p1"/></clipPath></defs>
<ellipse data-k="floor" fill="#1b150d" opacity=".22"/>
<path data-k="tail" fill="none" stroke="${FUR}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path data-k="tip" fill="none" stroke="${DARK}" stroke-width="20.4" stroke-linecap="round" stroke-linejoin="round"/>
<g data-k="side"><g data-k="fh"><path/><path/></g><g data-k="w1"><path data-k="trunkd" fill="${LINE}" transform="translate(0 1.600)"/><path data-k="trunk" fill="url(#f${id})"/><g clip-path="url(#t${id})" fill="${DARK}"><path data-k="stripes"/></g></g>
<g data-k="ff"><path/><path/></g><g clip-path="url(#t${id})"><path data-k="band"/></g>
<g data-k="nh"><path/><path/></g><g data-k="nf"><path/><path/></g><path data-k="crease" fill="none" stroke="${MID}" stroke-width="1.300" stroke-linecap="round"/><path data-k="toes" fill="none" stroke="${MID}" stroke-width="1.100" stroke-linecap="round"/>
<g data-k="w2"><path data-k="bibd" fill="${MID}"/><path data-k="bib" fill="${CREAM}"/></g></g>
<path data-k="over" fill="none" stroke="${DARK}" stroke-width="20.400" stroke-linecap="round" stroke-linejoin="round"/>
<g data-k="head"><path data-k="collar" fill="#8d6ab8"/><path data-k="shade" fill="#4b3566" opacity=".9" clip-path="url(#n${id})" transform="translate(0 1.500)"/><path data-k="out" fill="url(#h${id})"/>
<g clip-path="url(#c${id})" fill="none" stroke="${DARK}" stroke-linecap="round" stroke-width="5.300"><path data-k="bars"/></g>
<path data-k="pinkd" fill="${LINE}" transform="translate(-.200 .900)"/><path data-k="pink" fill="#eaa69c" stroke="#eaa69c" stroke-width=".800" stroke-linejoin="round"/>
<g clip-path="url(#c${id})">${[0, 1].map((i) => `<g data-k="e${i}"><ellipse data-e="d" fill="${LINE}"/><ellipse data-e="w" fill="url(#e${id})"/><g clip-path="url(#${i ? "q" : "p"}${id})"><ellipse data-e="p" fill="#24170c"/></g><path data-e="l" fill="none" stroke="${DARK}" stroke-width="2.600" stroke-linecap="round"/></g>`).join("")}</g>
<ellipse data-k="muzd" fill="${LINE}"/><ellipse data-k="muz" fill="${PAW}"/><path data-k="nose" fill="#d88f8d" stroke="#d88f8d" stroke-width=".800" stroke-linejoin="round"/></g></svg>`;
};
const set = (e: Element, o: Record<string, string | number>) => {
  for (const k in o) e.setAttribute(k, String(o[k]));
};
/** What she is asked to do. */
type Ask = { side: -1 | 0 | 1; up: 0 | 1; low: 0 | 1 };
type Spring = [x: number, v: number];
export class WalkingCat extends SeatedCat {
  /** side: -1 left, 0 facing us, 1 right; up: 0 sitting, 1 on her feet; low: crouching at her bowl */
  to: Ask = { side: 0, up: 0, low: 0 };
  /** The ground she has covered so far, in her units: her steps come from it, so her feet stay where they land. */
  far = 0;
  /** 1: short steps, to arrive at something. */
  near = 0;
  /** Her meal: how low her head is, eyes shut, chewing, tail, ear, tilt. */
  meal = { bow: 0, shut: 0, chew: 0, wag: 0, ear: 0, tilt: 0 };
  /** How each part is getting on with what was asked. */
  s: Record<"tail" | "body" | "face" | "up" | "low", Spring> = { tail: [0, 0], body: [0, 0], face: [0, 0], up: [0, 0], low: [0, 0] };
  private rigged = false;
  private was = 0;
  private gone = 0;
  private speed = 0;
  private going = 0;
  private step = 0.1;
  private nr = 0;
  constructor(host: HTMLElement) {
    super(host);
    host.innerHTML = svg("rig" + ++ids);
    this.g = Object.fromEntries([...host.querySelectorAll<SVGElement>("[data-k]")].map((e) => [e.dataset.k, e]));
    this.rigged = true;
    this.draw();
  }
  /* At once, without moving there. */
  set(o: Partial<Ask>) {
    Object.assign(this.to, o);
    const { side, up, low } = this.to;
    this.s = { tail: [side, 0], body: [side, 0], face: [side, 0], up: [up, 0], low: [low, 0] };
    this.draw();
  }
  protected draw() {
    if (!this.rigged) return;
    const { g, v, s, to } = this,
      dt = Math.min(0.05, Math.max(0, this.t - this.was));
    this.was = this.t;
    const W = { tail: 12.5, face: 17, body: 13.5, up: 15, low: 11 };
    const T = { tail: to.side, face: to.side, body: to.side, up: to.up, low: to.low };
    for (let i = 0, h = dt / 5; i < 5; i++)
      for (const k of Object.keys(W) as (keyof typeof W)[]) {
        const q = s[k],
          w = W[k];
        q[1] += (w * w * (T[k] - q[0]) - 2 * w * q[1]) * h;
        q[0] += q[1] * h;
      }
    /* steps: her feet stay where they land, so the steps come from the ground she covers */
    const ds = Math.abs(this.far - this.gone);
    this.gone = this.far;
    if (dt) this.speed += (ds / dt - this.speed) * Math.min(1, dt * 14);
    this.nr += (this.near - this.nr) * Math.min(1, dt * 14);
    const sp = this.speed,
      run = ease(clamp((sp - 160) / 650)),
      len = lerp(lerp(96, 56, this.nr), Math.min(430, 230 + sp * 0.11), run),
      duty = Math.min(0.6, lerp(62, 78, run) / len);
    this.step = (this.step + ds / len) % 1;
    this.going += (clamp(sp / 45) - this.going) * Math.min(1, dt * 12);
    const b = s.body[0],
      f = b < 0 ? -1 : 1,
      w = ease(clamp(Math.abs(b))),
      up = clamp(s.up[0], 0, 1.05),
      low = clamp(s.low[0], 0, 1.04),
      go = this.going * w * clamp(up) * (1 - clamp(low)),
      mix3 = (a: number, b: number, c: number) => lerp(lerp(a, b, up), c, low),
      P = (k: Joint) => POSE.sit[k].map((v, i) => mix3(v, POSE.up[k][i], POSE.low[k][i])),
      flat = mix3(1, 0, 1),
      thigh = mix3(21, 12.5, 22),
      breath = Math.sin(this.t * 1.9);
    if (to.side && dt) v.doze.x *= Math.exp(-dt * 12);
    const doze = clamp(v.doze.x),
      perk = v.perk.x,
      meal = this.meal,
      ph = this.step * Math.PI * 2;
    /* spine */
    const hip = P("hip").slice(),
      mid = P("mid").slice(),
      sh = P("sh").slice(),
      hd = P("head").slice(),
      bob = go * lerp(1.1, 5, run),
      flex = go * run;
    hip[1] += Math.sin(ph * (run > 0.5 ? 1 : 2)) * bob - flex * 1;
    sh[1] += Math.sin(ph * (run > 0.5 ? 1 : 2) + lerp(0.8, 2.4, run)) * bob;
    mid[1] += -flex * 3 * Math.sin(ph + 1) - flex * 2;
    hip[0] += flex * 5 * Math.sin(ph + 0.6);
    sh[0] += flex * -3 * Math.sin(ph + 0.6);
    hd[1] += (sh[1] - P("sh")[1]) * 0.55 + flex * 3;
    hd[0] += flex * 4;
    const bow = meal.bow * clamp(low);
    hd[0] += bow * 15.4;
    hd[1] += bow * 13.3 + meal.chew * 0.4 * low;
    sh[1] += bow * 2;
    if (go < 1) {
      hip[2] += breath * 0.35 * (1 - go);
    }
    const rot = ((bow * 38 + meal.tilt * low - flex * 3) * Math.PI) / 180,
      px = -9,
      py = -120,
      turnp = (x: number, y: number): P => {
        const X = x - px,
          Y = y - py;
        return [hd[0] + px + X * Math.cos(rot) - Y * Math.sin(rot), hd[1] + py + X * Math.sin(rot) + Y * Math.cos(rot)];
      };
    const nk = turnp(-10, -113);
    /* trunk */
    const ch = [[...nk, 17], [lerp(nk[0], sh[0], 0.5) - 3, lerp(nk[1], sh[1], 0.5) + 1, 22], sh, mid, hip],
      hull1 = hull(ch, TN, TC),
      trunk = mixp(F_TRUNK, hull1, w),
      td =
        soft(trunk) +
        discs(
          ch.map(([x, y, q]) => [x * w, lerp(-62, y, w), lerp(8, q, w)]),
          13,
          area(trunk),
        );
    set(g.trunk, { d: td });
    set(g.trunkc, { d: td });
    set(g.trunkd, { d: td, opacity: r(1 - clamp(w * 1.5)) });
    /* stripes, across her back */
    const sp1 = along(ch, 41),
      at = (q: number) => {
        const i = Math.round(q * 40),
          p = sp1[i],
          a = sp1[i - 1],
          c = sp1[i + 1],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        return { p, n: [-(c[1] - a[1]) / l, (c[0] - a[0]) / l] };
      };
    let sd = "";
    [lerp(0.5, 0.56, up), lerp(0.63, 0.67, up), lerp(0.76, 0.78, up), lerp(0.89, 0.89, up)].forEach((q, i) => {
      const { p, n } = at(q),
        R = p[2],
        y = (k: number): P => [p[0] + n[0] * R * k, p[1] + n[1] * R * k],
        a = y(1.15),
        m = y(0.62),
        e = y([0.12, 0.02, 0.04, 0.2][i]),
        wd = lerp(0.66, 0.86, up),
        side = [
          [a[0] + 2.5, a[1], 6.4 * wd],
          [m[0] - 1.5, m[1], 6.6 * wd],
          [e[0] + 1, e[1], 5 * wd],
        ],
        fr = i
          ? [
              [-70, -70, 3],
              [-70, -62, 3],
              [-70, -54, 3],
            ]
          : [
              [-42.5, -73, 2.5],
              [-41, -66, 4],
              [-35.5, -60, 3],
            ];
      sd += soft(hull(mixp(fr, side, w), 9, 5));
    });
    sd += soft(
      hull(
        mixp(
          [
            [42.5, -73, 2.5],
            [41, -66, 4],
            [35.5, -60, 3],
          ],
          [
            [sh[0] + 62, -80, 2],
            [sh[0] + 62, -70, 3],
            [sh[0] + 62, -60, 2],
          ],
          w,
        ),
        9,
        5,
      ),
    );
    set(g.stripes, { d: sd });
    /* the cream of her belly: behind her front legs when she faces us */
    const by = Math.max(hip[1] + hip[2], sh[1] + sh[2]),
      B = [
        [hip[0] - hip[2] - 4, by - 9],
        [hip[0] - 8, by - 15],
        [mid[0], mid[1] + mid[2] - 12],
        [sh[0] - 14, sh[1] + sh[2] - 16],
        [sh[0] + 12, sh[1] + 4],
        [sh[0] + 44, sh[1] - 8],
        [sh[0] + 40, by + 16],
        [mid[0], by + 18],
        [hip[0] - hip[2] - 4, by + 16],
      ],
      BF = [
        [-6, -40],
        [-5, -50],
        [-4, -60],
        [-2, -64],
        [2, -64],
        [4, -60],
        [5, -50],
        [3, -20],
        [-3, -20],
      ];
    set(g.band, { d: `M${mixp(BF, B, w)[0].map(r)}${curve([...mixp(BF, B, w), mixp(BF, B, w)[0]])}Z`, fill: tint(FAR, CREAM, clamp(w * 1.6)) });
    /* legs */
    const OFF = { nh: 0, nf: lerp(0.25, 0.52, run), fh: lerp(0.5, 0.13, run), ff: lerp(0.75, 0.65, run) },
      floor = -8.6;
    let toes = "";
    const foot = (k: Leg) => {
      const q = P(k)[0],
        u = (this.step + OFF[k] + 1) % 1,
        reach = duty * len,
        hind = k[1] === "h";
      let x,
        y = 0,
        a = 0;
      if (u < duty) {
        x = reach * (0.5 - u / duty);
      } else {
        const z = (u - duty) / (1 - duty);
        x = reach * (-0.5 + ease(z));
        y = -Math.sin(z * Math.PI) * lerp(10, hind ? 17 : 21, run);
        a = Math.sin(z * Math.PI * 2) * lerp(14, 34, run) + Math.sin(z * Math.PI) * lerp(4, 8, run);
      }
      const c = hind ? -40 : lerp(44, 36, this.nr);
      return [lerp(q, c + x, go), floor + y * go, a * go];
    };
    const limb = (k: Leg, top: P, near: boolean, fr: { x: number; c: P[] }) => {
      const [x, y, a] = foot(k);
      const hind = k[1] === "h",
        fl = flat,
        A = (a * Math.PI) / 180;
      let c: P[];
      if (hind) {
        const hk = [x - lerp(9, 17, fl) * Math.cos(A) - 3 * Math.sin(A), y - lerp(11, 1, fl) + Math.sin(A) * -10],
          kn = joint(top, hk, lerp(17, 20, fl), lerp(18, 24, fl), -1),
          t = thigh - (near ? 0 : 2);
        c = [
          [top[0], top[1], t],
          [lerp(top[0], kn[0], 0.62), lerp(top[1], kn[1], 0.62), lerp(t * 0.94, t * 0.9, fl)],
          [lerp(kn[0], hk[0], 0.55), lerp(kn[1], hk[1], 0.55), lerp(9.4, 12, fl)],
          [hk[0], hk[1], lerp(7.8, 7.6, fl)],
          [x - 2, y + 0.4, 7.8],
        ];
      } else {
        const wr = [x - 4 * Math.cos(A), y - 10],
          el = joint(top, wr, lerp(22, 27, 1 - clamp(up)), lerp(21, 27, 1 - clamp(up)), 1);
        c = [
          [top[0], top[1], near ? 14 : 11],
          [lerp(top[0], el[0], 0.7), lerp(top[1], el[1], 0.7), near ? 12.4 : 10.4],
          [lerp(el[0], wr[0], 0.45), lerp(el[1], wr[1], 0.45), 9.2],
          [wr[0], wr[1], 8],
          [x - 2, y + 0.4, 8],
        ];
      }
      c = mixp(fr.c, c, w);
      const fx = lerp(fr.x, x + 2, w),
        fy = lerp(-11.9, y, w),
        rx = lerp(13, 12.4, w),
        ry = lerp(9, 8.2, w),
        an = a * w,
        col = near ? CREAM : tint(CREAM, FAR, clamp(w * 1.3));
      const d = full(c, 15, 7),
        sole = `M${r(-rx)} 1C${r(-rx)} ${r(-ry * 0.9)} ${r(-rx * 0.3)} ${r(-ry)} ${r(rx * 0.1)} ${r(-ry)}C${r(rx * 0.75)} ${r(-ry)} ${r(rx)} ${r(-ry * 0.35)} ${r(rx)} ${r(ry * 0.25)}C${r(rx)} ${r(ry * 0.8)} ${r(rx * 0.7)} ${r(ry)} ${r(rx * 0.4)} ${r(ry)}H${r(-rx * 0.55)}C${r(-rx * 0.85)} ${r(ry)} ${r(-rx)} ${r(ry * 0.7)} ${r(-rx)} 1Z`;
      const [p1, p2] = g[k].children;
      set(p1, { d, fill: col });
      set(p2, { d: sole, fill: near ? PAW : tint(PAW, FAR, clamp(w * 1.3)), transform: `translate(${r(fx)} ${r(fy)}) rotate(${r(an)})` });
      set(g[k], { stroke: MID, "stroke-width": 1.1, "stroke-opacity": r(1 - clamp(w * 1.5)), "paint-order": "stroke" });
      const ca = Math.cos((an * Math.PI) / 180),
        sa = Math.sin((an * Math.PI) / 180),
        tr = (X: number, Y: number) => `${r(fx + X * ca - Y * sa)} ${r(fy + X * sa + Y * ca)}`;
      if (near || w < 0.5) for (const o of [lerp(-3.5, 3.2, w), lerp(4, 7.6, w)]) toes += `M${tr(o, 1.2)}Q${tr(o - 0.6, 4.4)} ${tr(o + 0.8, 7)}`;
      return c;
    };
    const F = (x: number) => ({
        x,
        c: [
          [x * 0.95, -72, 12.5],
          [x * 0.92, -55, 11.5],
          [x * 0.9, -38, 10],
          [x * 0.95, -22, 9],
          [x, -12, 9],
        ],
      }),
      HF = (x: number) => ({
        x,
        c: [
          [x, -40, 6],
          [x, -34, 6],
          [x, -28, 6],
          [x, -20, 6],
          [x, -12, 6],
        ],
      });
    const hj = [hip[0] + lerp(4, 5, up), hip[1] + lerp(9, 29, clamp(up) * (1 - clamp(low)))],
      sj = [sh[0] + 2, sh[1] + lerp(12, 16, up)];
    limb("fh", [hj[0] + 9, hj[1] - 1], false, HF(9));
    limb("ff", [sj[0] + 10, sj[1]], false, F(13));
    const hc = limb("nh", hj, true, HF(-9)),
      fc = limb("nf", sj, true, F(-13));
    set(g.toes, { d: toes });
    /* the fold of a bent hind leg */
    const fo = w * Math.max(1 - clamp(up), clamp(low)),
      th = hc[1];
    set(g.crease, { d: `M${r(th[0] - 2)} ${r(-10)}Q${r(th[0] + 4)} ${r(-20)} ${r(th[0] + th[2] + 2)} ${r(-17)}`, opacity: r(clamp(fo * 2 - 1)) });
    /* chest */
    const ca = turnp(-19, -102),
      cb = turnp(13, -101),
      BS = [
        ca[0],
        ca[1],
        ca[0] - 1,
        lerp(ca[1], sj[1], 0.5),
        sj[0] - 15,
        sj[1] - 10,
        sj[0] - 13,
        sj[1] + 2,
        sj[0] - 9,
        sj[1] + 13,
        sj[0] + 2,
        sj[1] + 17,
        sj[0] + 11,
        sj[1] + 13,
        sj[0] + 22,
        sj[1] + 9,
        lerp(sj[0] + 27, cb[0] + 2, 0.35),
        lerp(sj[1], cb[1], 0.35),
        lerp(sj[0] + 27, cb[0], 0.6),
        lerp(sj[1], cb[1], 0.7),
        cb[0] + 2,
        cb[1] + 6,
        cb[0],
        cb[1],
        lerp(cb[0], ca[0], 0.3),
        cb[1] - 3,
        lerp(cb[0], ca[0], 0.7),
        ca[1] - 3,
        ca[0],
        ca[1],
      ];
    const bd = soft(mixp(F_BIB, cub(BS, 41).slice(0, 40), w));
    set(g.bib, { d: bd });
    set(g.bibd, { d: bd, transform: "translate(0 1.400)", opacity: r(1 - clamp(w * 1.5)) });
    set(g.side, { transform: f < 0 ? "scale(-1 1)" : "" });
    const br = breath * (1 + doze) * (1 - w),
      still = `translate(0 -14) skewX(${r(-v.lean.x * f * (1 - w))}) scale(${(1 + br * 0.004).toFixed(4)} ${(1 + br * 0.006 + (v.lift.x + perk * 1.4 - doze * 2) * 0.006 * (1 - w)).toFixed(4)}) translate(0 14)`;
    set(g.w1, { transform: still });
    set(g.w2, { transform: still });
    /* tail: from in front of her, out to the side, then behind her */
    const lift = Math.max(0, (Math.sin(this.t * 0.9) + 0.45 * Math.sin(this.t * 1.7 + 1)) * 2.4) * (1 - w),
      tf = TAIL.front.map((p, i) => [p[0], p[1] - (i === 5 ? lift * 1.7 : i === 4 ? lift * 0.5 : 0)]),
      ts = mixp(mixp(TAIL.sit, TAIL.up, up), TAIL.low, low).map((p, i) => {
        const a = ((((meal.wag * low + go * Math.sin(ph - 1) * lerp(4, 7, run) + Math.sin(this.t * 2.1) * 2.5 * w * (1 - go)) * i) / 5) * Math.PI) / 180,
          x = p[0] + 28,
          y = p[1] - 2 - flex * i * 1.5;
        return [(hip[0] - 28 + x * Math.cos(a) - y * Math.sin(a)) * f, hip[1] + 2 + x * Math.sin(a) + y * Math.cos(a)];
      });
    const k1 = 0.3,
      tb = s.tail[0],
      tw = clamp(Math.abs(tb)),
      side = tb < 0 ? -1 : 1,
      tz = ts.map((p) => [p[0] * f * side, p[1]]),
      tq = tw < k1 ? mixp(tf, TAIL.out, ease(tw / k1)) : mixp(TAIL.out, tz, ease((tw - k1) / (1 - k1))),
      tl = along(tq, 31),
      from = (q: number) => {
        const i = Math.floor(q * 30),
          u = q * 30 - i;
        return [tl[i].map((z, m) => lerp(z, tl[Math.min(30, i + 1)][m], u)), ...tl.slice(i + 1)];
      },
      pl = (p: P[]) => "M" + p.map((q) => q.map(r)).join("L");
    set(g.tail, { d: pl(tl) });
    set(g.tip, { d: pl(from(lerp(0.8, 0.56, tw))) });
    set(g.over, { d: pl(from(0.8)), visibility: tw < k1 ? "visible" : "hidden" });
    const fx = lerp(-4, lerp(-6, 8, low) * f, w);
    set(g.floor, { cx: r(fx), cy: -1, rx: r(lerp(62, lerp(66, 76, low), w) - flex * 8), ry: 5, opacity: r(0.22 - flex * 0.05) });
    /* head */
    const ht = s.face[0],
      hw = clamp(Math.abs(ht)),
      t = clamp(lerp(v.turn.x, 2 * Math.sign(ht || 1), hw), -2, 2),
      pitch = v.pitch.x * (1 - hw),
      ears = [0, 1].map((i) => (i === this.ear ? this.twitch * 3 : 0));
    if (low > 0.5) {
      ears[f > 0 ? 1 : 0] += meal.ear * 0.4;
    }
    const sides = [pairs(thru(HL.out, t)), pairs(thru(HR.out, t))];
    sides.forEach((q, i) => {
      for (const j of [1, 2, 3]) {
        q[j][0] += (i ? 1 : -1) * ears[i] - f * flex * 2.5;
        q[j][1] += Math.abs(ears[i]) * 0.8 - pitch * 1.2 - perk * 5 + doze * 3 + flex * 1.5;
      }
    });
    const [a, c] = sides,
      top = thru(HM.top, t),
      o = `M${a[0].map(r)}${curve([...a, thru(HM.low, t), ...[...c].reverse()])}Q${[2 * top[0] - (a[0][0] + c[0][0]) / 2, 2 * top[1] - (a[0][1] + c[0][1]) / 2, ...a[0]].map(r)}Z`;
    for (const k of ["out", "clip", "shade"]) g[k].setAttribute("d", o);
    const lift2 = -pitch * 2.6,
      line = (q: P) => `M${r(q[0])} ${r(q[1] + lift2)}L${r(q[2])} ${r(q[3] + lift2)}`;
    set(g.bars, { d: [HL.bar, HM.bar, HR.bar, HL.upper, HR.upper, HL.lower, HR.lower].map((k) => line(thru(k, t))).join("") });
    const pink = [HL.pink, HR.pink]
      .map((k, i) => {
        const q = pairs(thru(k, t));
        q[0][0] += (i ? 1 : -1) * ears[i] * 0.9 - f * flex * 2;
        q[0][1] += Math.abs(ears[i]) * 0.7 - perk * 5 + doze * 3 + flex;
        return `M${q.map((z) => `${r(z[0])} ${r(z[1] - pitch)}`).join("L")}Z`;
      })
      .join("");
    set(g.pink, { d: pink });
    set(g.pinkd, { d: pink });
    [HL.eye, HR.eye].forEach((k, i) => {
      const [x, y0, rx0, ry0, tilt] = thru(k, t),
        y = y0 + lift2,
        rx = Math.max(0.1, rx0 * (1 + perk * 0.12)),
        ry = ry0 * (1 + perk * 0.12),
        shut = Math.max(this.shut, doze * (i ? 1 - clamp(v.peek.x) * 0.55 : 1), meal.shut * clamp(low)),
        open = 1 - clamp(shut),
        h = Math.max(0.01, ry * open),
        eye = g["e" + i],
        E = (q: string) => eye.querySelector(`[data-e=${q}]`)!,
        wh = { cx: r(x), cy: r(y + ry * 0.25 * shut), rx: r(rx), ry: r(h) };
      eye.setAttribute("transform", `rotate(${r(tilt)} ${r(x)} ${r(y)})`);
      set(E("d"), { cx: r(x + 0.3), cy: r(wh.cy + 0.6), rx: r(rx + 0.9 * open), ry: r(h + 0.9 * open) });
      set(E("w"), { ...wh, opacity: open < 0.03 ? 0 : 1 });
      set(g["p" + i], wh);
      const wide = rx / 9.4;
      set(E("p"), {
        cx: r(x + clamp(lerp(v.px.x, Math.sign(ht || 1) * 4.2, hw) * wide, 3.2 - rx, Math.max(0, rx - 3.2))),
        cy: r(y + v.py.x * (1 - hw)),
        rx: r(2.85 * wide * (1 + perk * 0.7)),
        ry: 7.8,
      });
      set(E("l"), { d: `M${r(x - rx * 0.86)} ${r(y - 3)}Q${r(x)} ${r(y + 2.5)} ${r(x + rx * 0.86)} ${r(y - 3)}`, opacity: r(clamp((shut - 0.75) * 4)) });
    });
    const m = thru(HM.muzzle, t);
    for (const [k, e] of [
      ["muzd", 0.9],
      ["muz", 0],
    ] as const)
      set(g[k], { cx: r(m[0]), cy: r(m[1] + lift2 * 0.8 + e * 0.6), rx: r(m[2] + e), ry: r(m[3] + e), transform: `rotate(${r(m[4])} ${r(m[0])} ${r(m[1])})` });
    set(g.nose, {
      d: `M${pairs(thru(HM.nose, t))
        .map(([x, y]) => `${r(x)} ${r(y + lift2)}`)
        .join("L")}Z`,
    });
    const sgn = ht < 0 ? -1 : 1,
      cl = COLLAR[0].map((q, i) => lerp(q, COLLAR[1][i], ease(hw))),
      cq = sgn < 0 ? flip(cl) : cl,
      cd = `M${cq.slice(0, 2).map(r)}` + [0, 1, 2, 3].map((i) => `C${cq.slice(2 + 6 * i, 8 + 6 * i).map(r)}`).join("") + "Z";
    set(g.collar, { d: cd });
    set(g.collarc, { d: cd });
    const lean = Math.tan((v.lean.x * Math.PI) / 180) * 92 * (1 - w),
      hy = (-breath * 0.6 * (1 + doze) - v.lift.x - perk * 2.2 + doze * 6) * (1 - w);
    set(g.head, {
      transform: `translate(${r(lerp(lean, hd[0] * f, w))} ${r(lerp(hy, hd[1], w))}) rotate(${r((v.tilt.x + doze * 5) * (1 - w))} 0 -106) rotate(${r(((rot * 180) / Math.PI) * f * w)} ${px * f} ${py})`,
    });
  }
}
