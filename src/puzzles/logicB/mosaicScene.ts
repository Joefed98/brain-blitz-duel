import { fillStops, grain } from "./draw";
import type { SceneSize } from "./kit";
import { WALL_FOOT, WALL_TOP } from "./mosaicWall.data";

/** Mosaic's ground (the signed look, Dec 2026): a violet wall, waves of small tiles set along its top and its foot. */

/** The nine glazes, row by row from the wall's edge and round again: [dark, lit]. */
const GLAZES: readonly (readonly [string, string])[] = [
  ["139 136 175", "180 172 201"],
  ["74 65 111", "111 102 133"],
  ["47 126 136", "88 165 164"],
  ["55 143 138", "95 180 164"],
  ["149 143 171", "190 179 195"],
  ["231 194 142", "255 229 168"],
  ["150 111 162", "192 153 188"],
  ["95 66 114", "135 105 143"],
  ["124 105 163", "170 143 187"],
];
const STEP = 13;
const TILE = 11.3;
const RISE = 34.25;
const CREST = 300.71;
const PERIOD = 562;
const ROWS = 15;
/** The wave's low line is this far above the wall's edge. */
const FIRST = 44.8;

/** One wave from the top edge down; the foot is the same hand with the page turned over. */
function wave(ctx: CanvasRenderingContext2D, w: number, lit: readonly string[]): void {
  for (let row = 0; row < ROWS; row++) {
    const glaze = GLAZES[row % GLAZES.length]!;
    const line = lit[row % lit.length]!;
    // The rows sink into the wall as they leave its edge.
    const alpha = 0.27 - 0.017 * row;
    for (let k = 0; k * STEP - 16 < w; k++) {
      const x = k * STEP - 8;
      const turn = ((x - CREST) / PERIOD) * Math.PI * 2;
      const y = RISE * (1 - Math.cos(turn)) + row * STEP - FIRST;
      if (y < -TILE) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan(((RISE * Math.PI * 2) / PERIOD) * Math.sin(turn)));
      ctx.fillStyle = `rgb(${glaze[line[k % line.length] === "1" ? 1 : 0]} / ${alpha})`;
      ctx.beginPath();
      ctx.roundRect(-TILE / 2, -TILE / 2, TILE, TILE, 1.6);
      ctx.fill();
      // The glaze's edge catches light along its top and left.
      ctx.strokeStyle = `rgb(255 255 255 / ${alpha * 0.32})`; /* design-lint-ignore: game art */
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-TILE / 2 + 0.5, TILE / 2 - 1);
      ctx.lineTo(-TILE / 2 + 0.5, -TILE / 2 + 0.5);
      ctx.lineTo(TILE / 2 - 1, -TILE / 2 + 0.5);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function paintMosaicWall(ctx: CanvasRenderingContext2D, { w, h, head }: SceneSize): void {
  fillStops(
    ctx,
    head,
    h,
    [
      [0, "#333355"], /* design-lint-ignore: game art */
      [0.22, "#565479"], /* design-lint-ignore: game art */
      [0.39, "#46436b"], /* design-lint-ignore: game art */
      [0.6, "#3a365e"], /* design-lint-ignore: game art */
      [0.79, "#4e4670"], /* design-lint-ignore: game art */
      [1, "#2f2e52"], /* design-lint-ignore: game art */
    ],
    w,
  );
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, head, w, h - head);
  ctx.clip();
  ctx.translate(0, head);
  wave(ctx, w, WALL_TOP);
  ctx.translate(w, h - head);
  ctx.rotate(Math.PI);
  wave(ctx, w, WALL_FOOT);
  ctx.restore();
  grain(ctx, 0, head, w, h - head, 12, 0.06, 0.03);
}
