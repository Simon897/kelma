/** The reader, shown: a word on a printed page is pressed, and what it means stands up from the paper with its English. Its words can be tapped. */
import { Mesh, MeshLambertMaterial, PlaneGeometry, RingGeometry, MeshBasicMaterial, Shape, type Group } from "three";
import { clamp, mix, Spring, token } from "../popup/popup-scene";
import { createStage, DEG, type PaperScene, type StageOptions } from "./paper-stage";

/** REVIEW: the two sentences are Claude's. */
const LINES = ["Illum hemm ix-xemx.", "Id-dar tan-nanna", "hija ħdejn il-baħar."];
const POPS = [
  { word: "xemx", line: 0, english: "sun" },
  { word: "dar", line: 1, english: "house" },
  { word: "baħar", line: 2, english: "sea" },
];
const W = 8.9;
const L = 6.9;
const SLOPE = 24 * DEG;
const TOP = 3.35;
const STEP = 1.2;
const SIZE = 0.78;

export function createText(options: StageOptions): PaperScene {
  let on = options.still ? 2 : -1;
  /** the words that show themselves before the scene rests */
  let queue = options.still ? [] : [0, 1, 2];
  let wait = 0.9;
  let press = 1;

  const st = createStage(options, { wide: 9.9, tall: 8.3, y: 1.75, lean: 30 * DEG }, (dt) => {
    if (queue.length && (wait -= dt) <= 0) {
      wait = 1.75;
      show(queue.shift()!);
    }
    press = Math.min(1, press + dt / 0.55);
    ring.visible = press < 1;
    ring.scale.setScalar(0.4 + press * 1.3);
    (ring.material as MeshBasicMaterial).opacity = 1 - press;
    let busy = queue.length > 0 || press < 1;
    pops.forEach((p, i) => {
      // one folds away before the next stands
      const free = pops.every((q, j) => j === i || q.up.x < 0.35);
      p.up.target = i === on && free ? 1 : 0;
      if (p.up.target) p.up.step(dt);
      else p.up.x = Math.max(0, p.up.x - dt * 4.5);
      if (!p.up.target) p.up.v = 0;
      const s = clamp(p.up.x, 0, 1.2);
      p.group.visible = s > 0.02;
      p.group.rotation.x = Math.PI / 2 - (90 * DEG + SLOPE - 8 * DEG) * s;
      p.group.scale.set(1, clamp(s * 6, 0.02, 1), 1);
      if (i === on ? !p.up.still || !free : s > 0) busy = true;
    });
    return busy;
  });

  const hex = (name: string) => `#${token(name).getHexString()}`;
  const page = st.group();
  page.position.set(0, 3.0, -2.9);
  page.rotation.x = SLOPE;
  /** where each word that can be pressed is, in units from the page's top left */
  const boxes: { x: number; y: number; w: number }[] = [];
  const print = st.picture(W, L, (g) => {
    g.fillStyle = hex("limestone-50");
    g.fillRect(0, 0, W, L);
    g.textBaseline = "alphabetic";
    g.font = `700 ${SIZE}px ${st.fonts.serif}, serif`;
    LINES.forEach((line, n) => {
      const y = TOP + STEP * (n + 0.72);
      const x = 0.62;
      POPS.forEach((p, i) => {
        if (p.line !== n) return;
        const at = line.indexOf(p.word);
        const box = { x: x + g.measureText(line.slice(0, at)).width, y: y - SIZE * 0.3, w: g.measureText(p.word).width };
        boxes[i] = box;
        if (i !== on) return;
        g.fillStyle = hex("tile-present");
        g.fillRect(box.x - 0.09, y - SIZE * 0.86, box.w + 0.18, SIZE * 1.16);
      });
      g.fillStyle = hex("ink");
      g.fillText(line, x, y);
    });
  });
  const sheet = st.add(page, new Mesh(new PlaneGeometry(W, L).rotateX(-Math.PI / 2).translate(0, 0.03, L / 2), new MeshLambertMaterial({ map: print.map, color: token("limestone-50") })), false);
  // the pages beneath it
  const under = new Shape().moveTo(-W / 2, 0).lineTo(W / 2, 0).lineTo(W / 2, -L).lineTo(-W / 2, -L).closePath();
  st.cut(page, under, token("limestone-100"), 0, 0.28).rotation.x = -Math.PI / 2;
  const cover = st.cut(page, new Shape().moveTo(-W / 2 - 0.2, 0.2).lineTo(W / 2 + 0.2, 0.2).lineTo(W / 2 + 0.2, -L - 0.2).lineTo(-W / 2 - 0.2, -L - 0.2).closePath(), token("luzzu"), -0.3, 0.14);
  cover.rotation.x = -Math.PI / 2;

  const ring = new Mesh(new RingGeometry(0.62, 0.78, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: token("ink"), transparent: true }));
  page.add(ring);

  /* the pictures, each cut out of card, standing on y = 0 */
  const disc = (r: number, x = 0, y = 0) => new Shape().absarc(x, y, r, 0, Math.PI * 2, false);
  const box = (x: number, y: number, w: number, h: number) => new Shape().moveTo(x, y).lineTo(x + w, y).lineTo(x + w, y + h).lineTo(x, y + h).closePath();
  const sun = token("tile-present");
  const stone = token("limestone-200");
  const draw: ((g: Group) => void)[] = [
    (g) => {
      const rays = new Shape();
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + Math.PI / 2;
        const r = i % 2 ? 1.2 : 1.66;
        const p: [number, number] = [Math.cos(a) * r, 1.78 + Math.sin(a) * r];
        if (i) rays.lineTo(...p);
        else rays.moveTo(...p);
      }
      rays.closePath();
      st.cut(g, rays, token("ochre"), 0);
      st.cut(g, disc(1.06, 0, 1.78), sun, 0.22);
    },
    (g) => {
      // a Maltese house: flat roof, and a closed wooden balcony over the door
      st.cut(g, box(-2.5, 0, 1.75, 2.35), mix(stone, token("limestone-300"), 0.7), -0.1);
      st.cut(g, box(0.75, 0, 1.75, 2.75), mix(stone, token("limestone-300"), 0.45), -0.1);
      st.cut(g, box(-1.3, 0, 2.6, 3.35), stone, 0.05);
      st.cut(g, box(-1.42, 3.2, 2.84, 0.26), token("limestone-300"), 0.17);
      st.cut(g, box(-0.42, 0, 0.84, 1.3), token("luzzu"), 0.12);
      st.cut(g, box(-0.8, 1.6, 1.6, 1.25), token("book"), 0.42, 0.34);
      for (const x of [-0.66, -0.2, 0.26]) st.cut(g, box(x, 2.0, 0.4, 0.6), mix(token("sea"), token("limestone-50"), 0.65), 0.46, 0.05);
      for (const x of [-2.05, 1.2]) st.cut(g, box(x, 1.25, 0.6, 0.75), token("sea"), 0, 0.08);
    },
    (g) => {
      const wave = (y: number, shift: number) => {
        const s = new Shape().moveTo(-3.1, 0).lineTo(-3.1, y);
        for (let x = -3.1, i = 0; i < 6; i++, x += 6.2 / 6) s.quadraticCurveTo(x + 6.2 / 12, y + (i % 2 ? -shift : shift), x + 6.2 / 6, y);
        return s.lineTo(3.1, 0).closePath();
      };
      st.cut(g, wave(1.5, 0.5), mix(token("sea"), token("field"), 0.14), -0.3);
      // the luzzu, in its stripes
      const hull = (top: number, low: number, half: number) => new Shape().moveTo(-half, top).quadraticCurveTo(0, top - 0.5, half, top).quadraticCurveTo(half * 0.8, low, 0, low).quadraticCurveTo(-half * 0.8, low, -half, top).closePath();
      const boat = st.group(g);
      boat.position.set(0.1, 0.75, 0);
      st.cut(boat, hull(1.95, 0.3, 1.95), token("luzzu"), -0.05);
      st.cut(boat, hull(1.62, 0.28, 1.62), sun, 0.03);
      st.cut(boat, hull(1.36, 0.25, 1.42), token("sea"), 0.11);
      st.cut(boat, box(-0.05, 1.4, 0.12, 1.5), token("soil"), -0.12);
      st.cut(boat, new Shape().moveTo(0.1, 2.85).lineTo(1.25, 1.95).lineTo(0.1, 1.75).closePath(), token("limestone-50"), -0.14);
      st.cut(g, wave(0.95, -0.45), token("sea"), 0.35);
    },
  ];
  const cream = token("field");
  const pops = POPS.map((p, i) => {
    const group = st.group(page);
    group.position.set(0, 0.02, 2.35);
    const art = st.group(group);
    draw[i](art);
    const wide = 1.1 + p.english.length * 0.52;
    const label = st.card(wide, 1.15, 0.1, cream, (g) => {
      g.fillStyle = hex("field");
      g.fillRect(0, 0, wide, 1.15);
      g.fillStyle = hex("tile-present");
      g.fillRect(0, 0, wide, 0.13);
      g.fillStyle = hex("ink");
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `800 0.86px ${st.fonts.sans}, sans-serif`;
      g.fillText(p.english, wide / 2, 0.62);
    });
    label.position.set(0, 0.5, 0.75);
    group.add(label);
    return { group, up: new Spring(0, 130, 12.5) };
  });

  function show(i: number) {
    on = i;
    press = 0;
    ring.position.set(-W / 2 + boxes[i].x + boxes[i].w / 2, 0.05, boxes[i].y);
    print.paint();
    st.wake();
  }
  st.resize();
  return {
    setVisible: st.setVisible,
    resize: st.resize,
    dispose: st.dispose,
    tap(x, y) {
      queue = [];
      const p = st.hit(x, y, sheet)?.point;
      const at = p && page.worldToLocal(p.clone());
      const i = at ? boxes.findIndex((b) => Math.abs(at.z - b.y) < STEP / 2 && at.x + W / 2 > b.x - 0.2 && at.x + W / 2 < b.x + b.w + 0.2) : -1;
      show(i >= 0 ? i : (on + 1) % POPS.length);
    },
  };
}
