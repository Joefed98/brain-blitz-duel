/**
 * The Action looks' rendered art (December 2026; display only): `public/action/<game>/<name>.webp`, baked from Cycles renders
 * of models built in code (docs/design/looks-dec-2026/action-2d/). An image is asked for the first time a renderer wants it
 * and drawn once it has arrived; until then `actionImage` answers null and the renderer draws a plain shape in its place, so
 * a round never waits for a picture. Where there is no `Image` (a check in Bun, a worker) every image is null. Nothing here is
 * read by a sim, a grader or the server.
 */
import { ACTION_ART } from "./actionArt.data";

export type ActionArtName = keyof typeof ACTION_ART;

const images = new Map<string, HTMLImageElement | null>();
let version = 0;

/** The image `/action/<name>.webp` once loaded, else null (and its load is started). */
export function actionImage(name: ActionArtName): HTMLImageElement | null {
  const known = images.get(name);
  if (known !== undefined) return known && known.complete && known.naturalWidth > 0 ? known : null;
  if (typeof Image === "undefined") {
    images.set(name, null);
    return null;
  }
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    version++;
  };
  img.onerror = () => {
    images.set(name, null);
  };
  img.src = `/action/${name}.webp?v=${ACTION_ART[name]}`;
  images.set(name, img);
  return null;
}

/** Changes each time an image arrives (a cached layer keyed on it repaints once with the image). */
export function actionArtVersion(): number {
  return version;
}

/** Starts loading every image of a game (its intro still and its stage call this), so they are there by the first frame. */
export function preloadActionArt(game: string): void {
  for (const name of Object.keys(ACTION_ART) as ActionArtName[]) if (name.startsWith(`${game}/`)) actionImage(name);
}

/** An offscreen canvas for a cached layer or sprite, or null where there is no document (a check in Bun). */
export function actionCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  return ctx ? { canvas, ctx } : null;
}

const glows = new Map<string, HTMLCanvasElement | null>();

/** A soft additive light, `r` px in radius, drawn from one cached sprite per colour and falloff (never a gradient a frame). */
export function actionGlow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, alpha: number, power: 1.5 | 2 | 3 = 2): void {
  if (alpha <= 0.004 || r <= 0.5) return;
  const key = `${colour}:${power}`;
  let sprite = glows.get(key);
  if (sprite === undefined) {
    const made = actionCanvas(128, 128);
    if (made) {
      const n = parseInt(colour.slice(1), 16);
      const g = made.ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.pow(1 - i / 12, power)})`);
      made.ctx.fillStyle = g;
      made.ctx.fillRect(0, 0, 128, 128);
    }
    sprite = made?.canvas ?? null;
    glows.set(key, sprite);
  }
  if (!sprite) return;
  const alphaWas = ctx.globalAlpha;
  const opWas = ctx.globalCompositeOperation;
  ctx.globalAlpha = alphaWas * Math.min(1, alpha);
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = alphaWas;
  ctx.globalCompositeOperation = opWas;
}

/** Draws an image centred on (x, y), `w` wide, turned by `rot`. */
export function actionSprite(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, rot = 0, alpha = 1): void {
  if (alpha <= 0.004) return;
  const h = (w * img.height) / img.width;
  const alphaWas = ctx.globalAlpha;
  ctx.globalAlpha = alphaWas * Math.min(1, alpha);
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
  ctx.globalAlpha = alphaWas;
}

/** A stable 0..1 per (n, k): scatter and shapes (display only). */
export function actionHash(n: number, k: number): number {
  let x = (Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** 0 before `a`, 1 after `b`, eased between. */
export const ramp = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
