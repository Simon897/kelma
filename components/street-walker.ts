/**
 * Daisy walks the street (on the home page since 2026-12-19). Codex's walking prototype
 * (prototypes/daisy-on-the-street.html), rebuilt for the real StreetScene: she is drawn from Codex's
 * frame-by-frame sheets (public/media/scene/walk/), one 256-unit cell at a time, in the near layer, so
 * the time-of-day tint, the parallax and the cards over the pavement all apply to her as they do to the
 * rest of the street. Her stories, strides and timings are Codex's; what changed:
 * - she is drawn at SIZE of Codex's scale (her tap area keeps his);
 * - she never leaves the part of the street the screen shows (the home page crops it);
 * - when Nanna waters the geraniums (every other loop, by day) she goes to watch, and gets splashed;
 * - by night a moth circles the lantern, and her hunt is after it (Codex's);
 * - once the day's games are done she lies down on her step and sleeps.
 * Pure DOM writes from the scene's own 24 fps loop, no React state.
 */

export type WalkFmt = "desktop" | "mobile";

/** Sheet layout: frames, in 256-unit cells, left to right then down. */
export const SHEETS = {
  rise: { cols: 2, rows: 2 },
  pivot: { cols: 2, rows: 2 },
  walk: { cols: 4, rows: 2 },
  trot: { cols: 3, rows: 2 },
  stalk: { cols: 3, rows: 2 },
  pounce: { cols: 3, rows: 2 },
  stretch: { cols: 2, rows: 2 },
  groom: { cols: 3, rows: 1 },
  yawn: { cols: 3, rows: 1 },
} as const;
export type Sheet = keyof typeof SHEETS;
export const SHEET_NAMES = Object.keys(SHEETS) as Sheet[];

/**
 * How big she is, as a share of Codex's scale (WALK.s): the user asked for her slightly smaller than
 * Codex drew her (2026-12-19), and Codex settled on 0.92. Her tap area and her margin from the screen's
 * edges stay at his scale.
 */
export const SIZE = 0.92;

/** Her step (home), the line her feet walk on, and how far she may go, in artboard units. */
export const WALK = {
  desktop: { home: 962, y: 631, L: 420, R: 1500, s: 1 },
  mobile: { home: 543, y: 975, L: 180, R: 900, s: 224 / 190 },
} as const;

/** Where her eyes are in her own frame units, sitting (rise 3) and lying (rise 0), from Codex. */
const EYES = { sit: [[-6, -141], [26, -141]], lie: [[36, -86], [70, -86]] } as const;

type Frame = { sheet: Sheet; i: number; len: number; a?: number; z?: number; flip?: number };
type Story = "walk" | "trot" | "sniff" | "wash" | "yawn" | "stretch" | "hunt" | "water" | "call" | "pet" | "nap" | "wake";

export type WalkEls = {
  root: SVGGElement | null;
  shadow: SVGEllipseElement | null;
  cells: Partial<Record<Sheet, SVGSVGElement | null>>;
  eyes: SVGGElement | null;
  pupils: (SVGEllipseElement | null)[];
  lids: (SVGGElement | null)[];
  scleras: (SVGCircleElement | null)[];
  hearts: (SVGPathElement | null)[];
  fly: SVGGElement | null;
  flyWing: SVGGElement | null;
};

