/**
 * The site's cat, sitting: a drawing that moves (the user, 2026-12-31: "one smooth animation"). She is traced from the two seated drawings in
 * public/media/scene/walk, one facing us and one turned three-quarters. Every point of her head is known in both, and mirrored; a curve
 * through the three gives every position in between, so she turns, tilts and blinks in one continuous movement.
 * x = 0, y = 0 is the middle of her feet. Colours are the drawings' own.
 */
const FUR = "#7a6555";
const DARK = "#3a2b21";
const LINE = "#54412f";
const CREAM = "#f3e4d0";

type Numbers = readonly number[];
/** Her left side: facing us; turned to our right; and, mirrored, her right side when turned to our right. */
const LEFT = {
  out: [[-12.4, -168, -29.8, -184.8, -34.5, -187, -38.7, -181.5, -38, -158, -37.7, -148, -40, -135, -36.6, -122, -26.6, -111.4],
    [-6.4, -174, -27.2, -189.2, -32.7, -190.8, -38.5, -183, -37.4, -162, -35.6, -147.7, -36.6, -136.6, -33.3, -124.3, -24.4, -112.7],
    [-10.3, -176.6, -24.2, -195.6, -28.9, -196.8, -32.5, -191, -34.4, -168, -38.6, -157, -43.9, -138, -41.2, -124.3, -32.3, -114.3]],
  pink: [[-31.6, -175.7, -18, -164, -30.9, -152.9], [-28.6, -181.6, -10.8, -169.3, -24.9, -155.7], [-30.3, -188.2, -19.5, -173.4, -32.5, -163.8]],
  eye: [[-15.7, -141.4, 9.4, 9.75, 0], [-1.8, -143.8, 10.3, 10.7, 0], [-31.9, -148, 7.5, 10.2, 7]], // x, y, width, height, tilt
  bar: [[-8.4, -164, -8.4, -152.7], [-0.5, -170.4, 3.7, -156.8], [-16.9, -171.2, -21.7, -159]],
  upper: [[-36, -136.8, -22, -136.8], [-25.5, -133.8, -9.9, -136.2], [-44, -144.4, -38, -145]],
  lower: [[-34.4, -125.4, -22.6, -129], [-19.9, -122.3, -6.6, -128.4], [-44, -134.6, -36.2, -136.6]],
} satisfies Record<string, [Numbers, Numbers, Numbers]>;
/** What is in the middle: facing us, and turned to our right. */
const MIDDLE = {
  low: [[0, -103], [5.1, -105]],
  top: [[0, -169.6], [2.3, -175.8]],
  bar: [[0, -165.4, 0, -150.7], [8.2, -172, 13.2, -156.6]],
  muzzle: [[0, -121.5, 16.7, 13.5, 0], [19.5, -124.3, 17.3, 14.6, -9]],
  nose: [[-4.4, -127.9, 4.4, -127.9, 0, -122], [17.6, -131.9, 27.3, -132.7, 22.8, -126.3]],
} satisfies Record<string, [Numbers, Numbers]>;

/** The smooth curve through `b` at -1, `f` at 0 and `a` at 1. */
const mix = (b: Numbers, f: Numbers, a: Numbers, t: number) => f.map((v, i) => v + (t * (a[i] - b[i])) / 2 + t * t * ((a[i] + b[i]) / 2 - v));
/** Mirrored. An ellipse has its x first and its tilt last; anything else is x, y, x, y. */
const flip = (p: Numbers, ellipse: boolean) => p.map((v, i) => ((ellipse ? i === 0 || i === 4 : i % 2 === 0) ? -v : v));
const left = (n: keyof typeof LEFT, t: number) => mix(LEFT[n][2], LEFT[n][0], LEFT[n][1], t);
const right = (n: keyof typeof LEFT, t: number) => flip(left(n, -t), n === "eye");
const middle = (n: keyof typeof MIDDLE, t: number) => {
  const [f, a] = MIDDLE[n];
  // the nose's two upper corners change places in the mirror
  const b = n === "nose" ? [-a[2], a[3], -a[0], a[1], -a[4], a[5]] : flip(a, n === "muzzle");
  return mix(b, f, a, t);
};
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pairs = (a: number[]) => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i], a[2 * i + 1]]);
/** A rounded line through points. */
function curve(p: number[][]): string {
  let d = "";
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i];
    const c = p[i + 1];
    const a = p[i - 1] ?? b;
    const e = p[i + 2] ?? c;
    const n = Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.36;
    const u = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    const w = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1;
    d += `C${[b[0] + ((c[0] - a[0]) / u) * n, b[1] + ((c[1] - a[1]) / u) * n, c[0] - ((e[0] - b[0]) / w) * n, c[1] - ((e[1] - b[1]) / w) * n, c[0], c[1]].map(r2)}`;
  }
  return d;
}

