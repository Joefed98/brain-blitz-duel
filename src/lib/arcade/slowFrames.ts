/**
 * Whether a canvas is falling far behind the screen (presentation only; it reads the clock, never a sim).
 *
 * The shared governor (src/lib/fx/lowEnd.ts) leaves out any frame over 100 ms as a stall, so a phone whose every frame is
 * that slow would never be judged. A picture that asks this drops to its light version after about a second of frames over
 * SLOW_GAP, well clear of a screen held at 30 Hz (33 ms), and stays there while the page lives, as the governor does.
 * A test or a picture that pins full effects (`window.__duelzEffects = "full"`, as lowEnd.ts reads it) gets the full one.
 */
const pinnedFull = () => typeof window !== "undefined" && (window as { __duelzEffects?: unknown }).__duelzEffects === "full";
const SLOW_GAP = 48;
const STALL = 600;
const ENOUGH = 14;
const last = new WeakMap<object, { at: number; slow: number }>();
let behind = false;

/** Called once a frame with the canvas being drawn. */
export function framesBehind(ctx: { canvas?: unknown }): boolean {
  const node = ctx.canvas as HTMLCanvasElement | undefined;
  if (behind || !node?.isConnected || pinnedFull()) return behind;
  const at = performance.now(), had = last.get(node);
  if (!had) {
    last.set(node, { at, slow: 0 });
    return false;
  }
  const gap = at - had.at;
  had.at = at;
  if (gap > STALL) had.slow = 0;
  else had.slow = gap > SLOW_GAP ? had.slow + 1 : Math.max(0, had.slow - 2);
  return (behind = had.slow >= ENOUGH);
}

/**
 * Whether a canvas keeps missing frames on a screen that has shown it can run at 60: the sooner, gentler sign, for a picture
 * whose light version is hard to tell from its full one. A screen held at 30 Hz never shows 60, so it is never judged late.
 */
const ON_TIME = 18;
const LATE = 21;
const misses = new WeakMap<object, { at: number; quick: number; late: number }>();
let late = false;
export function framesLate(ctx: { canvas?: unknown }): boolean {
  const node = ctx.canvas as HTMLCanvasElement | undefined;
  if (late || !node?.isConnected || pinnedFull()) return late;
  const at = performance.now();
  const had = misses.get(node);
  if (!had) {
    misses.set(node, { at, quick: 0, late: 0 });
    return false;
  }
  const gap = at - had.at;
  had.at = at;
  if (gap < ON_TIME) had.quick++;
  if (gap > STALL) had.late = 0;
  else had.late = gap > LATE ? had.late + 1 : Math.max(0, had.late - 0.25);
  return (late = had.quick >= 5 && had.late >= 5);
}

/**
 * Whether a canvas keeps missing 45 frames a second over its first half second or so, whatever its screen has shown before: for a picture
 * too heavy for a weak phone to show one quick frame first, which framesLate would then never judge. A screen held at 30 Hz is
 * judged too, so it is only for a picture whose light version plays and reads the same (Vertigo's rolling race in 2D).
 */
const HELD = 23;
const held = new WeakMap<object, { at: number; slow: number }>();
let heavy = false;
export function framesHeavy(ctx: { canvas?: unknown }): boolean {
  const node = ctx.canvas as HTMLCanvasElement | undefined;
  if (heavy || !node?.isConnected || pinnedFull()) return heavy;
  const at = performance.now(), had = held.get(node);
  if (!had) {
    held.set(node, { at, slow: 0 });
    return false;
  }
  const gap = at - had.at;
  had.at = at;
  if (gap > STALL) had.slow = 0;
  else had.slow = gap > HELD ? had.slow + 1 : Math.max(0, had.slow - 0.5);
  return (heavy = had.slow >= 12);
}

/**
 * Asked by a 3D view as it draws: throws once its frames run far behind, or, on a machine that draws WebGL without a GPU,
 * once it keeps missing 60. The stage takes the throw as it takes any view that can't draw: 2D from that frame on, in its
 * light version.
 */
export function leave3dIfSlow(host: { software: boolean; renderer?: { domElement: unknown } | null }): void {
  const canvas = { canvas: host.renderer?.domElement };
  if (framesBehind(canvas) || (host.software && (framesLate(canvas) || slowPaint(canvas)))) throw new Error("too slow for 3D");
}

/** A local decoration pass can step down sooner than the shared effects tier.
 * Three consecutive missed 20 Hz frames on this canvas. Ignore pauses and
 * unmounted images. This never changes the dimensions or the simulation. */
const paintCosts = new WeakMap<HTMLCanvasElement, { at: number; late: number }>();
export function slowPaint(ctx: { canvas?: unknown }): boolean {
  const canvas = ctx.canvas as HTMLCanvasElement | undefined;
  if (!canvas?.isConnected || pinnedFull()) return false;
  const cost = paintCosts.get(canvas);
  if (cost && cost.late >= 3) return true;
  const at = performance.now();
  if (!cost) {
    paintCosts.set(canvas, { at, late: 0 });
    return false;
  }
  const gap = at - cost.at;
  cost.at = at;
  cost.late = gap > 50 && gap <= STALL ? cost.late + 1 : 0;
  return cost.late >= 3;
}

/** Read the last decision without timing two points on the same frame.
 * The existing light backing-store tier keeps CSS geometry and tap space. */
export function slowCanvasRatio(canvas: HTMLCanvasElement, ratio: number): number {
  return (paintCosts.get(canvas)?.late ?? 0) >= 3 && !pinnedFull() ? Math.min(ratio, 0.75) : ratio;
}
