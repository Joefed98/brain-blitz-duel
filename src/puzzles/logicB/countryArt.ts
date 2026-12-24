/**
 * Round Trip's countryside (the signed look, Dec 2026): a patchwork of fields with hedges and copses, drawn once a size
 * on a canvas under the map's towns. Display only, and the same on every phone: read off the picture, never from the deal.
 */
import { artRandom } from "./draw";
import { COPSES, FIELD_COLOURS, FIELD_ROWS, HEDGES, ROW_DEEP, ROW_TOP } from "./land.data";

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };

const TILT = (-16.28 * Math.PI) / 180;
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
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "#6b9e46"); /* design-lint-ignore: game art */
    g.addColorStop(0.22, "#589144"); /* design-lint-ignore: game art */
    g.addColorStop(0.5, "#387842"); /* design-lint-ignore: game art */
    g.addColorStop(0.75, "#2a6840"); /* design-lint-ignore: game art */
    g.addColorStop(1, "#205438"); /* design-lint-ignore: game art */
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgb(196 212 122 / 0.5)"; /* design-lint-ignore: game art */
    ctx.beginPath();
    ctx.ellipse(size * 0.36, size * 0.27, size * 0.18, size * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  leaf = el;
  return el;
}

/** Leaves back to front, each with its own small shadow on whatever stands behind it. */
function leaves(ctx: Ctx, rounds: readonly (Point & { r: number })[], k: number): void {
  const sprite = leafSprite();
  for (const c of rounds) {
    ctx.fillStyle = "rgb(56 74 34 / 0.36)"; /* design-lint-ignore: game art */
    ctx.beginPath();
    ctx.arc(c.x + 2 * k, c.y + 1.7 * k, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sprite, c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
  }
}

/** The land in a w × h box. `k`: the art's scale (1 on a phone's board). */
export function paintCountry(ctx: Ctx, w: number, h: number, k: number): void {
  const random = artRandom(118);
  ctx.save();
  ctx.fillStyle = FIELD_COLOURS[0];
  ctx.fillRect(0, 0, w, h);
  // The fields' own axes: rows along the tilt, laid from the top left so every size starts with the same land.
  const cos = Math.cos(TILT);
  const sin = Math.sin(TILT);
  const at = (u: number, v: number): Point => ({ x: (u * cos - v * sin) * k, y: (u * sin + v * cos) * k });
  const W = w / k;
  const H = h / k;
  const field = (u: number, v: number, across: number, colour: number, ploughed: boolean) => {
    const corners = [at(u, v), at(u + across, v), at(u + across, v + ROW_DEEP), at(u, v + ROW_DEEP)];
    ctx.beginPath();
    for (const c of corners) ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fillStyle = FIELD_COLOURS[colour]!;
    ctx.fill();
    if (ploughed) {
      ctx.beginPath();
      for (let s = u + 4; s < u + across - 1; s += 5) {
        const a = at(s, v);
        const b = at(s, v + ROW_DEEP);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.strokeStyle = "rgb(100 92 60 / 0.14)"; /* design-lint-ignore: game art */
      ctx.lineWidth = 1.7 * k;
      ctx.stroke();
    }
    ctx.beginPath();
    for (const c of corners) ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1.5 * k;
    ctx.stroke();
  };
  // The picture's rows, carried on with fields of their own kind where a bigger map runs past them.
  const right = W * cos + 20;
  const extra = () => 48 + random() * 72;
  for (let row = 0; ROW_TOP + row * ROW_DEEP < H * cos + W * Math.abs(sin) + 10; row++) {
    const v = ROW_TOP + row * ROW_DEEP;
    const [from, fields] = FIELD_ROWS[row] ?? [-(v * Math.abs(sin)) / cos - 90, []];
    const leftEnd = -((v + ROW_DEEP) * Math.abs(sin)) / cos - 10;
    for (let u = from; u > leftEnd && FIELD_ROWS[row]; ) {
      const across = extra();
      u -= across;
      field(u, v, across, Math.floor(random() * FIELD_COLOURS.length), random() < 0.42);
    }
    let u: number = from;
    for (const [end, colour, ploughed] of fields) {
      field(u, v, end - u, colour, ploughed === 1);
      u = end;
    }
    while (u < right) {
      const across = extra();
      field(u, v, across, Math.floor(random() * FIELD_COLOURS.length), random() < 0.42);
      u += across;
    }
  }
  for (const [row, from, to] of HEDGES) {
    const line: (Point & { r: number })[] = [];
    for (let u = from; u < to; u += 2.5 + random() * 2.7) {
      line.push({ ...at(u, ROW_TOP + row * ROW_DEEP + 1 + (random() - 0.5) * 4), r: (2.4 + random() * 1.4) * k });
    }
    leaves(ctx, line, k);
  }
  for (const [x, y, text] of COPSES) {
    leaves(
      ctx,
      text.split(",").map((leaf) => {
        const [dx = 0, dy = 0, r = 3] = leaf.trim().split(" ").map(Number);
        return { x: x * w + dx * k, y: y * h + dy * k, r: (r + 0.4) * k };
      }),
      k,
    );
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
  ctx.translate(0, 1.8 * k);
  ctx.lineJoin = "round";
  for (const [colour, width] of [
    ["#3a7c93", 18.8],
    ["#76b3c4", 15.8],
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
