/**
 * Round Trip's countryside (the signed look, Dec 2026): a patchwork of fields with hedges and copses, drawn once a size
 * on a canvas under the map's towns. Display only, and the same on every phone: its own fixed run of numbers, never the deal.
 */
import { artRandom } from "./draw";

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };

const TILT = (-16 * Math.PI) / 180;
/** The fields' colours, the commoner greens more than once. */
const FIELDS = ["#a5c470", "#aecb78", "#8fbf6a", "#99c686", "#a5c470", "#78a962", "#84b66f", "#78a962", "#aecb78", "#78a962", "#c7ce76", "#99c686", "#a5c470", "#dfcc78", "#84b66f", "#a5c470"] as const; /* design-lint-ignore: game art */
const EDGE = "#5f9150"; /* design-lint-ignore: game art */

let leaf: HTMLCanvasElement | null = null;
/** One round of leaves, lit from the top left; every tree and hedge is made of it. */
function leafSprite(): HTMLCanvasElement {
  if (leaf) return leaf;
  const size = 64;
  const el = document.createElement("canvas");
  el.width = size;
  el.height = size;
  const ctx = el.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(size * 0.36, size * 0.3, 0, size * 0.46, size * 0.44, size * 0.52);
    g.addColorStop(0, "#5f9d55"); /* design-lint-ignore: game art */
    g.addColorStop(0.3, "#3d8445"); /* design-lint-ignore: game art */
    g.addColorStop(0.7, "#2a6a3b"); /* design-lint-ignore: game art */
    g.addColorStop(1, "#1f5331"); /* design-lint-ignore: game art */
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
  }
  leaf = el;
  return el;
}

function leaves(ctx: Ctx, rounds: readonly (Point & { r: number })[]): void {
  ctx.fillStyle = "rgb(30 66 40 / 0.34)"; /* design-lint-ignore: game art */
  for (const c of rounds) {
    ctx.beginPath();
    ctx.ellipse(c.x + c.r * 0.45, c.y + c.r * 0.5, c.r * 1.05, c.r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const sprite = leafSprite();
  for (const c of [...rounds].sort((a, b) => a.y - b.y)) ctx.drawImage(sprite, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
}

/** The land in a w × h box. `k`: the art's scale (1 on a phone's board). `clear`: where towns stand, kept free of trees. */
export function paintCountry(ctx: Ctx, w: number, h: number, k: number, clear: readonly Point[]): void {
  const random = artRandom(118);
  ctx.save();
  ctx.fillStyle = FIELDS[0];
  ctx.fillRect(0, 0, w, h);
  // The fields' own axes: rows along the tilt, laid from the top left so every size starts with the same land.
  const cos = Math.cos(TILT);
  const sin = Math.sin(TILT);
  const at = (u: number, v: number): Point => ({ x: u * cos - v * sin, y: u * sin + v * cos });
  const wide = w * cos + 40 * k;
  const deep = h * cos + w * Math.abs(sin) + 40 * k;
  const hedges: { u: number; v: number; long: number }[] = [];
  ctx.lineWidth = 1.1 * k;
  let last = -1;
  for (let v = -60 * k, row = 0; v < deep; row++) {
    const tall = (56 + random() * 26) * k;
    const left = -h * Math.abs(sin) - 60 * k;
    for (let u = left - random() * 70 * k; u < wide; ) {
      const across = (48 + random() * 72) * k;
      let pick = Math.floor(random() * FIELDS.length);
      if (pick === last) pick = (pick + 3) % FIELDS.length;
      last = pick;
      const striped = random() < 0.42;
      const corners = [at(u, v), at(u + across, v), at(u + across, v + tall), at(u, v + tall)];
      ctx.beginPath();
      for (const c of corners) ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fillStyle = FIELDS[pick]!;
      ctx.fill();
      if (striped) {
        ctx.beginPath();
        for (let s = u + 3 * k; s < u + across - 1; s += 4.4 * k) {
          const a = at(s, v);
          const b = at(s, v + tall);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
        ctx.strokeStyle = "rgb(84 112 56 / 0.2)"; /* design-lint-ignore: game art */
        ctx.lineWidth = 1.5 * k;
        ctx.stroke();
        ctx.lineWidth = 1.1 * k;
      }
      ctx.beginPath();
      for (const c of corners) ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.strokeStyle = EDGE;
      ctx.stroke();
      u += across;
    }
    if (row % 2 === 1 || random() < 0.25) hedges.push({ u: left * 0.3 + random() * wide * 0.55, v, long: (120 + random() * 190) * k });
    v += tall;
  }
  const rounds: (Point & { r: number })[] = [];
  for (const hedge of hedges) {
    for (let u = hedge.u; u < hedge.u + hedge.long; u += (2.8 + random() * 2.4) * k) {
      const p = at(u, hedge.v + (random() - 0.5) * 3 * k);
      rounds.push({ ...p, r: (2.1 + random() * 1.9) * k });
    }
  }
  leaves(ctx, rounds);
  // Copses, one to a patch of land, never under a town.
  const patch = 78 * k;
  for (let y = 0; y * patch < h + patch; y++) {
    for (let x = 0; x * patch < w + patch; x++) {
      const p = { x: (x + random()) * patch, y: (y + random()) * patch };
      const grown = random();
      const seeds = Array.from({ length: 15 }, () => [random(), random(), random()] as const);
      if (grown > 0.7 || clear.some((t) => Math.hypot(t.x - p.x, (t.y - p.y) * 1.15) < 33 * k)) continue;
      const spread = (12 + grown * 6) * k;
      leaves(
        ctx,
        seeds.map(([a, b, c]) => ({ x: p.x + (a - 0.5) * 2 * spread, y: p.y + (b - 0.5) * 2 * spread, r: (3.6 + c * 3.1) * k })),
      );
    }
  }
  ctx.restore();
}

/** The river along its line (px): dark banks, blue water, a pale current. */
export function paintRiver(ctx: Ctx, line: readonly Point[], w: number, k: number): void {
  if (line.length < 2) return;
  const first = line[0]!;
  const end = line[line.length - 1]!;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-20, first.y);
    for (const p of line) ctx.lineTo(p.x, p.y);
    ctx.lineTo(w + 20, end.y);
  };
  ctx.save();
  ctx.lineJoin = "round";
  for (const [colour, width] of [
    ["#3a7c93", 19.5],
    ["#76b3c4", 16.4],
  ] as const) {
    path();
    ctx.strokeStyle = colour;
    ctx.lineWidth = width * k;
    ctx.stroke();
  }
  path();
  ctx.strokeStyle = "#e3eed6"; /* design-lint-ignore: game art */
  ctx.lineWidth = 1.1 * k;
  ctx.setLineDash([8 * k, 6 * k]);
  ctx.stroke();
  ctx.restore();
}
