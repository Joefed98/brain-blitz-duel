/**
 * Loopline's tagged pairs (fencesRev 2, 22 Dec 2026): two edges both used or both left out; an opposite pair uses exactly
 * one. Pure, and free of imports so fences.ts can use it; shared by phone and server.
 */
export interface LoopTie {
  a: number;
  b: number;
  opposite?: true;
}

/** The finished board: an edge without a line is left out. */
export function loopTiesHold(ties: readonly LoopTie[], lines: ReadonlySet<number>): boolean {
  return ties.every((t) => (lines.has(t.a) === lines.has(t.b)) !== Boolean(t.opposite));
}

/** Mid-play: broken only when both edges are decided (a line or a ✕) and disagree; a blank is undecided. */
export function loopTieBroken(tie: LoopTie, states: readonly number[]): boolean {
  const [x, y] = [states[tie.a] ?? 0, states[tie.b] ?? 0];
  return x !== 0 && y !== 0 && (x === y) === Boolean(tie.opposite);
}
