import { artRandom, fillStops, grain } from "./draw";
import type { SceneSize } from "./kit";

/** Mosaic's ground (the signed look, Dec 2026): a violet wall, waves of small tiles set along its top and its foot. */

/** The rows of tiles from the wall's edge inwards: [light, dark] of each row's glaze, repeating. */
const GLAZES: readonly (readonly [string, string])[] = [
  ["#6b698e", "#514f75"],
  ["#4a4770", "#3a3862"],
  ["#4a6d82", "#38506c"],
  ["#4b7086", "#3a5570"],
  ["#66648a", "#4e4c73"],
  ["#7e7280", "#665d71"],
  ["#665479", "#53466d"],
  ["#4d4570", "#403963"],
  ["#666489", "#4f4c73"],
];
const STEP = 13.1;
const TILE = 11.3;
const RISE = 34.5;
const ROWS = 15;

function waves(ctx: CanvasRenderingContext2D, w: number, foot: boolean, edge: number, seed: number): void {
  const random = artRandom(seed);
  const [crest, period] = foot ? [401, 620] : [302, 570];
  const line = (x: number) => (foot ? edge - 24 : edge - 46) + RISE * (1 - Math.cos(((x - crest) / period) * Math.PI * 2));
  const slope = (x: number) => ((RISE * Math.PI * 2) / period) * Math.sin(((x - crest) / period) * Math.PI * 2);
  for (let row = 0; row < ROWS; row++) {
    const [light, dark] = GLAZES[row % GLAZES.length]!;
    // The rows sink into the wall as they leave its edge.
    const show = Math.max(0.12, 1 - row * 0.062);
    let x = -8 + (row % 2) * 1.5;
    while (x < w + 12) {
      const turn = Math.atan(slope(x));
      const y = line(x) + (foot ? -row : row) * STEP;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.globalAlpha = show * (0.8 + 0.2 * random());
      const g = ctx.createLinearGradient(0, -TILE / 2, 0, TILE / 2);
      const lit = random();
      g.addColorStop(0, lit > 0.72 ? light : dark);
      g.addColorStop(1, lit > 0.4 ? light : dark);
      ctx.fillStyle = lit > 0.35 ? g : dark;
      ctx.beginPath();
      ctx.roundRect(-TILE / 2, -TILE / 2, TILE, TILE, 1.6);
      ctx.fill();
      ctx.strokeStyle = "rgb(255 255 255 / 0.1)"; /* design-lint-ignore: game art */
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-TILE / 2 + 0.6, TILE / 2 - 1.4);
      ctx.lineTo(-TILE / 2 + 0.6, -TILE / 2 + 0.6);
      ctx.lineTo(TILE / 2 - 1.4, -TILE / 2 + 0.6);
      ctx.stroke();
      ctx.restore();
      x += STEP * Math.cos(turn);
    }
  }
}

export function paintMosaicWall(ctx: CanvasRenderingContext2D, { w, h, head }: SceneSize): void {
  const at = (y: number, colour: string) => [Math.min(1, Math.max(0, (y - head) / Math.max(1, h - head))), colour] as const;
  const mid = head + (h - head) * 0.22;
  fillStops(
    ctx,
    head,
    h,
    [
      at(head, "#333357"),
      at(head + (mid - head) * 0.35, "#3d3b5e"),
      at(mid, "#58557b"),
      at(head + (h - head) * 0.32, "#4d4a71"),
      at(head + (h - head) * 0.55, "#3c3860"),
      at(head + (h - head) * 0.64, "#3e3962"),
      at(head + (h - head) * 0.76, "#4b426c"),
      at(head + (h - head) * 0.88, "#403b61"),
      at(h, "#313054"),
    ],
    w,
  );
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, head, w, h - head);
  ctx.clip();
  waves(ctx, w, false, head, 91);
  waves(ctx, w, true, h, 47);
  ctx.restore();
  grain(ctx, 0, head, w, h - head, 12, 0.06, 0.03);
}
