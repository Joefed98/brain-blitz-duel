/**
 * The Retro looks' pixel stage (the signed December 2026 looks: Tempo, Fission, Spacewalk, Rally, Wavefront, Pinball):
 * everything that plays is drawn on a 2 px pixel grid, with smooth light laid over it. A game paints its frame with
 * ordinary canvas calls in its own units; here that frame is held in a small buffer, one pixel a grid square, copied up
 * with hard edges, and its bright parts are laid back over it as a soft glow. Display only, never read by a sim.
 *
 * The grid is a whole number of device pixels, so squares are even and never shimmer. Where there is no offscreen canvas
 * (Node checks, SSR) or the context has no transform, the frame is painted straight onto the canvas.
 */
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";

type Ctx = CanvasRenderingContext2D;

/** The phone the looks were drawn on, CSS px: its grid square is 2 px (195 squares across). */
const GRID_W = 195;
const GRID_H = 308;

export interface PixelGrid {
  /** A grid square's side, in the caller's units. */
  g: number;
  cols: number;
  rows: number;
}

/** The grid for a frame `w` x `h` (the caller's units) on this canvas. */
export function pixelGrid(ctx: Ctx, w: number, h: number): PixelGrid {
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const a = t && t.a > 0 ? t.a : 1;
  const px = Math.max(1, Math.round(Math.min((w * a) / GRID_W, (h * a) / GRID_H)));
  const g = px / a;
  return { g, cols: Math.max(1, Math.ceil(w / g - 0.01)), rows: Math.max(1, Math.ceil(h / g - 0.01)) };
}

interface Surface {
  canvas: ArtCanvas;
  c: Ctx;
}
interface Surfaces {
  size: string;
  frame: Surface | null;
  half: Surface | null;
  glow: Surface | null;
  still: Map<string, Surface | null>;
}
const kept = new WeakMap<object, Map<string, Surfaces>>();

function surface(cols: number, rows: number): Surface | null {
  const canvas = artCanvas(cols, rows);
  const c = canvas ? artContext(canvas) : null;
  return canvas && c ? { canvas, c: c as Ctx } : null;
}

function surfaces(ctx: Ctx, key: string, grid: PixelGrid): Surfaces {
  let games = kept.get(ctx);
  if (!games) kept.set(ctx, (games = new Map()));
  const size = `${grid.cols}x${grid.rows}x${grid.g}`;
  let s = games.get(key);
  if (!s || s.size !== size) {
    const quarter = (n: number) => Math.max(1, Math.ceil(n / 2));
    s = {
      size,
      frame: surface(grid.cols, grid.rows),
      half: surface(quarter(grid.cols), quarter(grid.rows)),
      glow: surface(quarter(quarter(grid.cols)), quarter(quarter(grid.rows))),
      still: new Map(),
    };
    games.set(key, s);
  }
  return s;
}

export interface PixelPass {
  c: Ctx;
  grid: PixelGrid;
  /** Paints scenery that does not change once, and copies it in from then on. `id` names everything it depends on. */
  still: (id: string, paint: (c: Ctx) => void) => void;
  /** The same, handed back to copy parts from (a grid square a pixel); null where there is no offscreen canvas. */
  layer: (id: string, paint: (c: Ctx) => void) => ArtCanvas | null;
}

/**
 * Paints one frame through the grid. `glow` (0 to 1) is how much of its bright parts is laid over it as light; it is
 * left out on a phone that has shown it is slow.
 */