export function createWalker(fmt: WalkFmt) {
  const g = WALK[fmt];
  /** her drawing and strides */
  const s = g.s * SIZE;
  let L: number = g.L,
    R: number = g.R;
  let x: number = g.home,
    dir = 1,
    frames: Frame[] = [],
    start = 0,
    pose: Sheet = "rise",
    frame = 3,
    story: Story | "" = "",
    last: Story | "" = "",
    due = 4,
    pet = -10,
    asleep = false,
    planX = 0,
    time = 0,
    fly: { a: number; z: number; sign: number } | null = null,
    look: [number, number] | null = null,
    lookUntil = -1,
    watered = -1,
    sleepStart = -1,
    firstStep = true;

  let restingRoot: SVGGElement | null = null;
  const clamp = (v: number) => Math.max(L, Math.min(R, v));
  const seq = (sheet: Sheet, ids: number[], fps = 8) => ids.forEach((i) => frames.push({ sheet, i, len: 1 / fps }));
  const hold = (len: number, sheet: Sheet = "rise", i = 3) => frames.push({ sheet, i, len });

  function motion(sheet: "walk" | "trot" | "stalk" | "pounce", to: number) {
    const [n, fps, stride] = { walk: [8, 8, 105], trot: [6, 12, 134], stalk: [6, 8, 51], pounce: [6, 12, 66] }[sheet];
    const a = planX,
      d = clamp(to) - a;
    if (!d) return;
    const count = sheet === "pounce" ? 6 : Math.max(n / 2, (Math.round((2 * Math.abs(d)) / (stride * s)) * n) / 2);
    for (let i = 0; i < count; i++) frames.push({ sheet, i: i % n, len: 1 / fps, a: a + (d * i) / count, z: a + (d * (i + 1)) / count });
    planX += d;
  }

  function run(action: Story | "auto", target?: number, night = false) {
    if (action === "auto") {
      const opts: Story[] = (["walk", "sniff", "wash", "stretch", "trot", "yawn", "hunt"] as Story[]).filter(
        (n) => n !== last,
      );
      action = opts[Math.floor(Math.random() * opts.length)];
    }
    if (action === "nap" && asleep) action = "wake";
    const lying = pose === "rise" && frame < 2,
      side = ["walk", "trot", "stalk", "stretch", "pounce"].includes(pose);
    if (action !== "pet" || !lying) asleep = false;
    frames = [];
    start = time;
    story = action;
    fly = null;
    pet = -10;
    planX = x;
    if (side) seq("pivot", [3, 2, 1], 12);
    else if (lying && action !== "pet") {
      seq("rise", [1, 2, 3], action === "wake" ? 6 : 8);
      hold(0.16);
    }
    if (action === "pet") {
      pet = time + (side ? 0.25 : 0);
      hold(2.6, "rise", lying ? 0 : 3);
    } else if (action === "wash") {
      seq("groom", [0, 0, 1, 1, 2, 2, 2, 1, 1, 2, 2, 2, 1, 0]);
      hold(0.3);
    } else if (action === "yawn") {
      seq("yawn", [0, 0, 1, 2, 2, 2, 2, 2, 1, 0]);
      hold(0.3);
    } else if (action === "water") {
      // over to the geraniums under Nanna's window, sit until the water comes, dart off and wash
      const spot = clamp(fmt === "mobile" ? 782 : 1155);
      if (Math.abs(x - spot) > 20) {
        frames.push({ sheet: "rise", i: 3, len: 0.1, flip: Math.sign(spot - x) });
        seq("pivot", [1, 2, 3]);
        motion(Math.abs(x - spot) > 290 ? "trot" : "walk", spot);
        seq("pivot", [2, 1]);
      }
      hold(Math.max(0.12, 5.02 - frames.reduce((n, f) => n + f.len, 0)));
      frames.push({ sheet: "rise", i: 3, len: 0.1, flip: -1 });
      seq("pivot", [1, 2, 3], 12);
      motion("trot", planX - 133 * s);
      seq("pivot", [2, 1]);
      hold(0.38);
      seq("groom", [0, 0, 1, 1, 2, 2, 1, 0]);
    } else if (action === "wake") hold(0.5);
    else {
      let sign = x > g.home + 30 ? -1 : x < g.home - 30 ? 1 : dir;
      // sniff: along to the neighbour's geraniums and back; nap: home to her step
      if (action === "sniff") target = clamp(fmt === "mobile" ? 787 : 1168);
      if (action === "nap") target = g.home;
      if (target == null) target = clamp(x + sign * (action === "hunt" ? 187 : action === "stretch" ? 0 : fmt === "mobile" ? 290 : 385));
      sign = Math.sign(target - x) || sign;
      if (Math.abs(target - x) > 12 || action === "stretch") {
        frames.push({ sheet: "rise", i: 3, len: 0.12, flip: sign });
        seq("pivot", [1, 2, 3]);
        if (action === "hunt") {
          fly = { a: x, z: target, sign };
          if (night) {
            // the moth comes down from the lantern to her as she walks, and goes back up
            hold(0.55, "pivot", 3);
            motion("walk", target);
            hold(0.55, "pivot", 3);
          } else {
            motion("stalk", target - sign * 66 * s);
            hold(0.36, "stalk", 0);
            motion("pounce", target);
            hold(0.23, "pounce", 5);
          }
        } else if (action === "stretch") seq("stretch", [0, 1, 2, 3, 3, 3, 3, 3, 3, 2, 1, 0]);
        else motion(action === "trot" ? "trot" : "walk", target);
        seq("pivot", [2, 1]);
        hold(0.25);
      }
      if (action === "sniff") hold(1.7);
      if (action === "nap") {
        // A short weight shift, folded legs, chest settling, then eyes shut.
        hold(0.125);
        hold(0.208, "rise", 2);
        hold(0.208, "rise", 1);
        hold(0.125, "rise", 0);
      }
    }
    if (!["call", "pet", "nap", "wake"].includes(action)) last = action;
    due = time + 20;
  }

  function advance(night: boolean, tired: boolean, still: boolean, t: number, water: number) {
    while (frames.length) {
      const f = frames[0],
        u = Math.min(1, (time - start) / f.len);
      pose = f.sheet;
      frame = f.i;
      if (f.flip) dir = f.flip;
      if (f.a != null && f.z != null) x = f.a + (f.z - f.a) * u;
      if (u < 1) return;
      start += f.len;
      frames.shift();
      if (!frames.length) {
        fly = null;
        if (story === "nap") {
          asleep = true;
          sleepStart = time;
        } else if (!(story === "pet" && frame === 0)) {
          pose = "rise";
          frame = 3;
        }
      }
    }
    if (still) return;
    // the day's games are done: she goes home and sleeps
    if (tired) {
      if (!asleep && story !== "nap") run("nap");
      return;
    }
    if (asleep) {
      run("wake");
      return;
    }
    // Nanna starts watering at `water` in this loop: Daisy sets off 1.5 s before, if she's free
    const loopStart = time - t;
    if (water >= 0 && !frames.length && watered !== loopStart && t >= water - 1.5 && t < water) {
      watered = loopStart;
      run("water");
      return;
    }
    if (time >= due) run(last ? "auto" : "walk", undefined, night);
  }

  /**
   * By day, the butterfly she stalks, which gets away when she pounces; by night, the moth that circles
   * the lantern and comes down to her when she hunts. It keeps flying while she sleeps.
   */
  function insects(els: WalkEls, night: boolean, lamp: [number, number]) {
    if (els.fly && night) {
      const [lx, ly] = lamp;
      let u = lx + 43 * Math.cos(3 * time),
        v = ly + 48 * Math.sin(2 * time);
      if (fly) {
        const k = Math.max(0, Math.min(1, Math.abs((x - fly.a) / (fly.z - fly.a || 1)))),
          up = Math.sin(k * Math.PI);
        u = lx + (fly.z - lx) * up + 26 * Math.cos(time * 7);
        v = ly + (g.y - 145 * s - ly) * up + 15 * Math.sin(time * 8);
      }
      // as big as Codex drew it (about 30 units across): the live butterflies are half his size
      els.fly.setAttribute("transform", `translate(${u.toFixed(1)},${v.toFixed(1)}) scale(1.3)`);
      els.flyWing?.setAttribute("transform", `scale(${(0.16 + 0.84 * Math.abs(Math.cos(time * 13))).toFixed(3)},1)`);
      els.flyWing?.firstElementChild?.setAttribute("fill", "#ffefd2");
    } else if (els.fly) {
      els.flyWing?.firstElementChild?.setAttribute("fill", "#f3d36b");
      if (!fly) els.fly.setAttribute("transform", "translate(-300,-300)");
      else {
        let u = fly.z,
          v = g.y - 109 * s + Math.sin(time * 9) * 10;
        if (pose === "pounce" || (pose === "pivot" && Math.abs(x - fly.z) < 15)) {
          const k = pose === "pounce" ? (frame + 1) / 6 : 1;
          v -= k * 185 * s;
          u += k * fly.sign * 82 * s;
        }
        els.fly.setAttribute("transform", `translate(${u.toFixed(1)},${v.toFixed(1)})`);
        els.flyWing?.setAttribute("transform", `scale(${(0.25 + 0.75 * Math.abs(Math.sin(time * 13))).toFixed(3)},1)`);
      }
    }
  }

  return {
    /** The part of the artboard the screen shows (the home page crops the street). */
    bounds(left: number, right: number) {
      const m = 120 * g.s;
      L = Math.max(g.L, left + m);
      R = Math.min(g.R, right - m);
      if (R < L) L = R = g.home;
      if (!frames.length) x = clamp(x);
    },
    /** A tap at (u, v) on the artboard: on her, a purr; on the pavement, she comes. */
    tap(u: number, v: number) {
      const k = g.s; // at Codex's scale, so she is as easy to tap as before
      if (Math.abs(x - u) < 112 * k && v > g.y - 230 * k && v < g.y + 32 * k) run("pet");
      else if (v >= g.y - 105 * k * 1.6) run("call", clamp(u));
    },
    lookAt(u: number, v: number) {
      look = [u, v];
      lookUntil = time + 2.5;
    },
    step(els: WalkEls, opts: { clock: number; t: number; /** when Nanna starts watering in this loop, or -1 */ water: number; night: boolean; tired: boolean; still: boolean; bell: [number, number]; lamp: [number, number] }) {
      time = opts.clock;

      // On a format swap the scene clock carries on. Do not replay sleep on rotation.
      const resumeAsleep = firstStep && opts.tired && time > 0;
      firstStep = false;
      if (opts.still || resumeAsleep) {
        // reduced motion: on her step, sitting (or lying asleep), no stories
        frames = [];
        x = g.home;
        pose = "rise";
        frame = opts.tired ? 0 : 3;
        asleep = opts.tired;
        story = "";
        fly = null;
        pet = -10;
        sleepStart = time;
      }
      advance(opts.night, opts.tired, opts.still, opts.t, opts.water);
      const front = pose === "rise" || pose === "groom" || pose === "yawn" || (pose === "pivot" && frame === 0);
      const sx = (front ? 1 : dir) * s;
      // Keep the paws fixed at local y=0. Ease between the four existing poses.
      const settling = story === "nap" && pose === "rise" && frames.length > 0 && frames.length <= 4;
      const rising = story === "wake" && pose === "rise" && (frame === 1 || frame === 2);
      let height = 1, lean = 0;
      if (settling || rising) {
        const t = Math.max(0, Math.min(1, (time - start) / frames[0].len));
        const u = rising ? 1 - t : t;
        if (frame === 3) { lean = -0.06 * u; height = 1 - 0.026 * u; }
        if (frame === 2) { lean = 0.13 - 0.17 * u; height = 0.956 - 0.106 * u; }
        if (frame === 1) { lean = 0.06 * (1 - u); height = 1.13 - 0.13 * u; }
      }
      const breathe = opts.still || pose !== "rise" || frames.length ? 1 :
        asleep ? 1 + 0.007 * Math.sin((time - sleepStart) * Math.PI * 2 / 4.5) : 1 + 0.009 * Math.sin(time * 2);
      const sniff = story === "sniff" && pose === "rise" && frame === 3 && frames.length === 1 ? 1 + 0.03 * Math.abs(Math.sin(time * 6)) : 1;
      // Only breathing changes between ticks of an uninterrupted nap.
      const resting = asleep && !frames.length && !opts.still;
      const transform = `translate(${x.toFixed(1)},${g.y}) scale(${sx.toFixed(3)},${(s * breathe * sniff * height).toFixed(4)})` +
        (lean ? ` matrix(1 0 ${lean.toFixed(4)} 1 0 0)` : "");
      if (els.root?.getAttribute("transform") !== transform) els.root?.setAttribute("transform", transform);
      if (resting && restingRoot === els.root) return insects(els, opts.night, opts.lamp);
      restingRoot = resting ? els.root : null;
      els.shadow?.setAttribute("rx", pose === "rise" && frame === 3 ? "53" : "79");
      for (const n of SHEET_NAMES) {
        const cell = els.cells[n];
        if (!cell) continue;
        if (n !== pose) {
          if (cell.style.display !== "none") cell.style.display = "none";
          continue;
        }
        const { cols } = SHEETS[n];
        if (cell.style.display) cell.style.display = "";
        const box = `${(frame % cols) * 256} ${Math.floor(frame / cols) * 256} 256 256`;
        if (cell.getAttribute("viewBox") !== box) cell.setAttribute("viewBox", box);
      }
      // her eyes, over the drawing's, so they can look about and blink; only sitting or lying face-on
      const age = time - pet;
      const purring = age >= 0 && age < 2.6;
      const faceOn = pose === "rise" && (frame === 0 || frame === 3);
      if (els.eyes) els.eyes.style.display = faceOn ? "" : "none";
      if (faceOn) {
        const at = frame === 0 ? EYES.lie : EYES.sit;
        let target: [number, number];
        if (look && time < lookUntil) target = look;
        else if (opts.t > 14 && opts.t < 17.6) target = opts.bell;
        else if (opts.night) target = opts.lamp;
        else target = [g.home + 320 * Math.sin(time * 0.9), g.y - 122];
        const dx = target[0] - x,
          dy = target[1] - g.y + (frame === 0 ? 86 : 141) * s,
          l = Math.max(60, Math.hypot(dx, dy));
        const shut = asleep || (settling && frame === 0) || (purring && front) || time % 5.3 > 5.16;
        at.forEach(([u, v], k) => {
          els.scleras[k]?.setAttribute("cx", String(u));
          els.scleras[k]?.setAttribute("cy", String(v));
          const p = els.pupils[k];
          if (p) {
            p.setAttribute("cx", (u + ((dx / l) * 3) / (sx < 0 ? -1 : 1)).toFixed(2));
            p.setAttribute("cy", (v + (dy / l) * 2).toFixed(2));
            p.setAttribute("rx", opts.night ? "6" : "3.1");
          }
          const lid = els.lids[k];
          if (lid) {
            lid.style.display = shut ? "" : "none";
            lid.setAttribute("transform", `translate(${u},${v})`);
          }
        });
      }
      // hearts while she purrs
      els.hearts.forEach((h, i) => {
        if (!h) return;
        const p = (age - 0.15 - i * 0.4) / 1.35;
        if (!purring || p < 0 || p > 1) return h.setAttribute("opacity", "0");
        h.setAttribute("opacity", Math.sin(p * Math.PI).toFixed(3));
        h.setAttribute("transform", `translate(${((frame === 0 ? 50 : 0) + Math.sin(i * 4 + p * 3) * 25).toFixed(1)},${((frame === 0 ? -145 : -202) - p * 85).toFixed(1)})`);
      });
      insects(els, opts.night, opts.lamp);
    },
  };
}
export type Walker = ReturnType<typeof createWalker>;
