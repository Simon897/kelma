/**
 * The pop-up dictionary's 3D book, always open (the user, 2026-12-23). On a phone it is a flip-over notepad, with rings
 * along its top that the pages turn over; on a larger screen an open book, two pages and a fold between them. The word
 * stands at the back of it in thick card letters that fold up and down as a real pop-up does.
 *
 * No React and no text in here: PopupDictionary.tsx loads this file on its own once the page has settled, tells it
 * which word to stand up, and hands it the HTML page to lay on the paper. It draws only while something moves.
 *
 * Units: 40 px on the screen at the page's far edge. Colours are the tokens in app/globals.css.
 */
import {
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Path,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Ray,
  RepeatWrapping,
  Scene,
  ShadowMaterial,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
} from "three";
import LETTERS from "./letters.json";

export type PopLetter = { /** the letter, in capitals */ c: string; /** its place in the word's root, or -1 */ root: number };
export type PopWord = { letters: PopLetter[]; /** the root, so that its letters stay standing between words of one family */ rootKey: string };
/** type: letters follow the typing; family: the root's letters stay; turn: a page turns first. */
export type PopChange = "type" | "family" | "turn";
export type PopLight = { hour: number; sunrise: number; sunset: number };

const PX = 40;
const DEG = Math.PI / 180;
/** The page slopes towards the reader, like a book on a stand. */
const SLOPE = 20 * DEG;
/** How far a letter swings up from lying on the page: about upright, seen by the reader. */
const UP = 113 * DEG;
/** How steeply the reader looks down on it. */
const LEAN = 28 * DEG;

