/**
 * The two small paper scenes on "Your Maltese" (cards-scene.ts, text-scene.ts): what they share. The paper, the light and the springs are
 * the pop-up book's (components/popup/popup-scene.ts), so all three look cut from the same card. A scene draws only while something moves.
 */
import { AmbientLight, BoxGeometry, CanvasTexture, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShadowMaterial, Shape, SRGBColorSpace, Vector2, WebGLRenderer, type BufferGeometry, type Color, type Material, type Object3D } from "three";
import { grain, mix, token } from "../popup/popup-scene";

export type PaperScene = { setVisible(on: boolean): void; resize(): void; tap(x: number, y: number): void; dispose(): void };
export type StageOptions = { canvas: HTMLCanvasElement; /** reduced motion: a complete, still picture */ still: boolean };
export type View = { /** the width and height that must fit, in units */ wide: number; tall: number; /** the middle of the picture */ y: number; /** how steeply it is seen from above */ lean: number };

export const DEG = Math.PI / 180;

export function createStage({ canvas, still }: StageOptions, view: View, step: (dt: number) => boolean) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearAlpha(0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 8, 80);
  const key = new DirectionalLight("#fff6e4", 2.35);
  key.position.set(-7, 14, 13);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
  scene.add(new HemisphereLight(token("limestone-50"), mix(token("limestone-200"), token("soil"), 0.4), 0.5), new AmbientLight(0xffffff, 1.05), key);
  const ground = new Mesh(new PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new ShadowMaterial({ color: token("ink"), opacity: 0.16 }));
  ground.receiveShadow = true;
  scene.add(ground);

  const paper = grain(13, 260);
  paper.colorSpace = SRGBColorSpace;
  const family = (name: string) => getComputedStyle(canvas).getPropertyValue(name).trim();
  const fonts = { sans: family("--font-bricolage") || "sans-serif", serif: family("--font-plex-serif") || "serif" };

  const mat = (color: Color) => new MeshLambertMaterial({ color, map: paper });
  const add = <T extends Object3D>(to: Object3D, o: T, cast = true): T => {
    o.castShadow = cast;
    o.receiveShadow = true;
    to.add(o);
    return o;
  };
  /** A piece cut out of card, `thick` deep, its front at z = 0. */
  const cut = (to: Object3D, shape: Shape, color: Color, z = 0, thick = 0.1) => {
    const geo = new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 20 });
    geo.translate(0, 0, z - thick);
    return add(to, new Mesh(geo, [mat(color), mat(mix(color, token("ink"), 0.22))]));
  };
  /** A drawn face, `ppu` pixels to a unit. */
  const picture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, ppu = 120) => {
    const c = document.createElement("canvas");
    c.width = Math.round(w * ppu);
    c.height = Math.round(h * ppu);
    const paint = () => {
      const g = c.getContext("2d")!;
      g.setTransform(ppu, 0, 0, ppu, 0, 0);
      g.clearRect(0, 0, w, h);
      draw(g);
    };
    paint();
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    return { map, paint: () => (paint(), (map.needsUpdate = true)) };
  };
  /** A flat card standing on its lower edge, with something drawn on its front. */
  const card = (w: number, h: number, thick: number, color: Color, draw: (g: CanvasRenderingContext2D) => void) => {
    const side = mat(mix(color, token("soil"), 0.25));
    const front = new MeshLambertMaterial({ map: picture(w, h, draw).map });
    const m = new Mesh(new BoxGeometry(w, h, thick), [side, side, side, side, front, side]);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  /** Takes away a card for good. */
  const drop = (m: Mesh) => {
    scene.remove(m);
    m.geometry.dispose();
    for (const x of m.material as MeshLambertMaterial[]) {
      if (x.map !== paper) x.map?.dispose();
      x.dispose();
    }
  };

  let w = 0;
  let h = 0;
  let frame = 0;
  let last = 0;
  let visible = true;
  const draw = () => renderer.render(scene, camera);
  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    let busy = false;
    for (let left = dt; left > 0; left -= 1 / 120) busy = step(Math.min(left, 1 / 120));
    draw();
    if (busy && visible) frame = requestAnimationFrame(tick);
    else last = 0;
  };
  const wake = () => {
    if (!w || !visible) return;
    if (still) {
      for (let i = 0; i < 480; i++) step(1 / 60);
      draw();
    } else if (!frame) frame = requestAnimationFrame(tick);
  };
  const ray = new Raycaster();

  return {
    scene, fonts, mat, add, cut, picture, card, drop, wake,
    group: (to: Object3D = scene) => {
      const g = new Group();
      to.add(g);
      return g;
    },
    /** What was pressed, at a place on the canvas in px. */
    hit(x: number, y: number, on: Object3D) {
      ray.setFromCamera(new Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
      return ray.intersectObject(on, true)[0];
    },
    setVisible(on: boolean) {
      visible = on;
      last = 0;
      if (on) wake();
    },
    resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      const half = Math.tan((camera.fov / 2) * DEG);
      const dist = Math.max(view.tall / 2 / half, view.wide / 2 / half / (w / h));
      camera.aspect = w / h;
      camera.position.set(0, view.y + Math.sin(view.lean) * dist, Math.cos(view.lean) * dist);
      camera.lookAt(0, view.y, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (still) wake();
      else {
        draw();
        wake();
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      visible = false;
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        (o.geometry as BufferGeometry).dispose();
        for (const m of [o.material].flat() as Material[]) m.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss(); // a browser keeps only a few 3D pictures alive at once
    },
  };
}
