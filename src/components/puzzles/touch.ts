/**
 * How touches reach a puzzle (2 Jan 2027, the fault hunt's second lap): what the boards share so that a real thumb's touch is
 * never thrown away. Input only: what a move does, costs and scores stays each game's own.
 */

/** A real thumb slides this far (px) in what its owner calls a tap. */
export const TAP_SLIP_PX = 14;

/**
 * The points a finger passed between two readings, the last one included, no further apart than `step`. A phone reports a quick
 * drag only every 8 to 16 ms, so at speed it jumps whole squares; a board that reads only the readings loses them.
 */
export function pointsBetween(from: { x: number; y: number }, to: { x: number; y: number }, step: number): { x: number; y: number }[] {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const n = Math.min(64, Math.max(1, Math.ceil(far / Math.max(1, step))));
  return Array.from({ length: n }, (_, i) => ({ x: from.x + ((to.x - from.x) * (i + 1)) / n, y: from.y + ((to.y - from.y) * (i + 1)) / n }));
}
