/**
 * The world continued past the board (stage 12 N1, 5 Dec 2026; display only).
 *
 * Joe's game notes: the Retro games' filled-in bottom and side borders (flat gradients, lamps, an invented floor) become
 * each game's own world carried on past the board. A game hands its static backdrop painter (world units, the world's
 * own size: the sky, the court, the stage, the cabinet; never a play object) and this paints it into every part of the
 * play screen round the world, reflected at each of the world's edges: the row (or column) just outside an edge is the
 * one just inside it, so there is no seam and no step, whatever the backdrop, and the scenery runs on as far as the
 * screen goes (a reflection of a reflection beyond twice the world's size). Quiet and still: the backdrop alone, painted
 * once per size and per scene step (ArcadeArenaSlot's scene canvas, keyed by `key`), never per frame. Nothing here reads
 * or writes a sim.
 */
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import type { ArenaSceneView } from "./arenaScene.renderer";

/** The offscreen layer's pixels per world unit (the scene canvas is at most 2× a world unit on a phone). */
const RATIO = 2;
const layers = new Map<string, ArtCanvas | null>();

function layerFor(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): ArtCanvas | null {
  const id = `${key}:${w}x${h}`;
  let layer = layers.get(id);
  if (layer !== undefined) return layer;
  const canvas = artCanvas(Math.ceil(w * RATIO), Math.ceil(h * RATIO));
  const c = canvas && (artContext(canvas) as CanvasRenderingContext2D | null);
  if (canvas && c) {
    c.scale(RATIO, RATIO);
    paint(c);
  }
  layer = canvas && c ? canvas : null;
  if (layers.size > 24) layers.clear();
  layers.set(id, layer);
  return layer;
}

/**
 * Paints the backdrop `paint` (key it by everything it depends on) round the world: below it, beside it and above a
 * centred world, out to the view's edges, reflected at the world's edges. Where no offscreen canvas exists (Node checks)
 * nothing is drawn.
 */
export function paintWorldContinued(ctx: CanvasRenderingContext2D, view: ArenaSceneView, key: string, paint: (c: CanvasRenderingContext2D) => void): void {
  const W = view.worldW;
  const H = view.worldH;
  if (!(W > 0 && H > 0)) return;
  const top = Math.min(0, view.boxTop ?? 0);
  const outside = view.left < -0.01 || view.right > W + 0.01 || view.bottom > H + 0.01 || top < -0.01;
  if (!outside) return;
  const layer = layerFor(key, W, H, paint);
  if (!layer) return;
  ctx.save();
  // The whole view; the world's own tile is painted too, under the world, so an edge's fraction of a pixel never shows
  // the page behind (the old fills' SCENE_TUCK).
  ctx.beginPath();
  ctx.rect(view.left, top, view.right - view.left, view.bottom - top);
  ctx.clip();
  const i0 = Math.floor(view.left / W);
  const i1 = Math.floor((view.right - 1e-6) / W);
  const j0 = Math.floor(top / H);
  const j1 = Math.floor((view.bottom - 1e-6) / H);
  for (let i = i0; i <= i1; i++)
    for (let j = j0; j <= j1; j++) {
      const fx = Math.abs(i) % 2 === 1;
      const fy = Math.abs(j) % 2 === 1;
      ctx.save();
      ctx.translate(fx ? (i + 1) * W : i * W, fy ? (j + 1) * H : j * H);
      ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
      ctx.drawImage(layer as CanvasImageSource, 0, 0, W, H);
      ctx.restore();
    }
  ctx.restore();
}

/** A scene painter for a backdrop (memoised by key, so a stage hands the same function while its key holds). */
const painters = new Map<string, (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void>();
export function worldContinuedScene(key: string, paint: (c: CanvasRenderingContext2D) => void): (ctx: CanvasRenderingContext2D, view: ArenaSceneView) => void {
  let painter = painters.get(key);
  if (!painter) {
    painter = (ctx, view) => paintWorldContinued(ctx, view, key, paint);
    painters.set(key, painter);
  }
  return painter;
}