export const token = (name: string) => new Color(getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim() || "#888");
export const mix = (a: Color, b: Color, t: number) => a.clone().lerp(b, t);
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (v: number, lo: number, hi: number) => {
  const t = clamp((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

/** A value that moves like something with weight. */
export class Spring {
  v = 0;
  target: number;
  constructor(
    public x: number,
    private k: number,
    private c: number,
  ) {
    this.target = x;
  }
  step(dt: number) {
    this.v += (this.k * (this.target - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
  }
  snap(x = this.target) {
    this.x = this.target = x;
    this.v = 0;
  }
  get still() {
    return Math.abs(this.v) < 0.002 && Math.abs(this.target - this.x) < 0.0008;
  }
}

/* ---------- shapes ---------- */

type Glyph = { width: number; shapes: Shape[]; low: number; /** more than 1 with a dot or an accent */ high: number };
const glyphs = new Map<string, Glyph | null>();

/** A letter's outline as shapes, one unit tall, standing on 0. */
function glyph(c: string): Glyph | null {
  const known = glyphs.get(c);
  if (known !== undefined) return known;
  const raw = (LETTERS as unknown as Record<string, [number, string]>)[c];
  if (!raw) {
    glyphs.set(c, null);
    return null;
  }
  const rings: { path: Path; area: number }[] = [];
  let low = 0;
  let high = 1;
  for (const ring of raw[1].split("Z").filter(Boolean)) {
    const path = new Path();
    for (const [, k, args] of ring.matchAll(/([MLQ])([^MLQ]*)/g)) {
      const a = args.trim().split(/\s+/).map(Number);
      if (k === "M") path.moveTo(a[0], a[1]);
      else if (k === "L") path.lineTo(a[0], a[1]);
      else path.quadraticCurveTo(a[0], a[1], a[2], a[3]);
    }
    const pts = path.getPoints(5);
    low = Math.min(low, ...pts.map((p) => p.y));
    high = Math.max(high, ...pts.map((p) => p.y));
    let area = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      area += p.x * q.y - q.x * p.y;
    });
    rings.push({ path, area });
  }
  // the font draws solid parts clockwise and holes the other way; parts may overlap, as card does
  const solid = rings.filter((r) => r.area < 0);
  const shapes = solid.map(({ path }) => {
    const s = new Shape();
    s.curves = path.curves;
    s.currentPoint = path.currentPoint;
    const outline = path.getPoints(5);
    for (const hole of rings) if (hole.area > 0 && inside(hole.path.getPoints(2)[0], outline)) s.holes.push(hole.path);
    return s;
  });
  const g = { width: raw[0], shapes, low, high };
  glyphs.set(c, g);
  return g;
}

function inside(p: Vector2, ring: Vector2[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

const LETTER_DEPTH = 0.17;
/** How far the notepad's holes are from its top edge. */
const RINGS = 0.42;
const letterGeo = new Map<string, BufferGeometry>();
function letterGeometry(c: string): BufferGeometry | null {
  const known = letterGeo.get(c);
  if (known) return known;
  const g = glyph(c);
  if (!g) return null;
  const geo = new ExtrudeGeometry(g.shapes, { depth: LETTER_DEPTH, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.014, bevelSegments: 1, curveSegments: 6 });
  // Q's tail would go through the page: lift it and make it fit
  if (g.low < -0.05) {
    geo.translate(0, -g.low, 0);
    geo.scale(1, 1 / (1 - g.low), 1);
  }
  geo.translate(0, 0, -LETTER_DEPTH);
  // the whole of a letter can be tapped, its gaps too
  geo.computeBoundingBox();
  geo.boundingBox!.expandByScalar(0.05);
  letterGeo.set(c, geo);
  return geo;
}

/** A slab lying down with its top at 0, from the far edge towards the reader, its two near corners rounded. */
function slab(w: number, l: number, thick: number, r: number) {
  const s = new Shape();
  s.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, l - r);
  s.quadraticCurveTo(w / 2, l, w / 2 - r, l).lineTo(-w / 2 + r, l);
  s.quadraticCurveTo(-w / 2, l, -w / 2, l - r).closePath();
  return new ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 8 }).rotateX(Math.PI / 2);
}

/** Repeatable "chance", so the paper always has the same grain. */
const chance = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

/* ---------- paper ---------- */

export function drawn(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Fibres and specks, light enough to multiply into a colour. */
export function grain(strength: number, fibres: number) {
  return drawn(256, 256, (g) => {
    const rand = chance(7);
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 255 - rand() * strength;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < fibres; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const a = rand() * Math.PI * 2;
      const l = 5 + rand() * 12;
      g.strokeStyle = rand() > 0.5 ? "rgb(255 255 255 / .4)" : `rgb(70 55 30 / ${0.03 + strength / 700})`;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l);
      g.stroke();
    }
  });
}

/* ---------- the book ---------- */

type Letter = {
  c: string;
  root: number;
  group: Group;
  face: MeshLambertMaterial;
  side: MeshLambertMaterial;
  mesh: Mesh;
  x: Spring;
  stand: Spring;
  tint: Spring;
  wait: number;
  leaving: boolean;
  yaw: number;
};

export interface Popup {
  setWord(word: PopWord, change: PopChange): void;
  setLight(light: PopLight): void;
  setVisible(on: boolean): void;
  resize(): void;
  /** the word test: a page turns, in so many seconds */
  flip(seconds: number): void;
  /** the word test: how full the book is, from 0 to 1 */
  fill(share: number): void;
  dispose(): void;
}

export interface PopupOptions {
  canvas: HTMLCanvasElement;
  /** the HTML laid on the page */
  page: HTMLElement;
  /** reduced motion: nothing moves */
  still: boolean;
  /** the standing word was tapped */
  onTap: () => void;
  onLost: () => void;
  /**
   * The word test's book (components/wordtest/): the notepad on every screen, standing `top` px from the canvas's top
   * (nothing is above it), a little narrower, and with a thickness of its own (`fill`).
   */
  counter?: { top: number };
}

export function createPopup({ canvas, page, still, onTap, onLost, counter }: PopupOptions): Popup {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearAlpha(0);

  const col = {
    cream: token("limestone-50"),
    page: token("limestone-50"),
    stone1: token("limestone-100"),
    stone2: token("limestone-200"),
    stone3: token("limestone-300"),
    stone4: token("limestone-400"),
    ink: token("ink"),
    sea: token("sea"),
    sun: token("tile-present"),
    book: token("book"),
    bookDeep: token("book-deep"),
    soil: token("soil"),
  };

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 1, 200);
  const hemi = new HemisphereLight(0xffffff, 0xffffff, 1);
  const fill = new AmbientLight(0xffffff, 1);
  const key = new DirectionalLight(0xffffff, 2);
  key.castShadow = true;
  scene.add(hemi, fill, key, key.target);

  const paper = grain(13, 260);
  const felt = grain(74, 2600);
  const layers = drawn(4, 32, (g) => {
    for (let y = 0; y < 32; y++) {
      g.fillStyle = y % 8 < 2 ? "#c9b98f" : y % 8 === 5 ? "#efe6d0" : "#fff";
      g.fillRect(0, y, 4, 1);
    }
  });
  paper.colorSpace = felt.colorSpace = layers.colorSpace = SRGBColorSpace;

  const skin = (color: Color, map: Texture, bump = 0.6) => new MeshLambertMaterial({ color, map, bumpMap: map, bumpScale: bump });

  const book = new Group();
  scene.add(book);
  const shade = new ShadowMaterial({ color: col.ink, opacity: 0.11 });
  const ground = new Mesh(new PlaneGeometry(200, 200), shade);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* sizes, set by resize() */
  let w = 0;
  let h = 0;
  let W = 10;
  /** how far the page reaches towards the reader */
  let L = 9;
  let phone = true;
  /** how thick the pages are, all together */
  let thick = 0.42;
  /** the word test's book: this thick with every word in it, and as thick as `full` now */
  const MOST = 1.5;
  let full = 0.42;
  /** where the page's far edge is on the canvas, in px */
  let spine = 260;
  let dist = 40;
  let textBox = { top: 2.4, bottom: 8, side: 0.4, w: 300, h: 200 };

  let built: Group[] = [];
  const into = new Matrix4();
  const letterRow = new Group();
  book.add(letterRow);

  /** the page that turns: so many strips, bent as it rolls */
  const STRIPS = 56;
  const sheet = new Mesh(new PlaneGeometry(1, 1, 1, STRIPS), new MeshLambertMaterial({ color: col.page, map: paper, side: DoubleSide, transparent: true, emissive: col.stone4, emissiveIntensity: 0.12 }));
  sheet.castShadow = sheet.receiveShadow = true;
  sheet.visible = false;
  sheet.frustumCulled = false;
  book.add(sheet);

  function scrap(g: Group) {
    g.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      if (o instanceof InstancedMesh) o.dispose();
      o.geometry.dispose();
      for (const m of [o.material].flat() as Material[]) m.dispose();
    });
    g.removeFromParent();
  }

  const mesh = (geo: BufferGeometry, mat: Material | Material[], cast = true, receive = true) => {
    const m = new Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  };
  /** Gives a flat piece's texture a steady size in units, whatever its shape; `top`: another for what faces up. */
  const uvBox = (geo: BufferGeometry, size: number, top = size) => {
    const p = geo.attributes.position;
    const n = geo.attributes.normal;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const up = Math.abs(n.getY(i)) > 0.5;
      uv[i * 2] = (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / (up ? top : size);
      uv[i * 2 + 1] = up ? p.getZ(i) / top : p.getY(i) / size;
    }
    geo.setAttribute("uv", new BufferAttribute(uv, 2));
    return geo;
  };

  /** The notepad: a pad with rounded corners on its cover, held by a row of rings. */
  function pad(to: Group) {
    const edge = new MeshLambertMaterial({ color: col.stone1, map: layers });
    const top = new MeshLambertMaterial({ color: col.page, map: paper });
    const board = mesh(uvBox(slab(W + 0.44, L + 0.4, 0.2, 0.6), 3), skin(col.book.clone(), felt, 2));
    board.position.set(0, -thick, -0.18);
    to.add(mesh(uvBox(slab(W, L, thick, 0.45), 0.26, 6), [top, edge]), board);

    // two loops of wire through each hole
    const n = Math.round(W / 0.66);
    const ring = new InstancedMesh(new TorusGeometry(0.42, 0.05, 8, 32).rotateY(Math.PI / 2), new MeshLambertMaterial({ color: mix(col.stone4, col.soil, 0.6) }), n * 2);
    const hole = new InstancedMesh(new CircleGeometry(0.15, 20).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: mix(col.soil, col.ink, 0.6) }), n);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * ((W - 0.3) / n);
      ring.setMatrixAt(i * 2, into.makeTranslation(x - 0.075, 0.1, 0));
      ring.setMatrixAt(i * 2 + 1, into.makeTranslation(x + 0.075, 0.1, 0));
      hole.setMatrixAt(i, into.makeTranslation(x, 0.006, RINGS));
    }
    ring.castShadow = true;
    to.add(ring, hole);
  }

  /** How the open book's pages lie: down into the fold, and a little lower at the outer edges. */
  const lie = (x: number) => (phone ? 0 : -0.5 * Math.exp(-((Math.abs(x) / 0.75) ** 1.3)) - 0.12 * (Math.abs(x) / (W / 2)) ** 4);

  /** The open book: two pages that dip into the fold between them, on a cover with a spine. */
  function openBook(to: Group) {
    // more strips near the fold, where the paper bends
    const across = (geo: BufferGeometry, put: (p: BufferAttribute, i: number, x: number) => void) => {
      const p = geo.attributes.position as BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const t = p.getX(i);
        put(p, i, (Math.sign(t) * t * t * W) / 2);
      }
      geo.computeVertexNormals();
      return geo;
    };
    const flat = new PlaneGeometry(2, L, 80, 1).rotateX(-Math.PI / 2).translate(0, 0, L / 2);
    const shades = new Float32Array(flat.attributes.position.count * 3);
    across(flat, (p, i, x) => {
      p.setXYZ(i, x, lie(x), p.getZ(i));
      const c = mix(new Color(1, 1, 1), col.stone4, 0.75 * Math.exp(-((Math.abs(x) / 0.5) ** 1.1)));
      shades.set([c.r, c.g, c.b], i * 3);
    });
    flat.setAttribute("color", new BufferAttribute(shades, 3));
    const pages = mesh(uvBox(flat, 6), new MeshLambertMaterial({ color: col.page, map: paper, vertexColors: true }), false);
    // the near edge: every page follows the curve
    const near = across(new PlaneGeometry(2, 1, 80, 1), (p, i, x) => p.setXYZ(i, x, p.getY(i) > 0 ? lie(x) : -thick, L));
    const edge = new MeshLambertMaterial({ color: col.stone1, map: layers.clone() });
    edge.map!.repeat.set(1, 2.3);
    to.add(pages, mesh(near, edge, false));

    const half = W / 2 + 0.22 - 0.4;
    for (const side of [-1, 1]) {
      const board = mesh(uvBox(new BoxGeometry(half, 0.2, L + 0.44), 3), skin(col.book.clone(), felt, 2));
      board.position.set(side * (0.4 + half / 2), -thick - 0.1, L / 2);
      to.add(board);
    }
    const back = mesh(uvBox(new BoxGeometry(0.84, 0.16, L + 0.4), 3), skin(col.bookDeep.clone(), felt, 2));
    back.position.set(0, -thick - 0.16, L / 2);
    to.add(back);
  }

  function build() {
    built.forEach(scrap);
    built = [];
    const front = new Group();
    book.add(front);
    built.push(front);
    if (phone) pad(front);
    else openBook(front);

    (sheet.geometry as BufferGeometry).dispose();
    sheet.geometry = new PlaneGeometry(1, 1, 1, STRIPS); // laid out in pose()
    paintLight();
  }

  /* ---------- light: Malta's clock ---------- */

  let light: PopLight = { hour: 12, sunrise: 6, sunset: 18 };
  function paintLight() {
    const { hour, sunrise, sunset } = light;
    const day = smooth(hour, sunrise - 0.5, sunrise + 1.2) * (1 - smooth(hour, sunset - 1.2, sunset + 0.6));
    const t = clamp((hour - sunrise) / (sunset - sunrise)); // 0 at sunrise, 1 at sunset
    const low = Math.pow(Math.abs(t * 2 - 1), 2.2) * smooth(day, 0.02, 0.5); // near either end of the day
    const night = 1 - day;

    // from the left in the morning, the right in the evening; the lantern's side at night
    const side = night > 0.6 ? 0.7 : lerp(-1, 1, t);
    const height = lerp(lerp(1.5, 0.72, low), 1.15, night);
    key.position.set(side * 13, height * 11, 19);
    key.color.copy(mix(mix(new Color("#fff6e4"), col.sun, low * 0.42), mix(col.sun, col.cream, 0.35), night));
    key.intensity = lerp(2.35, 2, night);
    hemi.color.copy(mix(col.cream, col.sea, night * 0.35));
    hemi.groundColor.copy(mix(col.stone2, col.soil, 0.4));
    hemi.intensity = lerp(0.5, 0.4, night);
    fill.intensity = lerp(1.05, 1.2, night);
  }

  /* ---------- letters ---------- */

  const letters: Letter[] = [];
  /** the cream letters' cut edge, dark enough to draw their outline on the beige */
  const cut = mix(col.stone4, col.soil, 0.45);
  const cap = new Spring(1.5, 150, 21);
  const tabGeo = new BoxGeometry(1, 0.02, 0.13);
  tabGeo.translate(0.5, 0.01, 0.065);

  function addLetter({ c, root }: PopLetter, x: number, wait: number): Letter | null {
    const geo = letterGeometry(c);
    if (!geo) return null;
    const face = skin(col.cream.clone(), paper.clone());
    face.map!.repeat.set(0.9, 0.9);
    const side = new MeshLambertMaterial({ color: cut.clone(), map: layers.clone() });
    side.map!.repeat.set(1, 1 / LETTER_DEPTH);
    const m = mesh(geo, [face, side]);
    const group = new Group();
    group.add(m);
    const tab = mesh(tabGeo, side, false);
    tab.name = "tab";
    tab.scale.x = glyph(c)!.width * 0.8;
    tab.position.x = glyph(c)!.width * 0.1;
    const holder = new Group();
    holder.add(group, tab);
    letterRow.add(holder);
    const l: Letter = { c, root, group: holder, face, side, mesh: m, x: new Spring(x, 150, 20), stand: new Spring(0, 150, 13.5), tint: new Spring(0, 60, 15), wait, leaving: false, yaw: (Math.random() - 0.5) * 5 * DEG };
    m.userData.letter = l;
    letters.push(l);
    return l;
  }
  function dropLetter(l: Letter) {
    l.group.removeFromParent();
    l.face.map?.dispose();
    l.face.dispose();
    l.side.map?.dispose();
    l.side.dispose();
    letters.splice(letters.indexOf(l), 1);
  }

  const GAP = 0.055;
  /** the tallest a word stands, on a phone and on a larger screen */
  const TALL = [3.2, 5];
  /** how far in front of the page's far edge a word stands: a small one close to it, clear of the pale paper */
  const place = (size: number) => (phone ? RINGS + 0.7 + 0.08 * size : 0.12 + 0.22 * size);
  let word: PopWord = { letters: [], rootKey: "" };
  function layout() {
    const list = word.letters.filter((l) => glyph(l.c));
    const widths = list.map((l) => glyph(l.c)!.width);
    const total = widths.reduce((s, v) => s + v + GAP, -GAP);
    const size = Math.min((W * (phone ? 0.9 : 0.86)) / Math.max(total, 0.5), TALL[phone ? 0 : 1] / Math.max(1, ...list.map((l) => glyph(l.c)!.high - 0.08)));
    let x = -total / 2;
    return { size, list: list.map((l, i) => ({ ...l, x: (x += i ? widths[i - 1] + GAP : 0) })) };
  }

  /** The standing letters from left to right: after a family has played, they were not made in that order. */
  const inLine = () => letters.filter((l) => !l.leaving).sort((a, b) => a.x.target - b.x.target);

  let turning: { t: number } | null = null;
  /** seconds a page takes to turn: the book's has further to go */
  let quick = 0;
  const turnTime = () => quick || (phone ? 0.7 : 0.85);

  function setWord(next: PopWord, change: PopChange) {
    const same = next.rootKey === word.rootKey;
    word = next;
    const { size, list } = layout();
    cap.target = size;
    const free = inLine();
    const used = new Set<Letter>();
    const turn = change === "turn" && !still && w > 0;
    if (turn) turning = { t: 0 };
    const hold = turn ? 0.71 * turnTime() : change === "family" ? 0.16 : 0;
    let nth = 0;
    list.forEach((slot, i) => {
      const kept =
        change === "turn"
          ? undefined
          : change === "family" && same && next.rootKey
            ? slot.root >= 0 && free.find((l) => l.root === slot.root && l.c === slot.c && !used.has(l))
            : free[i]?.c === slot.c && !used.has(free[i]) && free.slice(0, i).every((l) => used.has(l)) && free[i];
      const l = kept || addLetter(slot, slot.x, hold + nth++ * (change === "type" ? 0.03 : 0.055));
      if (!l) return;
      used.add(l);
      l.root = slot.root;
      l.x.target = slot.x;
      l.tint.target = slot.root >= 0 ? 1 : 0;
      l.stand.target = 1;
    });
    for (const l of free)
      if (!used.has(l)) {
        l.leaving = true;
        l.stand.target = 0;
        l.wait = 0;
      }
    if (still) settle();
    wake();
  }

  /* ---------- moving ---------- */

  const yaw = new Spring(0, 50, 12);
  const pitch = new Spring(0, 50, 12);

  function settle() {
    for (const s of [yaw, pitch, cap]) s.snap();
    for (const l of [...letters]) {
      if (l.leaving) dropLetter(l);
      else {
        l.wait = 0;
        [l.x, l.stand, l.tint].forEach((s) => s.snap());
      }
    }
  }

  function step(dt: number) {
    for (const s of [yaw, pitch, cap]) s.step(dt);
    if (turning) {
      turning.t += dt / turnTime();
      if (turning.t >= 1) turning = null;
    }
    for (const l of [...letters]) {
      if (l.wait > 0) {
        l.wait -= dt;
        continue;
      }
      l.x.step(dt);
      // up first, then the root colours
      if (l.stand.x > 0.85 || l.leaving) l.tint.step(dt);
      // folding down is quick and doesn't bounce off the page
      if (l.leaving) {
        l.stand.x -= dt * lerp(2.5, 7, 1 - clamp(l.stand.x));
        if (l.stand.x <= 0.02) dropLetter(l);
      } else l.stand.step(dt);
    }
  }
  const resting = () =>
    !turning && [yaw, pitch, cap].every((s) => s.still) && letters.every((l) => l.wait <= 0 && !l.leaving && l.stand.still && l.x.still && l.tint.still);

  const at = new Vector3();
  function pose() {
    book.rotation.x = SLOPE; // propped towards the reader
    // a filling book grows upwards: its cover stays where it lies
    const room = counter ? MOST : thick;
    book.position.y = thick - room;
    ground.position.y = -Math.sin(SLOPE) * L - room - 0.2;

    /* the turning page rolls up from its free edge. The notepad's goes over the rings and hangs out of sight behind
       them; the book's goes from the right over the fold, and comes to rest on the left */
    sheet.visible = !!turning;
    if (turning) {
      const t = clamp(turning.t / 0.9);
      const e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
      const long = (phone ? L : W / 2) - 0.05;
      const flat = long * (1 - e); // the part still lying on the page
      const r = lerp(phone ? 0.75 : 0.95, phone ? 0.52 : 0.02, smooth(e, 0.55, 1)); // the roll's size
      const pos = sheet.geometry.attributes.position as BufferAttribute;
      for (let i = 0; i <= STRIPS; i++) {
        let s = (long * i) / STRIPS;
        let y = 0.03;
        let far = s; // from the rings, or from the fold
        if (s > flat) {
          s -= flat;
          const a = Math.min(s / r, Math.PI);
          y += r * (1 - Math.cos(a));
          far = flat + r * Math.sin(a);
          s = Math.max(0, s - Math.PI * r); // past the roll, on its way back
          if (phone) {
            far -= Math.min(s, flat);
            s = Math.max(0, s - flat); // past the rings, on its way down
            const b = Math.min(s / r, Math.PI / 2);
            far -= r * Math.sin(b);
            y -= r * (1 - Math.cos(b)) + Math.max(0, s - (r * Math.PI) / 2);
          } else {
            far -= s;
            y -= 2 * r * smooth(-far, 0, 5); // its end comes down first
          }
        }
        for (const c of [0, 1])
          if (phone) pos.setXYZ(i * 2 + c, (c ? 1 : -1) * (W / 2 - 0.05), y, far);
          else pos.setXYZ(i * 2 + c, far, y + lie(far), c ? L - 0.05 : 0.05);
      }
      pos.needsUpdate = true;
      sheet.geometry.computeVertexNormals();
      // down, it fades: the notepad's behind the rings, the book's into the page it landed on
      const look = sheet.material as MeshLambertMaterial;
      look.opacity = 1 - smooth(turning.t, 0.82, 1);
      look.emissiveIntensity = phone ? 0.12 : 0.12 * (1 - smooth(e, 0.5, 1));
    }

    letterRow.position.set(0, 0.01, place(cap.x));
    for (const l of letters) {
      const s = Math.max(0, l.stand.x);
      l.group.visible = l.wait <= 0;
      l.group.scale.setScalar(cap.x);
      l.group.position.x = l.x.x * cap.x;
      const stand = l.group.children[0] as Group;
      stand.rotation.order = "YXZ";
      const mid = glyph(l.c)!.width / 2;
      // turned a little about its own middle, as if put up by hand
      const turnBy = l.yaw + yaw.x * 0.35;
      stand.rotation.y = turnBy;
      stand.position.set(mid - mid * Math.cos(turnBy), 0, mid * Math.sin(turnBy));
      stand.rotation.x = Math.PI / 2 - UP * s + pitch.x * 0.4;
      stand.scale.set(1, clamp(s * 7, 0.02, 1), 1);
      l.face.color.copy(mix(col.cream, col.book, clamp(l.tint.x)));
      l.side.color.copy(mix(cut, col.bookDeep, clamp(l.tint.x)));
    }

    const theta = LEAN + pitch.x;
    camera.position.set(Math.sin(yaw.x) * Math.cos(theta) * dist, Math.sin(theta) * dist, Math.cos(yaw.x) * Math.cos(theta) * dist);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(w, h, 0, h / 2 - spine, w, h);
    camera.updateMatrixWorld();

    /* the words on the page: real HTML, laid on the paper */
    book.updateMatrixWorld();
    const show = turning ? (turning.t < 0.5 ? 1 - clamp(turning.t / 0.12) : smooth(turning.t, 0.8, 1)) : 1;
    page.style.opacity = show.toFixed(3);
    page.style.visibility = show < 0.02 ? "hidden" : "visible";
    if (show > 0.01) page.style.transform = onPaper();
  }

  function corner(x: number, z: number): [number, number] {
    at.set(x, 0.02, z).applyMatrix4(book.matrixWorld).project(camera);
    return [((at.x + 1) / 2) * w, ((1 - at.y) / 2) * h];
  }
  const corners = () => {
    const X = W / 2 - textBox.side;
    return [corner(-X, textBox.top), corner(X, textBox.top), corner(X, textBox.bottom), corner(-X, textBox.bottom)];
  };
  /** The CSS matrix that lays the HTML page's rectangle on the paper's four corners. */
  function onPaper(): string {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners();
    const dx1 = x1 - x2;
    const dx2 = x3 - x2;
    const dx3 = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2;
    const dy2 = y3 - y2;
    const dy3 = y0 - y1 + y2 - y3;
    const det = dx1 * dy2 - dx2 * dy1;
    const g = (dx3 * dy2 - dx2 * dy3) / det;
    const k = (dx1 * dy3 - dx3 * dy1) / det;
    const a = [(x1 - x0 + g * x1) / textBox.w, (y1 - y0 + g * y1) / textBox.w, g / textBox.w];
    const b = [(x3 - x0 + k * x3) / textBox.h, (y3 - y0 + k * y3) / textBox.h, k / textBox.h];
    return `matrix3d(${[a[0], a[1], 0, a[2], b[0], b[1], 0, b[2], 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(7)).join(",")})`;
  }

  /* ---------- drawing, only while something moves ---------- */

  let frame = 0;
  let last = 0;
  let visible = true;
  function draw() {
    pose();
    renderer.render(scene, camera);
  }
  /**
   * A device that can't keep up gets a simpler picture, a step at a time: fewer pixels, then no shadows. One slow
   * frame (the first, or while the page is busy) isn't enough, and a steady 30 a second (a phone saving its
   * battery, 33 ms apart) is not slow.
   */
  let quality = 0;
  let slow = 0;
  const ratio = () => Math.min(window.devicePixelRatio, [2, 1.5, 1.1, 1][quality]);
  function watch(gap: number) {
    slow = gap > 45 ? slow + 2 : gap > 38 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 16 || quality === 3) return;
    slow = 0;
    quality++;
    renderer.setPixelRatio(ratio());
    if (quality === 3) key.castShadow = false;
  }
  function tick(now: number) {
    frame = 0;
    if (last) watch(now - last);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    for (let left = dt; left > 0; left -= 1 / 120) step(Math.min(left, 1 / 120));
    draw();
    if (resting()) last = 0;
    else if (visible) frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (!w || !visible) return;
    if (still) {
      settle();
      draw();
    } else if (!frame) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height || (r.width === w && r.height === h)) return;
    w = r.width;
    h = r.height;
    // as in the CSS (sm:), where the page's words go from one column to two; the canvas can be a scrollbar narrower
    phone = !!counter || !window.matchMedia("(min-width: 40rem)").matches;
    thick = counter ? MOST : phone ? 0.42 : 0.62; // measured with every page in it
    renderer.setPixelRatio(ratio());
    renderer.setSize(w, h, false);
    const top = counter ? counter.top : phone ? 94 : 108; // clear of the search box, which is taller from 640 px
    camera.fov = phone ? 17 : 16;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dist = h / PX / (2 * Math.tan((camera.fov * DEG) / 2));
    W = Math.min(w * (counter ? 0.82 : phone ? 0.87 : 0.84), 1200) / PX;
    // the tallest word, its thickness too, reaches `top`, and the page fills the room below it
    const tall = TALL[phone ? 0 : 1];
    const letterZ = place(tall);
    const y = (up: number, near: number) => ((up * Math.cos(LEAN) - near * Math.sin(LEAN)) * PX * dist) / (dist - up * Math.sin(LEAN) - near * Math.cos(LEAN));
    spine = top + y(tall - Math.sin(SLOPE) * letterZ, Math.cos(SLOPE) * letterZ - LETTER_DEPTH * tall);
    const front = () => -y(-Math.sin(SLOPE) * (L + 0.22) - thick - 0.16, Math.cos(SLOPE) * (L + 0.22));
    for (let i = 0; i < 6; i++) L = clamp((L * (h - spine - 34)) / front(), counter ? 3.6 : 5, 12);
    const s = Math.max(W, L) * 0.72 + 3;
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 70 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.mapSize.set(phone ? 1536 : 2048, phone ? 1536 : 2048);
    key.shadow.map?.dispose();
    key.shadow.map = null;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
    key.shadow.radius = 2.4;
    key.target.position.set(0, 1, 2);
    if (counter) thick = full;
    build();

    // the HTML page is as large as the paper looks, so its type isn't squashed
    textBox = { ...textBox, top: letterZ + (phone ? 0.75 : 1), bottom: L - (phone ? 0.25 : 0.55), side: phone ? 0.42 : 1.1 };
    const now = [yaw.x, pitch.x];
    yaw.x = pitch.x = 0;
    pose();
    const [a, b, c] = corners();
    textBox.w = Math.round((b[0] - a[0] + (c[0] - corners()[3][0])) / 2);
    textBox.h = Math.round(c[1] - b[1]);
    page.style.width = `${textBox.w}px`;
    page.style.height = `${textBox.h}px`;
    [yaw.x, pitch.x] = now;
    const lay = layout();
    cap.snap(lay.size);
    const free = inLine();
    lay.list.forEach((slot, i) => free[i]?.x.snap(slot.x));
    if (still) settle();
    draw();
    wake();
  }

  /* ---------- the reader's hand ---------- */

  const ray = new Raycaster();
  const near = new Ray();
  const ndc = new Vector2();
  const letterAt = (e: PointerEvent): Letter | null => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(ndc, camera);
    return letters.find((l) => !l.leaving && l.wait <= 0 && near.copy(ray.ray).applyMatrix4(into.copy(l.mesh.matrixWorld).invert()).intersectsBox(l.mesh.geometry.boundingBox!)) ?? null;
  };
  let down: { x: number; y: number } | null = null;
  const onMove = (e: PointerEvent) => {
    if (still) return;
    const r = canvas.getBoundingClientRect();
    const mouse = e.pointerType === "mouse";
    if (!mouse && !down) return;
    yaw.target = mouse ? ((e.clientX - r.left) / r.width - 0.5) * -11 * DEG : clamp((e.clientX - down!.x) / 160, -1, 1) * -9 * DEG;
    pitch.target = mouse ? ((e.clientY - r.top) / r.height - 0.5) * 5 * DEG : 0;
    if (mouse) canvas.style.cursor = letterAt(e) ? "pointer" : "";
    wake();
  };
  const level = () => {
    yaw.target = pitch.target = 0;
    down = null;
    wake();
  };
  const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8;
    if (e.pointerType !== "mouse") level();
    down = null;
    const l = tap && letterAt(e);
    if (!l) return;
    // a tapped letter is flicked and springs back, and the next word of the family takes its place
    if (!still) letters.forEach((o) => (o.stand.v -= o === l ? 5.5 : 0));
    onTap();
    wake();
  };
  const host = canvas.parentElement!;
  host.addEventListener("pointermove", onMove, { passive: true });
  host.addEventListener("pointerleave", level);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", level);
  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  return {
    setWord,
    setLight(l) {
      light = l;
      if (w) paintLight();
      wake();
    },
    setVisible(on) {
      visible = on;
      if (on) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
      }
    },
    resize,
    flip(seconds) {
      if (still || !w) return;
      quick = seconds;
      turning = { t: 0 };
      wake();
    },
    fill(share) {
      full = lerp(0.14, MOST, clamp(share));
      if (!w) return;
      thick = full;
      build();
      wake();
    },
    dispose() {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", level);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", level);
      canvas.removeEventListener("webglcontextlost", lost);
      [...letters].forEach(dropLetter);
      built.forEach(scrap);
      [paper, felt, layers].forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
