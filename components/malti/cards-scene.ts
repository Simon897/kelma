/** The word test, shown: a word on a card goes to the pile with the tick or to the one with the cross. A tap deals the next card. */
import { Shape, type Mesh } from "three";
import { lerp, smooth, Spring, token } from "../popup/popup-scene";
import { createStage, DEG, type PaperScene, type StageOptions } from "./paper-stage";

/** Words in the dictionary, and whether the player in the picture knows them. */
const DEAL: [string, boolean][] = [["qattus", true], ["ħobż", true], ["żunżan", false], ["xemx", true], ["serduq", true], ["qoffa", false], ["siġra", true]];
const W = 3.7;
const H = 2.35;
const FLY = 0.75;
/** Cards dealt by themselves, before the scene rests. */
const ALONE = 3;

export function createCards(options: StageOptions): PaperScene {
  const flying: { m: Mesh; yes: boolean; t: number; turn: number }[] = [];
  const piles = { yes: [] as Mesh[], no: [] as Mesh[] };
  const bump = { yes: new Spring(1, 260, 13), no: new Spring(1, 260, 13) };
  let nth = 0;
  let alone = options.still ? 0 : ALONE;
  let wait = 1.1;

  const st = createStage(options, { wide: 10.5, tall: 6.9, y: 1.0, lean: 27 * DEG }, (dt) => {
    if (alone > 0 && (wait -= dt) <= 0) {
      alone--;
      wait = 1.25;
      deal();
    }
    for (const f of [...flying]) {
      f.t = Math.min(1, f.t + dt / FLY);
      place(f.m, f.yes, smooth(f.t, 0, 1), f.turn, pileTop(f.yes));
      if (f.t < 1) continue;
      flying.splice(flying.indexOf(f), 1);
      rest(f.m, f.yes);
      bump[f.yes ? "yes" : "no"].v = 3.2;
    }
    for (const k of ["yes", "no"] as const) {
      bump[k].step(dt);
      signs[k].scale.setScalar(bump[k].x);
    }
    return alone > 0 || flying.length > 0 || !bump.yes.still || !bump.no.still;
  });
  const cream = token("limestone-50");

  const make = (word: string) =>
    st.card(W, H, 0.07, cream, (g) => {
      g.fillStyle = `#${cream.getHexString()}`;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = `#${token("limestone-300").getHexString()}`;
      g.lineWidth = 0.05;
      g.strokeRect(0.16, 0.16, W - 0.32, H - 0.32);
      g.fillStyle = `#${token("ink").getHexString()}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      let size = 1.05;
      const font = () => (g.font = `800 ${size}px ${st.fonts.sans}, sans-serif`);
      font();
      size = Math.min(size, (size * (W - 0.8)) / g.measureText(word).width);
      font();
      g.fillText(word, W / 2, H / 2 + 0.03);
    });

  const pileTop = (yes: boolean) => piles[yes ? "yes" : "no"].length * 0.085 + 0.04;
  /** From standing in the deck (e = 0) to lying on its pile (e = 1). */
  function place(m: Mesh, yes: boolean, e: number, turn: number, top: number) {
    const side = yes ? 1 : -1;
    m.position.set(lerp(0, side * 2.5, e), lerp(H / 2 + 1.05, top, e) + Math.sin(e * Math.PI) * 1.1, lerp(0.12, 2.5, e));
    m.rotation.set(lerp(-14, -90, smooth(e, 0.15, 0.95)) * DEG, 0, (Math.sin(e * Math.PI) * -side * 16 + turn * e) * DEG);
  }
  function rest(m: Mesh, yes: boolean) {
    piles[yes ? "yes" : "no"].push(m);
  }
  function deal() {
    const [, yes] = DEAL[nth % DEAL.length];
    flying.push({ m: front, yes, t: 0, turn: ((nth * 37) % 13) - 6 });
    nth++;
    front = next();
    // a pile stops growing: its lowest card is taken away
    const pile = piles[yes ? "yes" : "no"];
    if (pile.length > 8) {
      st.scene.remove(pile.shift()!);
      pile.forEach((m) => (m.position.y -= 0.085));
    }
    st.wake();
  }
  const next = () => {
    const m = make(DEAL[nth % DEAL.length][0]);
    st.scene.add(m);
    place(m, true, 0, 0, 0);
    return m;
  };

  // the deck, on a green stand
  const deck = st.group();
  deck.position.set(0, H / 2 + 1.05, 0);
  deck.rotation.x = -14 * DEG;
  for (let i = 1; i < 8; i++) {
    const m = st.card(W, H, 0.07, i % 2 ? cream : token("limestone-100"), (g) => {
      g.fillStyle = `#${cream.getHexString()}`;
      g.fillRect(0, 0, W, H);
    });
    m.position.set(((i * 29) % 7) * 0.012 - 0.04, 0, -i * 0.09);
    deck.add(m);
  }
  const block = (w: number, h: number, z: number) => new Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2 - z, h).lineTo(-w / 2 + z, h).closePath();
  const stand = st.group();
  st.cut(stand, block(W + 0.7, 1.25, 0.18), token("book"), 0.75, 0.3);
  st.cut(stand, block(W + 0.7, 1.25, 0.18), token("book"), -0.5, 0.3);

  const tick = new Shape().moveTo(0, 0.78).lineTo(0.36, 1.12).lineTo(0.72, 0.74).lineTo(1.62, 1.72).lineTo(2, 1.36).lineTo(0.74, 0).closePath();
  const cross = new Shape();
  const arm = 0.25;
  const far = 0.85;
  // a plus, turned by half a right angle
  const plus = [[arm, arm], [arm, far], [-arm, far], [-arm, arm], [-far, arm], [-far, -arm], [-arm, -arm], [-arm, -far], [arm, -far], [arm, -arm], [far, -arm], [far, arm]].map(([x, y]) => [(x - y) * 0.7071 + 0.8, (x + y) * 0.7071 + 0.8]);
  plus.forEach(([x, y], i) => (i ? cross.lineTo(x, y) : cross.moveTo(x, y)));
  cross.closePath();
  const sign = (shape: Shape, color: string, x: number, w: number) => {
    const g = st.group();
    g.position.set(x, 0.02, 0.55);
    g.rotation.x = -8 * DEG;
    st.cut(g, shape, token(color), 0, 0.2).position.x = -w / 2;
    return g;
  };
  const signs = { yes: sign(tick, "tile-correct", 3.35, 2), no: sign(cross, "luzzu", -3.35, 1.6) };

  // both piles have started
  const started: [string, boolean][] = options.still ? [["ħobż", true], ["xemx", true], ["siġra", true], ["qoffa", false], ["żunżan", false]] : [["fanal", true], ["bejt", true], ["ngħas", false]];
  started.forEach(([word, yes], i) => {
    const m = make(word);
    st.scene.add(m);
    place(m, yes, 1, ((i * 41) % 11) - 5, pileTop(yes));
    rest(m, yes);
  });
  let front = next();
  st.resize();
  return { setVisible: st.setVisible, resize: st.resize, dispose: st.dispose, tap: () => flying.length < 3 && ((alone = 0), deal()) };
}