const defs = (id: string) => `<defs><linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f6959"/><stop offset="1" stop-color="#6f5b4b"/></linearGradient><linearGradient id="h${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f6a5a"/><stop offset="1" stop-color="#735e4e"/></linearGradient>
<linearGradient id="e${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f9eb9c"/><stop offset="1" stop-color="#ecdc82"/></linearGradient>
<clipPath id="c${id}"><path data-k="clip"/></clipPath><clipPath id="n${id}"><path d="M-27.500-112C-31-107-28-103.500-24-101.500C-9-94.500 9-94.500 24-101.500C28-103.500 31-107 27.500-112Z"/></clipPath><clipPath id="p${id}"><ellipse data-k="p0"/></clipPath><clipPath id="q${id}"><ellipse data-k="p1"/></clipPath></defs>`;
const body = (id: string) => `<ellipse cx="-4" cy="-1" rx="62" ry="5" fill="#1b150d" opacity=".22"/>
<path data-k="tail" fill="none" stroke="${FUR}" stroke-width="20" stroke-linecap="round"/><path data-k="tip" fill="none" stroke="${DARK}" stroke-width="20.4" stroke-linecap="round"/>
<g data-k="body"><path d="M-54.300-40C-54.800-28-48-18.300-36-18.300H-14V-24H-36Z" fill="${LINE}"/><path d="M-24-104C-32-94-34-85-36.500-77C-39-72-41-69-43.300-65.500C-51-56-53.600-48-53.100-39C-52.500-28-46-20-36-19.800L-17-19.800L0-14L28-8C38-9 45-14 49.600-25C54-37 52-48 47-56.500C45-60 43.500-63 42-65.500L36-77C34-86 31-95 24-104Z" fill="url(#f${id})"/>
<path d="M-36.500-77L-43.300-65.500C-39-58-35-56-31.500-56C-29.300-56.200-29.300-58-30.500-60.500C-33.500-66-35.200-71-36.500-77ZM36-77L42-65.500C38-58 34-56 30.500-56C28.300-56.200 28.300-58 29.500-60.500C32.500-66 34.700-71 36-77Z" fill="${DARK}"/>
<path d="M-26.400-80L-17-10H17L27-80Z" fill="${LINE}"/><path d="M-25-82L-15.500-10H16L25.600-82Z" fill="${CREAM}"/><path d="M-4-60H4.400L.8-13Z" fill="#cdb99d"/>
<path d="M-24-104C-28.500-97-29-88-26.200-79C-22-65-11-57 .5-56.800C12-57 23-65 27.200-79C30-88 29.500-97 25-104Z" fill="#b9a68b"/>
<path d="M-24-104C-28-97-28.500-89-25.700-80C-21.500-66-11-58.400 .5-58.200C12-58.400 22.500-66 26.700-80C29.500-89 29-97 25-104Z" fill="${CREAM}"/></g>
<path d="M1.500-12C1.500-18 7-21.500 14-21.500C22-21.500 28.800-16 28.800-10C28.800-5 25-2.300 19-2.300H9C4-2.300 1.500-5 1.500-12Z" fill="${LINE}"/><path d="M1.500-11.500C1.500-17.500 7-20.900 13.500-20.900C21-20.900 27.200-15.500 27.200-10C27.200-5.500 24-2.900 18-2.900H9C4-2.900 1.500-5.500 1.500-11.500Z" fill="#f5e7d4"/>
<path d="M.4-11.500C.4-17.500-5-20.900-11.500-20.900C-19-20.900-25-15.500-25-10C-25-5.500-22-2.900-16-2.900H-7C-2-2.900 .4-5.500 .4-11.500Z" fill="#f5e7d4"/>
<path d="M8.800-10.500Q8.300-7 10-4M21-10.500Q21.500-7 19.800-4M-6.300-10.500Q-5.800-7-7.500-4" fill="none" stroke="#b9a68b" stroke-width="1" stroke-linecap="round"/>
<path data-k="over" fill="none" stroke="${DARK}" stroke-width="20.4" stroke-linecap="round"/>`;
const head = (id: string) => `<g data-k="head"><path d="M-27.500-112C-31-107-28-103.500-24-101.500C-9-94.500 9-94.500 24-101.500C28-103.500 31-107 27.500-112C10-104-10-104-27.500-112Z" fill="#8d6ab8"/>
<path data-k="shade" fill="#4b3566" clip-path="url(#n${id})" transform="translate(0 1.500)"/>
<path data-k="out" fill="url(#h${id})"/>
<g clip-path="url(#c${id})" fill="none" stroke="${DARK}" stroke-linecap="round" stroke-width="5.300"><path data-k="bars"/></g>
<path data-k="pinkd" fill="${LINE}" transform="translate(-.200 .900)"/><path data-k="pink" fill="#eaa69c" stroke="#eaa69c" stroke-width=".800" stroke-linejoin="round"/>
<g clip-path="url(#c${id})"><g data-k="e0"><ellipse data-e="d" fill="${LINE}"/><ellipse data-e="w" fill="url(#e${id})"/><g clip-path="url(#p${id})"><ellipse data-e="p" fill="#24170c"/></g><path data-e="l" fill="none" stroke="${DARK}" stroke-width="2.600" stroke-linecap="round"/></g>
<g data-k="e1"><ellipse data-e="d" fill="${LINE}"/><ellipse data-e="w" fill="url(#e${id})"/><g clip-path="url(#q${id})"><ellipse data-e="p" fill="#24170c"/></g><path data-e="l" fill="none" stroke="${DARK}" stroke-width="2.600" stroke-linecap="round"/></g>
<ellipse data-k="muzd" fill="${LINE}"/><ellipse data-k="muz" fill="#f5e7d4"/></g><path data-k="nose" fill="#d88f8d" stroke="#d88f8d" stroke-width=".800" stroke-linejoin="round"/></g>`;

