import { bowlBack, bowlFront } from "../cat/bowl";
import { WalkingCat } from "../cat/walking-cat";

/** sit: where she belongs; up: getting up and turning to the way she goes; run; walk: up to the bowl; eat; down: sitting down again. */
type Mode = "sit" | "up" | "run" | "walk" | "eat" | "down";

/** How far before her bowl she stops running, in her units: her longest stride must end short of it. Then she walks up to it. */
const GAP = -50;
/** From the middle of her to the middle of the bowl while she eats. */
const BOWL = 122;
/** Her feet are .875 of the way down her box; the spot is a little below them. */
const FEET = 0.905;
/** Her meal: until this second, how low her head is, eyes shut, chewing. She sniffs, eats, looks up to chew, and eats again. */
const MEAL = [
  [0.3, 0, 0, 0],
  [0.85, 0.5, 0, 0],
  [1.1, 0.42, 0, 0],
  [2.9, 1, 1, 1],
  [3.9, 0.12, 0, 0.8],
  [5.4, 1, 1, 1],
  [6.3, 0.1, 1, 0.7],
  [6.75, 0, 0, 0],
];
const ease = (u: number) => u * u * (3 - 2 * u);
type Way = -1 | 1;
const sign = (v: number, otherwise: Way): Way => (v ? (v < 0 ? -1 : 1) : otherwise);

/**
 * Slides between the home page's two sections (HomeTabs.tsx), with the cat running along. The page's own scrolling does the moving, so a
 * finger, a wheel and a tap all work the same way; she is placed from where it has got to. She always faces the way she goes: whatever she
 * is doing, a change of direction makes her turn round first. With reduced motion she is simply there.
 */
export class Slide {
  readonly cat: WalkingCat;
  private duo: HTMLElement;
  private sc: HTMLElement;
  private box: HTMLElement;
  private bowls: HTMLElement[];
  private tabs: HTMLElement[];
  private panels: HTMLElement[];
  private marks: HTMLElement[];
  private edges: HTMLElement[];
  private calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  private off = new AbortController();
  private sizes: ResizeObserver;
  private seen: IntersectionObserver;
  private dead = false;
  private frame = 0;
  private last = 0;
  private doze = 0;

  // the page: its width, where she sits in each section, how low, her size; how far along (0 to 1), and the section it rests on
  private w = 1;
  private spots = [0, 0];
  private y = 0;
  private size = 1;
  private p = 0;
  private lastP = 0;
  private rest = 0;
  private auto: { from: number; to: number; t: number; seconds: number } | null = null;
  private held = false;
  private way = 0;
  private idle = 0;

  // her: what she is doing, which way, how far she runs ahead of the page, how far short of her bowl she is
  private mode: Mode = "sit";
  private face: Way = 1;
  private pull = 0;
  private lead = 0;
  private turned = 1;
  private gap = GAP;
  private from = 0;
  private step = 0;
  private meal = 0;
  private bow = 0;
  private bowSpeed = 0;
  private shut = 0;