export function pixelStage(ctx: Ctx, key: string, w: number, h: number, glow: number, paint: (pass: PixelPass) => void): void {
  const grid = pixelGrid(ctx, w, h);
  const s = surfaces(ctx, key, grid);
  const direct = (c: Ctx): PixelPass => ({ c, grid, still: (_id, scenery) => scenery(c), layer: () => null });
  if (!s.frame) {
    paint(direct(ctx));
    return;
  }
  const { canvas, c } = s.frame;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, grid.cols, grid.rows);
  c.setTransform(1 / grid.g, 0, 0, 1 / grid.g, 0, 0);
  const layer = (id: string, scenery: (c: Ctx) => void): ArtCanvas | null => {
    let made = s.still.get(id);
    if (made === undefined) {
      if (s.still.size >= 16) s.still.clear();
      made = surface(grid.cols, grid.rows);
      if (made) {
        made.c.setTransform(1 / grid.g, 0, 0, 1 / grid.g, 0, 0);
        scenery(made.c);
      }
      s.still.set(id, made);
    }
    return made?.canvas ?? null;
  };
  paint({
    c,
    grid,
    layer,
    still: (id, scenery) => {
      const made = layer(id, scenery);
      if (!made) {
        scenery(c);
        return;
      }
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(made as CanvasImageSource, 0, 0);
      c.restore();
    },
  });
  const smooth = ctx.imageSmoothingEnabled;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas as CanvasImageSource, 0, 0, grid.cols * grid.g, grid.rows * grid.g);
  if (glow > 0 && s.half && s.glow && !arcadeReducedEffects()) {
    const shrink = (from: Surface, to: Surface) => {
      to.c.setTransform(1, 0, 0, 1, 0, 0);
      to.c.globalCompositeOperation = "copy";
      to.c.globalAlpha = 1;
      to.c.imageSmoothingEnabled = true;
      to.c.drawImage(from.canvas as CanvasImageSource, 0, 0, to.canvas.width, to.canvas.height);
    };
    shrink(s.frame, s.half);
    // The bright parts alone: the picture times itself.
    s.half.c.globalCompositeOperation = "multiply";
    s.half.c.drawImage(canvas as CanvasImageSource, 0, 0, s.half.canvas.width, s.half.canvas.height);
    shrink(s.half, s.glow);
    // Both widths of light in one picture, half of each, so the screen is lit by one layer and not two (the frame rate
    // pass, 24 Dec 2026: stretching them over the canvas was most of what these games painted).
    const { c: light, canvas: lit } = s.half;
    light.globalCompositeOperation = "copy";
    light.globalAlpha = 0.5;
    light.drawImage(lit as CanvasImageSource, 0, 0);
    light.globalCompositeOperation = "lighter";
    light.drawImage(s.glow.canvas as CanvasImageSource, 0, 0, lit.width, lit.height);
    light.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha *= glow;
    ctx.drawImage(lit as CanvasImageSource, 0, 0, grid.cols * grid.g, grid.rows * grid.g);
  }
  ctx.restore();
  ctx.imageSmoothingEnabled = smooth;
}

/** Ordered dithering, 4 x 4: laid over a gradient it breaks it into the pixel picture's fine checks. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let ditherTile: ArtCanvas | null | undefined;
export function ditherWash(c: Ctx, grid: PixelGrid, strength: number): void {
  if (ditherTile === undefined) {
    const s = surface(4, 4);
    if (s && typeof s.c.fillRect === "function") {
      BAYER.forEach((v, i) => {
        const t = (v + 0.5) / 16 - 0.5;
        s.c.fillStyle = t > 0 ? `rgba(255,255,255,${(t * 0.5).toFixed(3)})` : `rgba(0,0,0,${(-t * 0.9).toFixed(3)})`;
        s.c.fillRect(i % 4, Math.floor(i / 4), 1, 1);
      });
    }
    ditherTile = s?.canvas ?? null;
  }
  if (!ditherTile || typeof c.createPattern !== "function") return;
  const pattern = c.createPattern(ditherTile as CanvasImageSource, "repeat");
  if (!pattern) return;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = strength;
  c.fillStyle = pattern;
  c.fillRect(0, 0, grid.cols, grid.rows);
  c.restore();
}

export type Point = readonly [number, number];

/** A filled shape. */
export function fillShape(c: Ctx, points: readonly Point[], fill: string | CanvasGradient): void {
  c.fillStyle = fill;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

/** `#RRGGBB` at an opacity. */
export function inkAt(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

/** Two `#RRGGBB` colours mixed: 0 is `a`, 1 is `b`. */
export function inkMix(a: string, b: string, k: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const m = (s: number) => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * k);
  return `#${((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1)}`;
}

/** A gradient from stops; a flat colour where the canvas has none (test stubs). */
export function wash(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]): string | CanvasGradient {
  if (typeof c.createLinearGradient !== "function") return stops[0]![1];
  const g = c.createLinearGradient(x0, y0, x1, y1);
  if (!g || typeof g.addColorStop !== "function") return stops[0]![1];
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

/** A soft round light. */
export function halo(c: Ctx, x: number, y: number, r: number, colour: string, alpha: number): void {
  if (typeof c.createRadialGradient !== "function" || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  if (!g || typeof g.addColorStop !== "function") return;
  g.addColorStop(0, inkAt(colour, alpha));
  g.addColorStop(0.45, inkAt(colour, alpha * 0.35));
  g.addColorStop(1, inkAt(colour, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
