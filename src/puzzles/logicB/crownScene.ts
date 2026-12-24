import { fillStops, grain } from "./draw";
import type { SceneSize } from "./kit";

/** Crowns' wallpaper (the signed look, Dec 2026): court purple, a fine diamond lattice, a lily on every other crossing. */
const X = 88;
const Y = 96;

function lily(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgb(150 112 134 / 0.5)"; /* design-lint-ignore: game art */
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.bezierCurveTo(4.4, -5, 3.4, -1, 1.5, 2.4);
  ctx.lineTo(-1.5, 2.4);
  ctx.bezierCurveTo(-3.4, -1, -4.4, -5, 0, -11);
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 1.8, 2.4);
    ctx.bezierCurveTo(side * 2.6, -3.6, side * 8.8, -5.4, side * 9.2, -0.6);
    ctx.bezierCurveTo(side * 9.2, 2, side * 6, 2, side * 6.2, 0);
    ctx.bezierCurveTo(side * 5, -0.6, side * 4, 0.8, side * 3.8, 2.4);
    ctx.moveTo(side * 0.9, 4.4);
    ctx.quadraticCurveTo(side * 3.6, 5.2, side * 3.2, 8);
    ctx.quadraticCurveTo(side * 1.4, 7, side * 0.9, 4.4);
  }
  ctx.rect(-4.6, 2.6, 9.2, 1.7);
  ctx.moveTo(0, 4.4);
  ctx.lineTo(1.6, 7.8);
  ctx.lineTo(0, 10.6);
  ctx.lineTo(-1.6, 7.8);
  ctx.fill();
  ctx.restore();
}

export function paintCourt(ctx: CanvasRenderingContext2D, { w, h, head }: SceneSize): void {
  fillStops(
    ctx,
    head,
    h,
    [
      [0, "#34245a"],
      [0.05, "#3c2959"],
      [0.12, "#4b3164"],
      [0.2, "#5f3f75"],
      [0.27, "#573a70"],
      [0.36, "#443068"],
      [0.46, "#392b5f"],
      [0.57, "#332958"],
      [0.67, "#3b2a5b"],
      [0.77, "#4c3062"],
      [0.84, "#4d3162"],
      [0.92, "#42295b"],
      [1, "#302050"],
    ],
    w,
  );
  // The light gathers in the middle of the wall, over the board.
  const glow = ctx.createRadialGradient(w / 2, head + (h - head) * 0.21, 0, w / 2, head + (h - head) * 0.21, Math.max(w * 0.62, 240));
  glow.addColorStop(0, "rgb(150 100 160 / 0.26)"); /* design-lint-ignore: game art */
  glow.addColorStop(1, "rgb(150 100 160 / 0)"); /* design-lint-ignore: game art */
  ctx.fillStyle = glow;
  ctx.fillRect(0, head, w, h - head);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, head, w, h - head);
  ctx.clip();
  ctx.strokeStyle = "rgb(176 140 172 / 0.2)"; /* design-lint-ignore: game art */
  ctx.lineWidth = 0.8;
  const top = head + 3;
  ctx.beginPath();
  const reach = h + w + Y * 2;
  for (let x = -Math.ceil(reach / X) * X; x < reach; x += X) {
    const tall = h - top + Y;
    const run = (tall * (X / 2)) / (Y / 2);
    ctx.moveTo(x + X / 2, top);
    ctx.lineTo(x + X / 2 + run, top + tall);
    ctx.moveTo(x + X / 2, top);
    ctx.lineTo(x + X / 2 - run, top + tall);
  }
  ctx.stroke();
  for (let row = 0; top + row * (Y / 2) < h + 12; row++) {
    const y = top + row * (Y / 2);
    for (let x = 0; x < w + X; x += X) {
      if (row % 2 === 0) lily(ctx, x + X / 2, y);
      ctx.fillStyle = "rgb(178 138 146 / 0.6)"; /* design-lint-ignore: game art */
      ctx.beginPath();
      ctx.arc(row % 2 === 0 ? x : x + X / 2, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  grain(ctx, 0, head, w, h - head, 31, 0.06, 0.04);
}
