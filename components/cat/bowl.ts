/**
 * Her bowl: glazed earthenware with a heap of biscuits, always full (the user, 2027-01-01). In her units (256 to her box), x = 0 its middle,
 * y = 0 the floor. Two drawings: the back (inside and heap) goes behind her while she eats, the front (the nearest biscuits and the
 * outside) before her, so that her mouth is really in the food. Light from above, as on her.
 */
type Bit = { x: number; y: number; t: number; c: number; near: boolean };
const RX = 50,
  RY = 8.6,
  TOP = -35,
  HIGH = 20;
const c = {
  a: "#1b7896",
  b: "#0c5673",
  low: "#083e51",
  foot: "#c9774d",
  foot2: "#a3583a",
  rim: "#f8f2e2",
  rim2: "#d9cba8",
  in1: "#9c8c6e",
  in2: "#e0d3b4",
  band: "#f8f2e2",
};
const BODY = `M${-RX} ${TOP}C${-RX + 0.5} ${TOP + 15} -42 -11 -28.500 -6.800A28.500 4.400 0 0 0 28.500 -6.800C42 -11 ${RX - 0.5} ${TOP + 15} ${RX} ${TOP}A${RX} ${RY} 0 0 1 ${-RX} ${TOP}Z`;
const band = (y: number, x: number, w: number, ry: number) => `<path d="M${-x} ${y}A${x} ${ry} 0 0 0 ${x} ${y}" fill="none" stroke-width="${w}"/>`;
const rnd = (() => {
  let s = 29;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
})();
// the heap: rows from its far top down to the near rim, each biscuit half over the one behind it
const A = RX - 4.5;
const B = RY - 2.2;
const FOOD: Bit[] = [];
const high = (x: number) => HIGH * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / A, 1.9)), 0.85);
for (const deep of [1, 0])
  for (let j = 0; j <= 5; j++) {
    const v = j / 5,
      odd = j % 2;
    for (let i = -9; i <= 9; i++) {
      const x = (i + (odd ? 0.5 : 0)) * 6.3 + (rnd() - 0.5) * 1.7,
        a = rnd(),
        b = rnd(),
        d = rnd();
      if (Math.abs(x) > A - 2.2) continue;
      const s = Math.sqrt(1 - (x / A) ** 2),
        far = TOP - high(x) + 1.8 - B * s * 0.25,
        near = TOP + B * s - 1.3;
      FOOD.push({ x, y: far + (near - far) * v + (a - 0.5) * 1.8 + deep * 1.6, t: b * 360, c: deep ? 3 : Math.floor(d * 3), near: !deep && j >= 4 });
    }
  }
// light biscuits, each a rounded three-cornered pillow: its side, its face, and the lit corner
const COL = [
  ["#b0713c", "#6b3d1b", "#c98d54"],
  ["#a06232", "#5f3517", "#ba7c45"],
  ["#bd8049", "#744521", "#d69e66"],
  ["#6d411f", "#4f2d13", "#7b4c27"],
];
const TRI =
  "M0-3.700C1.300-3.700 1.900-2.800 2.500-1.700L3.500.2C4.300 1.700 3.500 2.900 1.900 2.900H-1.900C-3.500 2.900-4.300 1.700-3.500.2L-2.500-1.700C-1.900-2.800-1.300-3.700 0-3.700Z";
const bit = (f: Bit) => {
  const k = COL[f.c],
    r = (f.t * Math.PI) / 180,
    q = (x: number, y: number) => `${(x * Math.cos(r) + y * Math.sin(r)).toFixed(2)} ${(-x * Math.sin(r) + y * Math.cos(r)).toFixed(2)}`;
  // whichever way it is turned, its side shows below and the light falls from above
  return `<g transform="translate(${f.x.toFixed(2)} ${f.y.toFixed(2)}) rotate(${f.t.toFixed(0)}) scale(1.06)"><path d="${TRI}" transform="translate(${q(0, 1.5)})" fill="${k[1]}"/><path d="${TRI}" fill="${k[0]}"/><path d="${TRI}" transform="translate(${q(-0.35, -0.75)}) scale(.56)" fill="${k[2]}"/></g>`;
};
const wrap = (s: string, d: string) => `<svg viewBox="-128 -224 256 256" style="display:block;width:100%;height:100%;overflow:visible" aria-hidden="true">${d}${s}</svg>`;
const bits = (near: boolean) =>
  FOOD.filter((b) => b.near === near)
    .map(bit)
    .join("");
const inside = (id: string) => `<clipPath id="${id}"><path d="M-70-120H70V${TOP}H${RX - 3.4}A${RX - 3.4} ${RY - 1.7} 0 0 1 ${-RX + 3.4} ${TOP}H-70Z"/></clipPath>`;
export function bowlBack(): string {
  const id = "bb";
  return wrap(
    `<ellipse cx="2" cy="-.5" rx="45" ry="5.400" fill="#1b150d" opacity=".22"/><ellipse cy="${TOP}" rx="${RX}" ry="${RY}" fill="${c.rim}"/><ellipse cy="${TOP + 0.5}" rx="${RX - 3.4}" ry="${RY - 1.7}" fill="url(#${id})"/><g clip-path="url(#c${id})">${bits(false)}</g>`,
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.in1}"/><stop offset="1" stop-color="${c.in2}"/></linearGradient>${inside("c" + id)}</defs>`,
  );
}
export function bowlFront(): string {
  const id = "bf";
  return wrap(
    `<g clip-path="url(#i${id})">${bits(true)}</g><path d="M-26-8L-25-3A25 4 0 0 0 25-3L26-8Z" fill="${c.foot}"/><path d="M-26-8L-25.500-5A25.500 4.200 0 0 0 25.500-5L26-8Z" fill="${c.foot2}"/>
<path d="${BODY}" fill="url(#${id})" clip-path="url(#o${id})"/><g clip-path="url(#o${id})"><g clip-path="url(#c${id})"><path d="${BODY}" fill="url(#s${id})"/><g stroke="${c.band}">${band(TOP + 9.6, RX, 1.9, RY + 0.6)}${band(TOP + 13.6, RX, 0.9, RY + 0.5)}</g>
<path d="M${-RX} ${TOP + 1.7}A${RX} ${RY} 0 0 0 ${RX} ${TOP + 1.7}" fill="none" stroke="${c.low}" stroke-width="1.600" opacity=".55"/></g></g>
<path d="M${-RX} ${TOP}A${RX} ${RY} 0 0 0 ${RX} ${TOP}L${RX - 3.4} ${TOP + 0.3}A${RX - 3.4} ${RY - 1.7} 0 0 1 ${-RX + 3.4} ${TOP + 0.3}Z" fill="${c.rim}"/>
<path d="M${-RX + 0.4} ${TOP + 0.9}A${RX - 0.4} ${RY} 0 0 0 ${RX - 0.4} ${TOP + 0.9}" fill="none" stroke="${c.rim2}" stroke-width=".9"/>`,
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient><linearGradient id="s${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.low}" stop-opacity=".35"/><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".32" stop-color="#fff" stop-opacity=".13"/><stop offset=".46" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="${c.low}" stop-opacity="0"/><stop offset="1" stop-color="${c.low}" stop-opacity=".75"/></linearGradient><clipPath id="c${id}"><path d="${BODY}"/></clipPath><clipPath id="o${id}"><path d="M-70 ${TOP}H${-RX}A${RX} ${RY} 0 0 0 ${RX} ${TOP}H70V20H-70Z"/></clipPath>${inside("i" + id)}</defs>`,
  );
}