  /** `quiet` stops the voice, when she gets up. */
  constructor(
    root: HTMLElement,
    private quiet: () => void,
  ) {
    const all = (k: string) => [...root.querySelectorAll<HTMLElement>(`[data-k=${k}]`)];
    [this.duo, this.sc, this.box] = [all("duo")[0], all("scroller")[0], all("cat")[0]];
    [this.bowls, this.tabs, this.panels, this.marks, this.edges] = [all("bowl"), all("tab"), all("panel"), all("spot"), all("edge")];
    this.cat = new WalkingCat(all("seat")[0]);
    this.cat.sleep(true, true);
    this.bowls[0].innerHTML = bowlBack();
    this.bowls[1].innerHTML = bowlFront();
    this.rest = Math.round(this.sc.scrollLeft / (this.sc.clientWidth || 1));
    this.gap = this.rest ? 0 : GAP;
    this.settle();
    this.measure();
    this.listen();

    this.sizes = new ResizeObserver(() => {
      if (this.sc.clientWidth !== this.w) this.fit();
      else if (!this.auto) this.measure();
    });
    for (const e of [this.sc, ...this.panels]) this.sizes.observe(e);
    document.fonts?.ready.then(() => !this.dead && this.measure());
    // the first time the sections are seen: the next one leans in from the edge, once, and she opens an eye
    this.seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        this.seen.disconnect();
        setTimeout(() => {
          if (this.dead || this.rest || this.auto || this.mode !== "sit") return;
          this.edges[1].dataset.hint = "";
          this.cat.stir();
        }, 900);
      },
      { threshold: 0.55 },
    );
    this.seen.observe(this.duo);
  }

  dispose() {
    this.dead = true;
    this.off.abort();
    clearTimeout(this.doze);
    cancelAnimationFrame(this.frame);
    this.sizes.disconnect();
    this.seen.disconnect();
    this.cat.dispose();
  }

  /** Whether she is sitting quietly in that section. */
  seated(section: number) {
    return this.mode === "sit" && !this.auto && this.rest === section;
  }

  private listen() {
    const { sc, tabs, edges } = this;
    const on = <K extends keyof HTMLElementEventMap>(e: HTMLElement, names: K[], f: (ev: HTMLElementEventMap[K]) => void, passive = true) => {
      for (const n of names) e.addEventListener(n, f, { passive, signal: this.off.signal });
    };
    on(sc, ["scroll"], () => {
      if (!this.calm.matches) return this.wake();
      this.p = this.lastP = sc.scrollLeft / this.w;
      const n = Math.round(this.p);
      if (n !== this.rest && Math.abs(this.p - n) < 0.01) this.land(n);
      this.place();
    });
    // a finger or the wheel takes over from the slide
    on(sc, ["pointerdown", "wheel"], (e) => {
      this.held = e.type === "pointerdown";
      this.auto = null;
    });
    on(sc, ["touchend", "touchcancel", "pointerup"], () => {
      this.held = false;
      this.wake();
    });
    tabs.forEach((b, i) => {
      on(b, ["click"], () => this.go(i));
      on(b, ["keydown"], (e) => {
        const n = { ArrowRight: 1, ArrowLeft: 0 }[e.key];
        if (n === undefined) return;
        this.go(n);
        tabs[n].focus({ preventScroll: true });
      });
    });
    edges.forEach((e, i) => {
      on(e, ["click"], () => this.go(i));
      // they lie over the part that scrolls, so a swipe that starts on one is read here
      let start = 0;
      on(e, ["touchstart"], (v) => {
        start = v.changedTouches[0].clientX;
      });
      on(
        e,
        ["touchend"],
        (v) => {
          const moved = v.changedTouches[0].clientX - start;
          if (i ? moved > -24 : moved < 24) return;
          v.preventDefault();
          this.go(i);
        },
        false,
      );
    });
  }

  /** Slides to a section. */
  go(i: number) {
    const at = this.sc.scrollLeft / this.w;
    if (i === this.rest && !this.auto && Math.abs(at - i) < 0.01) return;
    this.quiet();
    if (this.calm.matches) {
      this.sc.scrollLeft = i * this.w;
      this.p = this.lastP = i;
      this.land(i);
      return this.place();
    }
    if (this.auto?.to === i) return;
    this.slide(i);
    this.duo.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  private slide(to: number, wait = 0) {
    const from = this.sc.scrollLeft / this.w;
    this.sc.style.scrollSnapType = "none";
    this.auto = { from, to, t: wait, seconds: (this.w > 800 ? 1.5 : 1.15) * (wait ? 0.35 + 0.65 * Math.abs(to - from) : 1) };
    this.wake();
  }
  /** There at once, with reduced motion. */
  private land(i: number) {
    this.rest = i;
    this.gap = i ? 0 : GAP;
    this.settle();
    this.arrive();
  }

  private measure() {
    this.w = this.sc.clientWidth || 1;
    const r = this.duo.getBoundingClientRect();
    this.size = this.box.offsetWidth;
    this.spots = this.marks.map((e, i) => {
      const s = e.getBoundingClientRect();
      this.y = s.bottom - r.top;
      return s.left - r.left + this.sc.scrollLeft - i * this.w;
    });
    this.p = this.sc.scrollLeft / this.w;
    this.place();
  }
  /** Turning the phone keeps the section that was open. */
  private fit() {
    if (this.auto) {
      this.auto = null;
      this.sc.style.scrollSnapType = "";
      this.rest = Math.round(this.p);
      this.settle();
    }
    this.w = this.sc.clientWidth || 1;
    if (this.mode !== "run" && this.mode !== "up") this.sc.scrollLeft = this.rest * this.w;
    this.measure();
    this.lastP = this.p;
  }
  private place() {
    const { duo, p, y, size, spots } = this;
    duo.style.setProperty("--p", `${p * 100}%`);
    duo.style.setProperty("--y", `${y}px`);
    this.edges[1].style.opacity = String(Math.max(0, 1 - p * 9));
    this.edges[0].style.opacity = String(Math.max(0, 1 - (1 - p) * 9));
    const at = (e: HTMLElement, x: number) => {
      e.style.transform = `translate(${x - size / 2}px,${y - size * FEET}px)`;
    };
    at(this.box, spots[0] + (spots[1] + (this.gap * size) / 256 - spots[0]) * p + this.lead);
    for (const b of this.bowls) at(b, spots[1] + (1 - p) * this.w + (size * BOWL) / 256);
  }
  private settle() {
    this.tabs.forEach((b, i) => {
      b.setAttribute("aria-selected", String(i === this.rest));
      b.tabIndex = i === this.rest ? 0 : -1;
    });
    this.panels.forEach((e, i) => {
      e.inert = i !== this.rest;
    });
    this.edges.forEach((e, i) => e.toggleAttribute("data-off", i === this.rest));
  }
  private arrive() {
    clearTimeout(this.doze);
    this.cat.sleep(false);
    this.doze = window.setTimeout(() => (this.rest ? this.cat.content() : this.cat.sleep()), this.rest ? 350 : 1400);
  }

  private wake() {
    if (this.frame) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }
  private ask(side: -1 | 0 | 1, up: 0 | 1, low: 0 | 1 = 0) {
    this.cat.to = { side, up, low };
  }
  /** One moment of her meal; false when it is over. */
  private eat(dt: number) {
    this.meal += dt;
    const m = MEAL.find((x) => this.meal < x[0]);
    if (!m) return false;
    for (let i = 0, h = dt / 4; i < 4; i++) {
      this.bowSpeed += (110 * (m[1] - this.bow) - 19 * this.bowSpeed) * h;
      this.bow += this.bowSpeed * h;
    }
    this.shut += (m[2] - this.shut) * Math.min(1, dt * 14);
    const chew = m[3] * Math.sin(this.meal * 20) * (Math.abs(this.bow - m[1]) < 0.2 ? 1 : 0);
    const ear = this.meal > 0.85 && this.meal < 1.1 ? Math.sin(this.meal * 50) * 5 : chew * 1.5;
    this.cat.meal = { bow: this.bow, shut: this.shut, chew, tilt: chew * 1.2, wag: Math.sin(this.meal * 2.1) * 5, ear };
    return true;
  }

  private tick = (now: number) => {
    this.frame = 0;
    if (this.dead) return;
    const { sc, cat } = this;
    if (sc.clientWidth !== this.w) this.fit();
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016;
    this.last = now;
    if (this.auto) {
      const a = this.auto;
      a.t += dt;
      const u = Math.min(1, Math.max(0, (a.t - 0.16) / a.seconds));
      sc.scrollLeft = (a.from + (a.to - a.from) * ease(u)) * this.w;
      if (u >= 1) {
        sc.scrollLeft = a.to * this.w;
        this.auto = null;
        sc.style.scrollSnapType = "";
      }
    }
    const p = (this.p = Math.min(1, Math.max(0, sc.scrollLeft / this.w)));
    const d = p - this.lastP;
    this.lastP = p;
    const moving = Math.abs(d) * this.w > 0.4;
    this.idle = moving || this.auto ? 0 : this.idle + dt;
    if (moving) this.way = Math.sign(d);
    // it was sliding, and a finger stopped it half way: it goes on from there, the way the finger went
    if (!this.auto && !this.held && this.idle > 0.06 && sc.style.scrollSnapType === "none") {
      const i = Math.min(1, Math.max(0, Math.round(p + this.way * 0.25)));
      if (Math.abs(p - i) < 0.004) sc.style.scrollSnapType = "";
      else this.slide(i, 0.16);
    }

    const away = Math.abs(p - this.rest) > 0.008;
    if (this.mode === "sit") this.pull = 0;
    else {
      const still = this.mode === "eat" || this.mode === "walk" || this.mode === "down";
      this.pull = Math.min(0, this.pull + d * this.w * this.face);
      let to = this.face;
      if (this.auto) to = sign(this.auto.to - this.auto.from, this.face);
      else if (still) to = away ? sign(p - this.rest, this.face) : this.face;
      else if (this.pull < -3) to = this.face < 0 ? 1 : -1;
      if (to !== this.face) {
        this.face = to;
        this.pull = 0;
        this.mode = "up";
      }
    }
    if (this.mode === "sit" && (this.auto || away)) {
      this.face = this.auto ? sign(this.auto.to - this.auto.from, 1) : sign(p - this.rest, 1);
      this.mode = "up";
      clearTimeout(this.doze);
      cat.sleep(false);
      this.quiet();
    }
    const body = () => cat.s.body[0] * this.face;
    this.turned += ((body() > 0.15 ? this.face : this.turned) - this.turned) * Math.min(1, dt * 9);
    const unit = this.size / 256;
    const was = this.lead + this.gap * unit * p;
    this.lead = this.turned * Math.min(110, this.w * 0.13) * Math.sin(Math.PI * p);

    if (this.mode === "run" || (this.mode === "up" && body() > 0.3)) this.gap += (GAP - this.gap) * Math.min(1, dt * (p > 0.97 && !this.auto ? 0 : 9));
    if (this.mode === "up") {
      this.ask(this.face, 1);
      if (body() > 0.6) this.mode = "run";
    }
    if (this.mode === "run") {
      this.ask(this.face, 1);
      if (!this.auto && !moving && this.idle > 0.05 && Math.abs(p - Math.round(p)) < 0.006) {
        this.rest = Math.round(p);
        this.settle();
        this.step = 0;
        this.from = this.gap;
        if (!this.rest) this.mode = "down";
        else if (this.face > 0) this.mode = "walk";
        else {
          this.face = 1;
          this.mode = "up";
        }
      }
    }
    if (this.mode === "walk") {
      if (this.leaving(p)) this.mode = "run";
      else {
        cat.near = 1;
        this.step += dt / 0.8;
        this.gap = this.from * (1 - ease(Math.min(1, this.step)));
        if (this.step > 1.1) {
          this.gap = 0;
          this.mode = "eat";
          this.meal = this.bow = this.bowSpeed = this.shut = 0;
        }
      }
    }
    if (this.mode === "eat") {
      if (this.leaving(p)) this.mode = "run";
      else {
        this.ask(1, 1, 1);
        if (cat.s.low[0] > 0.9 && !this.eat(dt)) {
          this.mode = "down";
          this.step = 0;
        }
      }
    }
    if (this.mode === "down") {
      if (this.leaving(p)) this.mode = "run";
      else {
        this.step += dt;
        if (this.rest && this.step < 0.2) this.ask(1, 1);
        else {
          this.ask(0, 0);
          if (this.step > 0.75) {
            this.mode = "sit";
            this.arrive();
          }
        }
      }
    }
    if (this.mode !== "walk") cat.near = 0;
    if (this.mode !== "eat") {
      const k = Math.exp(-dt * 12);
      for (const n of Object.keys(cat.meal) as (keyof typeof cat.meal)[]) cat.meal[n] *= k;
    }
    // crouching, her head is over the bowl: its back goes behind her
    this.bowls[0].style.zIndex = cat.s.low[0] > 0.1 ? "0" : "";
    cat.far += (Math.abs(d * this.w + d * (this.spots[1] - this.spots[0]) + this.lead + this.gap * unit * p - was) / this.size) * 256;
    this.place();
    if (this.mode !== "sit" || this.auto || moving || (sc.style.scrollSnapType === "none" && !this.held)) this.frame = requestAnimationFrame(this.tick);
    else {
      this.lead = 0;
      this.place();
    }
  };
  /** Whether the page is going somewhere, or has. */
  private leaving(p: number) {
    return !!this.auto || Math.abs(p - this.rest) > 0.008;
  }
}
