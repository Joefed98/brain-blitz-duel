/**
 * The crown (Crowns' signed look, Dec 2026), once for the board's SVG and the finish's canvas. Units: 100 from the left
 * pearl to the right, the origin at the middle of its square.
 */
export const CROWN_BODY = "M-43 28L-50 -27L-22 -3L0 -44L22 -3L50 -27L43 28Z";
export const CROWN_BAND = "M-44.5 28H44.5V50H-44.5Z";
export const CROWN_STRIP = "M-38 36H38V43.5H-38Z";
export const CROWN_GLEAM = "M-38.5 -7L-35 20M-37.5 -6L-24 5";
export const CROWN_PEARLS: readonly (readonly [number, number])[] = [
  [-50, -28],
  [0, -44],
  [50, -28],
];
/** The gold from left to right, for the body and the band's strip. */
export const CROWN_GOLD: readonly (readonly [number, string])[] = [
  [0, "#eab052"],
  [0.2, "#f9cf78"],
  [0.4, "#fdeeb4"],
  [0.54, "#efb552"],
  [0.66, "#d08a34"],
  [0.86, "#9a5019"],
  [1, "#d08a3e"],
];

export interface CrownPose {
  x: number;
  y: number;
  /** Pearl to pearl (px). */
  size: number;
  turn?: number;
  /** 0 to 1: from the board's heavy outline to the finish's fine brown one (as signed, each in its own picture). */
  fine?: number;
  /** 0 to 1: the ruby on its front. */
  ruby?: number;
  /** 0 to 1: the last light's gold line round it (the loss). */
  rim?: number;
}

let paths: { body: Path2D; band: Path2D; strip: Path2D; gleam: Path2D } | null = null;

export function drawCrown(ctx: CanvasRenderingContext2D, { x, y, size, turn = 0, fine = 0, ruby = 0, rim = 0 }: CrownPose): void {
  paths ??= { body: new Path2D(CROWN_BODY), band: new Path2D(CROWN_BAND), strip: new Path2D(CROWN_STRIP), gleam: new Path2D(CROWN_GLEAM) };
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size / 100, size / 100);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const gold = ctx.createLinearGradient(-46, 0, 46, 0);
  for (const [at, colour] of CROWN_GOLD) gold.addColorStop(at, colour);
  const mix = (a: number, b: number) => a + (b - a) * fine;
  const ink = `rgb(${mix(43, 92)} ${mix(19, 44)} ${mix(32, 16)})`; /* design-lint-ignore: game art */
  ctx.strokeStyle = ink;
  ctx.lineWidth = mix(9.5, 4.6);
  if (rim > 0) {
    ctx.save();
    ctx.translate(0, 2);
    ctx.strokeStyle = `rgb(240 196 96 / ${0.9 * rim})`; /* design-lint-ignore: game art */
    ctx.lineWidth = 10.4;
    ctx.stroke(paths.body);
    ctx.stroke(paths.band);
    ctx.restore();
  }
  if (ctx.shadowBlur || ctx.shadowOffsetY) {
    // The shadow is the whole crown's: thrown once by its shape, or every piece would darken the gold under it.
    ctx.fillStyle = ink;
    ctx.fill(paths.body);
    ctx.fill(paths.band);
    ctx.shadowColor = "transparent";
  }
  ctx.fillStyle = gold;
  ctx.fill(paths.body);
  ctx.stroke(paths.body);
  ctx.lineWidth = 5;
  ctx.fillStyle = ink;
  ctx.fill(paths.band);
  ctx.stroke(paths.band);
  ctx.fillStyle = gold;
  if (fine > 0) {
    // The band is gold nearly to its edges.
    ctx.fillRect(mix(-38, -44.5), mix(36, 32.5), mix(76, 89), mix(7.5, 13));
  } else ctx.fill(paths.strip);
  ctx.strokeStyle = "rgb(255 253 240 / 0.95)"; /* design-lint-ignore: game art */
  ctx.lineWidth = 3.4;
  ctx.stroke(paths.gleam);
  for (const [px, py] of CROWN_PEARLS) {
    const pearl = ctx.createRadialGradient(px - 2.5, py - 3, 0, px, py, 9);
    pearl.addColorStop(0, "#ffffff"); /* design-lint-ignore: game art */
    pearl.addColorStop(0.45, "#fbf6dd"); /* design-lint-ignore: game art */
    pearl.addColorStop(1, "#d8cfb4"); /* design-lint-ignore: game art */
    ctx.fillStyle = pearl;
    ctx.strokeStyle = "#3d4a50"; /* design-lint-ignore: game art */
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (ruby > 0) {
    const gem = ctx.createRadialGradient(-4, 1.5, 0, 0, 6, 12.5 * ruby);
    gem.addColorStop(0, "#ffc4bd"); /* design-lint-ignore: game art */
    gem.addColorStop(0.3, "#fb5a55"); /* design-lint-ignore: game art */
    gem.addColorStop(0.7, "#ee3036"); /* design-lint-ignore: game art */
    gem.addColorStop(1, "#c81f2e"); /* design-lint-ignore: game art */
    ctx.fillStyle = gem;
    ctx.strokeStyle = "#6a3412"; /* design-lint-ignore: game art */
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 6, 12 * ruby, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