/** What moves, and how quickly it follows: her eyes first, then her head, then her body. doze: asleep; perk: ears up, eyes wide; peek: one eye open in her sleep. */
const SPEED = { px: 15, py: 15, turn: 6.2, pitch: 6, tilt: 4.6, lean: 3.4, lift: 3.4, doze: 4, perk: 13, peek: 9 };
type Part = keyof typeof SPEED;
const PARTS = Object.keys(SPEED) as Part[];
let ids = 0;

export class SeatedCat {
  protected g: Record<string, SVGElement>;
  protected v = Object.fromEntries(PARTS.map((n) => [n, { x: 0, v: 0, to: 0 }])) as Record<Part, { x: number; v: number; to: number }>;
  private motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private seen: IntersectionObserver;
  private visible = false;
  private frame = 0;
  private last = 0;
  protected t = 0;
  protected shut = 0;
  private blinking?: { t: number; seconds: number; slow: boolean };
  private nextBlink = 2.2;
  private flicking?: number;
  protected twitch = 0;
  protected ear = 0;
  private nextFlick = 5;
  private calm = Infinity;

  /** `host` is a square, 256 of her units wide, with her feet at the middle, 224 down. */
  constructor(private host: HTMLElement) {
    const id = `cat${++ids}`;
    host.innerHTML = `<svg viewBox="-128 -224 256 256" style="display:block;width:100%;height:100%;overflow:visible">${defs(id)}${body(id)}${head(id)}</svg>`;
    this.g = Object.fromEntries([...host.querySelectorAll<SVGElement>("[data-k]")].map((e) => [e.dataset.k, e]));
    this.draw();
    // still when nobody can see her (a hidden tab stops the frames by itself)
    this.seen = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.run();
    });
    this.seen.observe(host);
    this.motion.addEventListener("change", this.run);
  }
  dispose() {
    cancelAnimationFrame(this.frame);
    this.seen.disconnect();
    this.motion.removeEventListener("change", this.run);
    this.host.replaceChildren();
  }
  private run = () => {
    cancelAnimationFrame(this.frame);
    this.last = 0;
    if (this.visible && !this.motion.matches) this.frame = requestAnimationFrame(this.tick);
  };

  private aim(to: Partial<Record<Part, number>>) {
    for (const n of PARTS) this.v[n].to = to[n] ?? this.v[n].to;
    // reduced motion: only her eyes move, and at once
    if (this.motion.matches) {
      for (const n of PARTS) this.v[n].x = n === "px" || n === "py" || n === "doze" ? this.v[n].to : 0;
      this.draw();
    }
  }
  /** Looks at a point on the screen; nothing = at the reader. */
  look(x?: number, y = 0) {
    if (x === undefined) return this.aim({ px: 0, py: 0, turn: 0, pitch: 0, tilt: 0, lean: 0, lift: 0 });
    const r = this.host.getBoundingClientRect();
    const k = r.width / 256 || 1;
    const side = Math.tanh((x - r.left - 128 * k) / k / 190);
    const up = clamp((r.top + 84 * k - y) / k / 170, -1, 1);
    this.aim({ px: side * 3.9, py: -up * 2.6, turn: side * 1.02, pitch: up, tilt: side * 4.5, lean: side * 2.2, lift: Math.max(0, up) * 1.6 });
  }
  lookAt(el?: Element | null) {
    if (!el) return this.look();
    const r = el.getBoundingClientRect();
    this.look(r.left + r.width / 2, r.top + r.height / 2);
  }
  /** The long, contented blink. */
  content() {
    this.blinking = { t: 0, seconds: 1.15, slow: true };
    this.nextBlink = this.t + 5;
  }

  /** Falls asleep where she sits, or wakes. `already`: she was asleep before anyone saw her. */
  sleep(asleep = true, already = false) {
    this.blinking = undefined;
    if (asleep) this.look();
    this.aim({ doze: asleep ? 1 : 0, peek: 0 });
    if (!already) return;
    this.v.doze.x = this.v.doze.to;
    this.draw();
  }
  /** Something stirs her: her ears flick, and one eye opens a little for a moment. */
  stir() {
    this.flicking = 0;
    this.aim({ peek: 1 });
    this.calm = this.t + 0.9;
  }
  /** Ears up and eyes wide, for `seconds`. */
  perk(seconds = 0.9) {
    this.blinking = undefined;
    this.nextBlink = this.t + seconds + 0.6;
    this.aim({ perk: 1 });
    this.calm = this.t + seconds;
  }

  private tick = (now: number) => {
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    this.t += dt;
    for (let i = 0, h = dt / 4; i < 4; i++)
      for (const n of PARTS) {
        const s = this.v[n];
        const w = SPEED[n];
        s.v += (w * w * (s.to - s.x) - 2 * w * s.v) * h;
        s.x += s.v * h;
      }
    if (this.t > this.calm) {
      this.calm = Infinity;
      this.aim({ perk: 0, peek: 0 });
    }
    if (this.v.doze.to) this.nextBlink = this.t + 2;
    if (this.t > this.nextBlink && !this.blinking) {
      this.blinking = { t: 0, seconds: 0.24, slow: false };
      this.nextBlink = this.t + 2.8 + Math.random() * 3;
    }
    if (this.t > this.nextFlick) {
      this.flicking = 0;
      this.ear = Math.random() < 0.5 ? 0 : 1;
      this.nextFlick = this.t + 6 + Math.random() * 5;
    }
    this.shut = 0;
    if (this.blinking) {
      const b = this.blinking;
      const u = (b.t += dt) / b.seconds;
      if (u >= 1) this.blinking = undefined;
      else this.shut = clamp(Math.sin(u * Math.PI) * (b.slow ? 1.5 : 1), 0, 1);
    }
    this.twitch = 0;
    if (this.flicking !== undefined) {
      this.flicking += dt / 0.42;
      if (this.flicking >= 1) this.flicking = undefined;
      else this.twitch = Math.sin(this.flicking * Math.PI * 3) * (1 - this.flicking);
    }
    this.draw();
    this.frame = requestAnimationFrame(this.tick);
  };

  protected draw() {
    const { g, v } = this;
    const set = (e: Element, o: Record<string, string | number>) => {
      for (const n in o) e.setAttribute(n, String(o[n]));
    };
    const t = v.turn.x;
    const pitch = v.pitch.x;
    const doze = clamp(v.doze.x, 0, 1);
    const perk = v.perk.x;
    const breath = Math.sin(this.t * 1.9) * (1 + doze);
    const ears = [0, 1].map((i) => (i === this.ear ? this.twitch * 3 : 0));

    // the outline of her head, down one side and up the other
    const sides = [pairs(left("out", t)), pairs(right("out", t))];
    sides.forEach((q, i) => {
      for (const j of [1, 2, 3]) {
        q[j][0] += (i ? 1 : -1) * ears[i];
        q[j][1] += Math.abs(ears[i]) * 0.8 - pitch * 1.2 - perk * 5 + doze * 3;
      }
    });
    const [a, b] = sides;
    const top = middle("top", t);
    const outline = `M${a[0].map(r2)}${curve([...a, middle("low", t), ...[...b].reverse()])}Q${[2 * top[0] - (a[0][0] + b[0][0]) / 2, 2 * top[1] - (a[0][1] + b[0][1]) / 2, ...a[0]].map(r2)}Z`;
    for (const n of ["out", "clip", "shade"]) g[n].setAttribute("d", outline);

    const up = -pitch * 2.6;
    const line = (q: number[]) => `M${r2(q[0])} ${r2(q[1] + up)}L${r2(q[2])} ${r2(q[3] + up)}`;
    g.bars.setAttribute("d", [left("bar", t), middle("bar", t), right("bar", t), left("upper", t), right("upper", t), left("lower", t), right("lower", t)].map(line).join(""));
    const pink = [left("pink", t), right("pink", t)]
      .map((side, i) => {
        const q = pairs(side);
        q[0][0] += (i ? 1 : -1) * ears[i] * 0.9;
        q[0][1] += Math.abs(ears[i]) * 0.7 - perk * 5 + doze * 3;
        return `M${q.map((z) => `${r2(z[0])} ${r2(z[1] - pitch)}`).join("L")}Z`;
      })
      .join("");
    g.pink.setAttribute("d", pink);
    g.pinkd.setAttribute("d", pink);

    [left("eye", t), right("eye", t)].forEach(([x, y0, rx0, ry0, tilt], i) => {
      const y = y0 + up;
      const [rx, ry] = [rx0, ry0].map((n) => n * (1 + perk * 0.12));
      const shut = Math.max(this.shut, doze * (i ? 1 - clamp(v.peek.x, 0, 1) * 0.55 : 1));
      const open = 1 - shut;
      const h = Math.max(0.01, ry * open);
      const eye = g[`e${i}`];
      const part = (n: string) => eye.querySelector(`[data-e=${n}]`)!;
      const white = { cx: r2(x), cy: r2(y + ry * 0.25 * shut), rx: r2(rx), ry: r2(h) };
      eye.setAttribute("transform", `rotate(${r2(tilt)} ${r2(x)} ${r2(y)})`);
      set(part("d"), { cx: r2(x + 0.3), cy: r2(white.cy + 0.6), rx: r2(rx + 0.9), ry: r2(h + 0.9 * open) });
      set(part("w"), white);
      set(g[`p${i}`], white);
      const wide = rx / 9.4;
      set(part("p"), { cx: r2(x + clamp(v.px.x * wide, 3.2 - rx, rx - 3.2)), cy: r2(y + v.py.x), rx: r2(2.85 * wide * (1 + perk * 0.7)), ry: 7.8 });
      set(part("l"), { d: `M${r2(x - rx * 0.86)} ${r2(y - 3)}Q${r2(x)} ${r2(y + 2.5)} ${r2(x + rx * 0.86)} ${r2(y - 3)}`, opacity: r2(clamp((shut - 0.75) * 4, 0, 1)) });
    });
    const m = middle("muzzle", t);
    for (const [n, o] of [["muzd", 0.9], ["muz", 0]] as const)
      set(g[n], { cx: r2(m[0]), cy: r2(m[1] + up * 0.8 + o * 0.6), rx: r2(m[2] + o), ry: r2(m[3] + o), transform: `rotate(${r2(m[4])} ${r2(m[0])} ${r2(m[1])})` });
    g.nose.setAttribute("d", `M${pairs(middle("nose", t)).map(([x, y]) => `${r2(x)} ${r2(y + up)}`).join("L")}Z`);

    // body, breath and tail
    g.body.setAttribute("transform", `translate(0 -14) skewX(${r2(-v.lean.x)}) scale(${(1 + breath * 0.004).toFixed(4)} ${(1 + breath * 0.006 + (v.lift.x + perk * 1.4 - doze * 2) * 0.006).toFixed(4)}) translate(0 14)`);
    g.head.setAttribute("transform", `translate(${r2(Math.tan((v.lean.x * Math.PI) / 180) * 92)} ${r2(-breath * 0.6 - v.lift.x - perk * 2.2 + doze * 6)}) rotate(${r2(v.tilt.x + doze * 5)} 0 -106)`);
    const lift = Math.max(0, (Math.sin(this.t * 0.9) + 0.45 * Math.sin(this.t * 1.7 + 1)) * 2.4);
    const end = [-36, -10.3 - lift * 0.5];
    g.tail.setAttribute("d", `M-44,-29${curve([[-44, -29], [-56, -25], [-57, -14], [-47, -10.5], end])}`);
    const tip = `M${end.map(r2)}Q-31.5 ${r2(-10.4 - lift * 0.8)} -27 ${r2(-10.5 - lift * 1.7)}`;
    g.tip.setAttribute("d", tip);
    g.over.setAttribute("d", tip);
  }
}
