import { grain } from "./draw";
import type { SceneSize } from "./kit";
import { STARS_SHORT, STARS_TALL, TOWN_SHORT, TOWN_TALL, type Town, type TownRow } from "./town.data";

/** Lamplighter's town at dusk (the signed look, Dec 2026): a warm sky, two strings of lights, the houses' lit windows. */

const SKY: readonly (readonly [number, string])[] = [
  [0, "#223756"],
  [0.061, "#2d4161"],
  [0.121, "#384b6c"],
  [0.182, "#435577"],
  [0.242, "#525b7a"],
  [0.303, "#646178"],
  [0.364, "#756677"],
  [0.394, "#7e6876"],
  [0.444, "#716373"],
  [0.505, "#5c5c6e"],
  [0.566, "#48556a"],
  [0.626, "#3b4f66"],
  [0.707, "#364b63"],
  [0.747, "#334961"],
  [1, "#2b415b"],
];

/** The two strings' bulbs (px under the header's foot less 52), folded so a wide screen repeats them. */
const fold = (x: number) => {
  const t = x % 936;
  return t > 468 ? 936 - t : t;
};
const RISING = (x: number) => {
  const t = fold(x);
  return 160.47 - 0.15917 * t - 0.000605 * t ** 2 + 0.00000136 * t ** 3;
};
const HANGING = (x: number) => 147.53 - 0.000655 * (fold(x) - 235.4) ** 2;

/** A soft light that falls off evenly to its edge. */
function cone(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgb(${rgb} / ${alpha})`);
  g.addColorStop(1, `rgb(${rgb} / 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function lights(ctx: CanvasRenderingContext2D, w: number, dy: number): void {
  for (const [line, first] of [[RISING, 41], [HANGING, 17]] as const) {
    ctx.beginPath();
    for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, line(x) - 8 + dy);
    ctx.strokeStyle = "#1a2c42"; /* design-lint-ignore: game art */
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (let x = first; x < w + 10; x += 62) {
      const y = line(x) + dy;
      cone(ctx, x, y, 21, "214 160 62", 0.5);
      ctx.fillStyle = "#4e4a3c"; /* design-lint-ignore: game art */
      ctx.fillRect(x - 1.8, y - 7.6, 3.6, 4.6);
      ctx.beginPath();
      ctx.ellipse(x, y, 2.4, 3.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e6c884"; /* design-lint-ignore: game art */
      ctx.fill();
    }
  }
}

/** One row of houses, its copies mirrored in turn so a wide screen has no seam. */
function houses(ctx: CanvasRenderingContext2D, row: TownRow, width: number, size: SceneSize, wall: string, dark: string, glass: string): void {
  const { w, h } = size;
  for (let copy = 0; copy * width < w; copy++) {
    const at = (x: number) => copy * width + (copy % 2 ? width - x : x);
    ctx.beginPath();
    ctx.moveTo(at(0), h);
    for (const [x, up] of row.roofs) ctx.lineTo(at(x), h - up);
    ctx.lineTo(at(width), h - row.roofs[row.roofs.length - 1]![1]);
    ctx.lineTo(at(width), h);
    ctx.fillStyle = wall;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const [x, top, lit] of row.windows)
      for (let i = 0; top - i * 17 > -7; i++) {
        const left = at(x) - (copy % 2 ? 4.4 : 0);
        const y = h - top + i * 17;
        if (lit.includes(i)) continue;
        ctx.fillStyle = dark;
        ctx.fillRect(left, y, 4.4, 7);
      }
    for (const [x, top, lit] of row.windows)
      for (const i of lit) {
        const left = at(x) - (copy % 2 ? 4.4 : 0);
        const y = h - top + i * 17;
        cone(ctx, left + 2.2, y + 3.5, 10.6, "214 160 106", 0.25);
        ctx.fillStyle = glass;
        ctx.fillRect(left, y, 4.4, 7);
      }
    ctx.restore();
  }
}

export function paintTown(ctx: CanvasRenderingContext2D, size: SceneSize): void {
  const { w, h, head } = size;
  const sky = ctx.createLinearGradient(0, head, 0, h);
  for (const [at, colour] of SKY) sky.addColorStop(at, colour);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // The last warm light of the sunset, behind the board's right half.
  for (let x = 285; x < w + 200; x += 620) cone(ctx, x, head + (h - head) * 0.27, 190, "216 178 118", 0.29);
  const tall = h >= 756;
  const stars = tall ? STARS_TALL : STARS_SHORT;
  const width = tall ? 390 : 375;
  for (let copy = 0; copy * width < w; copy++)
    for (const [x, y, strength] of stars) {
      ctx.fillStyle = `rgb(226 232 250 / ${strength / 100})`; /* design-lint-ignore: game art */
      ctx.beginPath();
      ctx.arc(copy * width + (copy % 2 ? width - x : x), head + (y * (h - head)) / (tall ? 792 : 615), strength > 40 ? 0.8 : 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  lights(ctx, w, head - 52);
  const town: Town = tall ? TOWN_TALL : TOWN_SHORT;
  houses(ctx, town.far, town.width, size, "#384966", "#2f405b", "#a58d68"); /* design-lint-ignore: game art */
  houses(ctx, town.near, town.width, size, "#243952", "#21354d", "#a08660"); /* design-lint-ignore: game art */
  grain(ctx, 0, head, w, h - head, 3);
}
