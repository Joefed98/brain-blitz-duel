/**
 * Whether a canvas is falling far behind the screen (presentation only; it reads the clock, never a sim).
 *
 * The shared governor (src/lib/fx/lowEnd.ts) leaves out any frame over 100 ms as a stall, so a phone whose every frame is
 * that slow would never be judged. A picture that asks this drops to its light version after about a second of frames over
 * SLOW_GAP, well clear of a screen held at 30 Hz (33 ms), and stays there while the page lives, as the governor does.
 */
const SLOW_GAP = 48;
const STALL = 600;
const ENOUGH = 14;
const last = new WeakMap<object, { at: number; slow: number }>();
let behind = false;

/** Called once a frame with the canvas being drawn. */
export function framesBehind(ctx: { canvas?: unknown }): boolean {
  const node = ctx.canvas as HTMLCanvasElement | undefined;
  if (behind || !node?.isConnected) return behind;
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
