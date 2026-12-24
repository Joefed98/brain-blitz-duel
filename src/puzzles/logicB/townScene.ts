import { artRandom, glow, grain } from "./draw";
import type { SceneSize } from "./kit";
import { TOWN_SHORT, TOWN_TALL, type Town, type TownRow } from "./town.data";

/** Lamplighter's town at dusk (the signed look, Dec 2026): a warm sky, two strings of lights, the houses' lit windows. */

const SKY: readonly (readonly [number, string])[] = [
  [0, "#213655"],
  [0.061, "#2c4060"],
  [0.121, "#374a6b"],
  [0.182, "#425476"],
  [0.242, "#515a79"],
  [0.303, "#636077"],
  [0.364, "#746576"],
  [0.394, "#7d6775"],
  [0.444, "#706272"],
  [0.505, "#5b5b6d"],
  [0.566, "#475469"],
  [0.626, "#3a4e65"],
  [0.707, "#354a62"],
  [0.747, "#324860"],
  [1, "#2a405a"],
];

/** The two strings' heights (px under the header's foot less 52), folded so a wide screen repeats them. */
const fold = (x: number) => {
  const t = x % 936;
  return t > 468 ? 936 - t : t;
};
const RISING = (x: number) => 163.3 - 0.262 * fold(x) + 0.00013 * fold(x) ** 2;
const HANGING = (x: number) => 148 - 0.00068 * (fold(x) - 234) ** 2;

function lights(ctx: CanvasRenderingContext2D, w: number, dy: number): void {
  for (const [line, first] of [[RISING, 41], [HANGING, 17]] as const) {
    ctx.beginPath();
    for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, line(x) - 8 + dy);
    ctx.strokeStyle = "#1a2c42"; /* design-lint-ignore: game art */
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (let x = first; x < w + 10; x += 62) {
      const y = line(x) + dy;
      glow(ctx, x, y, 21, "214 160 62", 0.54);
      ctx.fillStyle = "#4e4a3c"; /* design-lint-ignore: game art */
      ctx.fillRect(x - 1.8, y - 7.6, 3.6, 4.6);
      ctx.beginPath();
      ctx.ellipse(x, y, 2.5, 3.5, 0, 0, Math.PI * 2);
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
      for (let i = 0; top - i * 16.9 > -7; i++) {
        const left = at(x) - (copy % 2 ? 4.4 : 0);
        const y = h - top + i * 16.9;
        if (lit.includes(i)) continue;
        ctx.fillStyle = dark;
        ctx.fillRect(left, y, 4.4, 7);
      }
    for (const [x, top, lit] of row.windows)
      for (const i of lit) {
        const left = at(x) - (copy % 2 ? 4.4 : 0);
        const y = h - top + i * 16.9;
        glow(ctx, left + 2.2, y + 3.5, 12, "214 160 62", 0.32);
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
  const warm = head + (h - head) * 0.3;
  const reach = Math.min(230, (h - head) * 0.29);
  for (let x = 285; x < w + 200; x += 620) glow(ctx, x, warm, 235, "236 176 118", 0.24, reach);
  const r = artRandom(7);
  for (let i = 0; i < Math.round((w * h) / 4200); i++) {
    const y = head + 4 + r() ** 1.4 * (h - head) * 0.46;
    ctx.fillStyle = `rgb(226 232 250 / ${(0.16 + r() * 0.4).toFixed(2)})`; /* design-lint-ignore: game art */
    ctx.beginPath();
    ctx.arc(r() * w, y, 0.4 + r() * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  lights(ctx, w, head - 52);
  const town: Town = h >= 756 ? TOWN_TALL : TOWN_SHORT;
  houses(ctx, town.far, town.width, size, "#384966", "#2f405b", "#a58d68"); /* design-lint-ignore: game art */
  houses(ctx, town.near, town.width, size, "#243952", "#21354d", "#a08660"); /* design-lint-ignore: game art */
  grain(ctx, 0, head, w, h - head, 3);
}
