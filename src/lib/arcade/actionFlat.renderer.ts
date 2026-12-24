/**
 * The flat 2D Action games' drawing kit (Moon Climb and Grappler, December 2026; display only): plain shapes, gradients and
 * tints, and pictures kept at the canvas's own scale so a frame costs a few drawImage calls. No game's look lives here.
 */
import { inActionFoot } from "./actionFoot.renderer";
import { actionCanvas, clamp01, mix } from "./actionArt";

export type Ctx = CanvasRenderingContext2D;
export type Pt = readonly [number, number];
export const TAU = Math.PI * 2;

export const path = (g: Ctx, pts: readonly Pt[], close = true): void => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
};
export const shape = (g: Ctx, pts: readonly Pt[], fill?: string | CanvasGradient | null, stroke?: string, w = 1): void => {
  path(g, pts);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = w;
    g.lineJoin = "round";
    g.stroke();
  }
};
export const rr = (g: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string | CanvasGradient | null, stroke?: string, lw = 1): void => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
};
export const disc = (g: Ctx, x: number, y: number, r: number, fill?: string | CanvasGradient | null, stroke?: string, lw = 1, sy = 1): void => {
  if (r <= 0) return;
  g.beginPath();
  g.ellipse(x, y, r, r * sy, 0, 0, TAU);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
};
export const clip = (g: Ctx, trace: () => void, draw: () => void): void => {
  g.save();
  trace();
  g.clip();
  draw();
  g.restore();
};
export const lin = (g: Ctx, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]): CanvasGradient => {
  const q = g.createLinearGradient(x0, y0, x1, y1);
  for (const [t, c] of stops) q.addColorStop(t, c);
  return q;
};
export const rad = (g: Ctx, x: number, y: number, r0: number, r1: number, stops: readonly (readonly [number, string])[]): CanvasGradient => {
  const q = g.createRadialGradient(x, y, r0, x, y, r1);
  for (const [t, c] of stops) q.addColorStop(t, c);
  return q;
};
/** #rrggbb between two colours. */
export const tint = (a: string, b: string, t: number): string => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp01(t))).toString(16).padStart(2, "0")).join("")}`;
export const rgba = (h: string, a: number): string => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
export const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const spline = (g: Ctx, p: readonly Pt[]): void => {
  g.beginPath();
  g.moveTo(p[0]![0], p[0]![1]);
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i]!;
    const b = p[i]!;
    const c = p[i + 1]!;
    const d = p[i + 2] ?? c;
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
};
export const along = (p: readonly Pt[], t: number): Pt => {
  const s = clamp01(t) * (p.length - 1);
  const i = Math.min(p.length - 2, Math.floor(s));
  return [mix(p[i]![0], p[i + 1]![0], s - i), mix(p[i]![1], p[i + 1]![1], s - i)];
};

/* ---------------------------------------------------------------- kept pictures */

interface Picture {
  image: HTMLCanvasElement;
  scale: number;
}
/** Each at up to two scales: the desktop layout runs the how-to-play demo beside the game. */
const pictures = new Map<string, Picture[]>();
/** The scale last drawn at outside the strip under a canvas (`inActionFoot`), which uses the pictures made for it. */
let play = 0;
/**
 * What `paint` draws over (x0, y0, w, h), kept as a picture under `key` at the canvas's own scale and put at (x, y); painted
 * straight on where nothing can be kept.
 */
export function kept(g: Ctx, key: string, x: number, y: number, box: readonly [number, number, number, number], paint: (g: Ctx) => void, limit = 90): void {
  const m = g.getTransform();
  const scale = Math.min(3, Math.max(0.25, Math.hypot(m.a, m.b)));
  const [x0, y0, w, h] = box;
  const foot = inActionFoot();
  if (!foot) play = scale;
  const sizes = pictures.get(key) ?? [];
  let made = sizes.find((p) => Math.abs(p.scale - (foot ? play : scale)) <= 0.0005) ?? (foot ? sizes[sizes.length - 1] : undefined);
  if (!made) {
    const c = actionCanvas(Math.ceil(w * scale), Math.ceil(h * scale));
    if (!c) {
      g.save();
      g.translate(x, y);
      paint(g);
      g.restore();
      return;
    }
    c.ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
    paint(c.ctx);
    made = { image: c.canvas, scale };
    pictures.delete(key);
    if (pictures.size >= limit) pictures.delete(pictures.keys().next().value!);
    pictures.set(key, [...sizes.slice(-1), made]);
  }
  // On whole canvas px where nothing is turned: one of its px to one of the canvas's is several times quicker to draw.
  let X = x + x0;
  let Y = y + y0;
  if (m.b === 0 && m.c === 0 && m.a === m.d && m.a === made.scale) {
    X = (Math.round(X * scale + m.e) - m.e) / scale;
    Y = (Math.round(Y * scale + m.f) - m.f) / scale;
  }
  g.drawImage(made.image, X, Y, made.image.width / made.scale, made.image.height / made.scale);
}
