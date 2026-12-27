/**
 * The Joulz games' shared paint kit (the December 2026 looks build): the electric light the five signed looks are made of
 * (soft glows, lightning, flares, sprites kept in small caches). Display only and pure: every shape comes from its
 * arguments and a hash, never Math.random, so a still, a replay and a live frame of the same state are the same picture.
 * Never imported by a sim, a grader or server code. Glows are cached sprites, not canvas shadows, so a full screen of
 * them stays cheap on a slow phone.
 */
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";

import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";

export type Ctx = CanvasRenderingContext2D;
export type Stops = readonly (readonly [number, string])[];
/** A colour as its three channels, for the alphas a glow needs. */
export type Rgb = readonly [number, number, number];

export const JZ_FONT = "Archivo, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
export const TAU = Math.PI * 2;

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const easeOut = (v: number) => 1 - (1 - clamp01(v)) ** 3;
export const easeIn = (v: number) => clamp01(v) ** 3;
export const easeInOut = (v: number) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};
/** 0 to 1 as `v` runs from `a` to `b`. */
export const span = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
/** Up over `a`…`b`, held, then down over `c`…`d`. */
export const pulse = (v: number, a: number, b: number, c: number, d: number) => Math.min(span(v, a, b), 1 - span(v, c, d));
export const rgba = (rgb: Rgb, a: number) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp01(a).toFixed(3)})`;

/** A stable 0…1 hash of two integers. */
export function hash(a: number, b: number): number {
  let h = (Math.round(a) * 374761393 + Math.round(b) * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Gradients, or the first stop's colour where a context has none (Node checks' stand-ins). */
export function linear(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: Stops): string | CanvasGradient {
  if (typeof c.createLinearGradient !== "function") return stops[0]![1];
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
export function radial(c: Ctx, x: number, y: number, r0: number, r1: number, stops: Stops, fx = x, fy = y): string | CanvasGradient {
  if (typeof c.createRadialGradient !== "function") return stops[0]![1];
  const g = c.createRadialGradient(fx, fy, r0, x, y, r1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
export function dash(c: Ctx, d: number[], offset = 0): void {
  if (typeof c.setLineDash !== "function") return;
  c.setLineDash(d);
  c.lineDashOffset = offset;
}
export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}
/** A box with its corners cut at 45°. */
export function cutRect(c: Ctx, x: number, y: number, w: number, h: number, k: number): void {
  c.beginPath();
  c.moveTo(x + k, y);
  c.lineTo(x + w - k, y);
  c.lineTo(x + w, y + k);
  c.lineTo(x + w, y + h - k);
  c.lineTo(x + w - k, y + h);
  c.lineTo(x + k, y + h);
  c.lineTo(x, y + h - k);
  c.lineTo(x, y + k);
  c.closePath();
}
export function polygon(c: Ctx, pts: readonly (readonly [number, number])[]): void {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
/** Light that adds up (sparks and beams), where the context can. */
export function additive(c: Ctx, on: boolean): void {
  c.globalCompositeOperation = on ? "lighter" : "source-over";
}

/** Screen px per world unit for this draw (the stage scales the world into its box). */
export function screenScale(ctx: Ctx): number {
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
  const s = m ? Math.hypot(m.a, m.b) / ratio : 1;
  return Number.isFinite(s) && s > 0.2 ? s : 1;
}

/** The same down the screen, for a world drawn to a slot of another shape (fillSlot). */
export function screenScaleY(ctx: Ctx): number {
  const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const ratio = typeof window === "undefined" ? 1 : arcadeCanvasRatio();
  const s = m ? Math.hypot(m.c, m.d) / ratio : 1;
  return Number.isFinite(s) && s > 0.2 ? s : 1;
}

/* ============================== Sprites ============================== */

const SPRITE_RATIO = 2;
const SPRITES_MAX = 72;
const sprites = new Map<string, ArtCanvas | null>();
/** A picture painted once at twice its size and kept (the least used goes first), or null with no canvas to paint on. */
export function sprite(key: string, w: number, h: number, paint: (c: Ctx) => void, ratio = SPRITE_RATIO): ArtCanvas | null {
  const seen = sprites.get(key);
  if (seen !== undefined) {
    sprites.delete(key);
    sprites.set(key, seen);
    return seen;
  }
  const canvas = artCanvas(Math.max(1, Math.ceil(w * ratio)), Math.max(1, Math.ceil(h * ratio)));
  const c = canvas && (artContext(canvas) as Ctx | null);
  if (canvas && c) {
    c.scale(ratio, ratio);
    paint(c);
  }
  const out = canvas && c ? canvas : null;
  if (sprites.size >= SPRITES_MAX) sprites.delete(sprites.keys().next().value!);
  sprites.set(key, out);
  return out;
}
/** The sprite drawn at (x, y), or painted straight there. */
export function drawSprite(c: Ctx, key: string, x: number, y: number, w: number, h: number, paint: (c: Ctx) => void, ratio = SPRITE_RATIO): void {
  const s = sprite(key, w, h, paint, ratio);
  if (s && typeof c.drawImage === "function") {
    c.drawImage(s as CanvasImageSource, x, y, w, h);
    return;
  }
  c.save();
  c.translate(x, y);
  paint(c);
  c.restore();
}

/** A soft round glow (a cached sprite scaled to its radius). */
export function glow(c: Ctx, x: number, y: number, r: number, rgb: Rgb, a: number): void {
  if (a <= 0.004 || r <= 0) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  const key = `glow:${rgb.join(",")}`;
  const s = sprite(key, 64, 64, (g) => {
    g.fillStyle = radial(g, 32, 32, 0, 32, [[0, rgba(rgb, 1)], [0.25, rgba(rgb, 0.62)], [0.5, rgba(rgb, 0.26)], [0.75, rgba(rgb, 0.07)], [1, rgba(rgb, 0)]]);
    g.fillRect(0, 0, 64, 64);
  });
  if (s && typeof c.drawImage === "function") c.drawImage(s as CanvasImageSource, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = was;
}

/** The current path stroked as light: wide and faint, then nearer, then its bright core. */
export function strokeLight(c: Ctx, rgb: Rgb, core: string, width: number, a = 1, reach = 5): void {
  c.lineJoin = "round";
  c.lineCap = "round";
  c.strokeStyle = rgba(rgb, 0.13 * a);
  c.lineWidth = width + reach * 2;
  c.stroke();
  c.strokeStyle = rgba(rgb, 0.26 * a);
  c.lineWidth = width + reach;
  c.stroke();
  c.strokeStyle = rgba(rgb, 0.7 * a);
  c.lineWidth = width + reach * 0.35;
  c.stroke();
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  c.strokeStyle = core;
  c.lineWidth = width;
  c.stroke();
  c.globalAlpha = was;
}

/**
 * The current path as smooth light, for a picture that is painted once and kept (many thin steps, so no ring shows round
 * the line). `reach` is how far the light runs out from the core.
 */
export function softLight(c: Ctx, rgb: Rgb, core: string, width: number, reach: number, a = 1, steps = 7): void {
  c.lineJoin = "round";
  c.lineCap = "round";
  for (let i = steps; i > 0; i--) {
    const k = i / steps;
    c.strokeStyle = rgba(rgb, (a * (1.35 - k)) / steps);
    c.lineWidth = width + reach * 2 * k * k;
    c.stroke();
  }
  c.strokeStyle = core;
  c.lineWidth = width;
  c.stroke();
}

/* ============================== Lightning ============================== */

export type Point = readonly [number, number];

/** A fractal lightning path between two points: `reach` px of wander at the first split, halving down to `min` px steps. */
export function boltPath(x0: number, y0: number, x1: number, y1: number, reach: number, seed: number, min = 5): Point[] {
  const out: Point[] = [[x0, y0]];
  const split = (ax: number, ay: number, bx: number, by: number, off: number, id: number, depth: number) => {
    const len = Math.hypot(bx - ax, by - ay);
    if (len <= min || depth > 9) {
      out.push([bx, by]);
      return;
    }
    const k = 0.5 + (hash(seed, id * 2 + 1) - 0.5) * 0.24;
    const d = (hash(seed, id * 2) * 2 - 1) * off;
    const mx = lerp(ax, bx, k) - ((by - ay) / len) * d;
    const my = lerp(ay, by, k) + ((bx - ax) / len) * d;
    split(ax, ay, mx, my, off * 0.56, id * 2 + 11, depth + 1);
    split(mx, my, bx, by, off * 0.56, id * 2 + 12, depth + 1);
  };
  split(x0, y0, x1, y1, reach, 1, 0);
  return out;
}
export function trace(c: Ctx, pts: readonly Point[], from = 0, to = 1): void {
  const n = pts.length - 1;
  const a = Math.floor(clamp01(from) * n);
  const b = Math.ceil(clamp01(to) * n);
  c.beginPath();
  for (let i = a; i <= b; i++) {
    const p = pts[i]!;
    if (i === a) c.moveTo(p[0], p[1]);
    else c.lineTo(p[0], p[1]);
  }
}
/** A round of lightning: `n` points on the circle, each off it by up to `wander`. */
export function ringPath(x: number, y: number, r: number, wander: number, seed: number, from = 0, to = TAU, step = 7): Point[] {
  const n = Math.max(8, Math.round(((to - from) * r) / step));
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    const at = to - from >= TAU - 0.001 && i === n ? 0 : i;
    const off = (hash(seed, at) * 2 - 1) * wander + (hash(seed + 7, Math.floor(at / 4)) * 2 - 1) * wander;
    out.push([x + Math.cos(a) * (r + off), y + Math.sin(a) * (r + off)]);
  }
  return out;
}

/* ============================== Flares and shards ============================== */

/** A four-point star of light, its points drawn out thin. */
export function flare(c: Ctx, x: number, y: number, across: number, down: number, waist: number, core: string, a = 1): void {
  if (a <= 0.004) return;
  const was = c.globalAlpha;
  c.globalAlpha = was * clamp01(a);
  c.fillStyle = core;
  c.beginPath();
  c.moveTo(x - across, y);
  const w = waist * 1.5;
  const n = waist * 0.2;
  c.bezierCurveTo(x - w, y - n, x - n, y - w, x, y - down);
  c.bezierCurveTo(x + n, y - w, x + w, y - n, x + across, y);
  c.bezierCurveTo(x + w, y + n, x + n, y + w, x, y + down);
  c.bezierCurveTo(x - n, y + w, x - w, y + n, x - across, y);
  c.fill();
  c.globalAlpha = was;
}

/** Shards thrown out from a point: `k` 0 to 1 is how far the burst has run. */
export function shards(c: Ctx, x: number, y: number, n: number, reach: number, k: number, seed: number, colours: readonly string[], size = 1, sink = 0): void {
  if (k <= 0 || k >= 1) return;
  const was = c.globalAlpha;
  c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = hash(seed, i * 5) * TAU;
    const far = reach * (0.35 + 0.65 * hash(seed, i * 5 + 1));
    const speed = easeOut(k);
    const r = far * speed;
    const len = (6 + 20 * hash(seed, i * 5 + 2)) * (1 - k * 0.6) * size;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r + sink * k * k;
    c.globalAlpha = was * clamp01((1 - k) * 1.7) * (0.55 + 0.45 * hash(seed, i * 5 + 3));
    c.strokeStyle = colours[Math.floor(hash(seed, i * 5 + 4) * colours.length)]!;
    c.lineWidth = (0.8 + 1.6 * hash(seed, i * 5 + 6)) * size;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len + sink * k * 0.08);
    c.stroke();
  }
  c.globalAlpha = was;
}

/** Fine straight needles thrown out from a point, long at first and thinner as they go. `k` 0 to 1 is how far they have run. */
export function needles(c: Ctx, x: number, y: number, n: number, reach: number, k: number, seed: number, colours: readonly string[], sink: number): void {
  if (k <= 0 || k >= 1) return;
  const was = c.globalAlpha;
  c.lineCap = "butt";
  for (let i = 0; i < n; i++) {
    const h = (j: number) => hash(seed + 3, i * 7 + j);
    const ang = h(0) * TAU;
    const far = reach * (0.3 + 0.7 * h(1));
    const r = far * easeOut(k);
    const len = (12 + 58 * h(2) ** 1.6) * (1 - 0.72 * k);
    const px = x + Math.cos(ang) * (r + 8);
    const py = y + Math.sin(ang) * (r + 8) + sink * k * k;
    c.globalAlpha = was * clamp01((1 - k) * 2.2) * (0.62 + 0.38 * h(3));
    c.strokeStyle = colours[Math.floor(h(4) * colours.length)]!;
    c.lineWidth = 0.9 + 1.7 * h(5) ** 2;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len);
    c.stroke();
  }
  c.globalAlpha = was;
}

/** The Joulz bolt mark, centred, `s` px tall. */
export function boltMark(c: Ctx, x: number, y: number, s: number): void {
  const k = s / 20;
  c.beginPath();
  c.moveTo(x + 1.6 * k, y - 10 * k);
  c.lineTo(x - 6 * k, y + 1.6 * k);
  c.lineTo(x - 0.8 * k, y + 1.6 * k);
  c.lineTo(x - 1.8 * k, y + 10 * k);
  c.lineTo(x + 6 * k, y - 2.2 * k);
  c.lineTo(x + 0.9 * k, y - 2.2 * k);
  c.closePath();
}

/** Two short discharges peel away from the contact, leaving the centre legible.
 * Only the event's age arrives here. No retained particles or second clock. */
export function discharge(c: Ctx, x: number, y: number, radius: number, age: number, rgb: Rgb): void {
  if (age < 0 || age >= 15) return;
  const p = age / 15;
  const reach = radius * easeOut(p);
  const light = (1 - p) ** 2;
  c.save();
  for (const side of [-1, 1]) {
    const tip = x + side * (radius * 0.4 + reach);
    const line = boltPath(x + side * radius * 0.32, y, tip, y - side * reach * 0.24, radius * 0.21, side * 23 + Math.floor(age / 3), 3);
    trace(c, line, p, 1);
    strokeLight(c, rgb, "white", 1.1, light, 3);
    glow(c, tip, y - side * reach * 0.24, radius * 0.52, rgb, light);
  }
  c.restore();
}
