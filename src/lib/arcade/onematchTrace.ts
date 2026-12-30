/** A trace is local. Before ignition only the next bomb on each actual arm is visible.
 * Afterwards the trace uses what stood on the board on the exact beat a blast left. */
import { OM_DX, OM_DY, OM_LOOSE, omArms, omTurned, type OneMatchBoard, type OneMatchChain } from "./onematch";

function standing(board: OneMatchBoard, start: number, d: number, chain?: OneMatchChain, beat = 0): number {
  let x = start % board.w;
  let y = Math.floor(start / board.w);
  for (;;) {
    x += OM_DX[d]!;
    y += OM_DY[d]!;
    if (x < 0 || y < 0 || x >= board.w || y >= board.h) return -1;
    const i = y * board.w + x;
    if (!board.cells[i]) continue;
    const gone = chain?.when[i] ?? -1;
    if (gone < 0 || gone > beat) return i;
  }
}

export function omFirstHits(board: OneMatchBoard, start: number, turns: number): number[] {
  const cell = board.cells[start];
  if (!cell) return [];
  const arms = cell & OM_LOOSE ? omTurned(omArms(cell), turns) : omArms(cell);
  const hits: number[] = [];
  for (let d = 0; d < 4; d++) {
    if (!(arms & (1 << d))) continue;
    const i = standing(board, start, d);
    if (i >= 0) hits.push(i);
  }
  return hits;
}

export interface MissedLink {
  from: number;
  stop: number;
  to: number;
  reason: "Blast stopped here" | "Arm faced away" | "No arm this way";
}

/** One connection we can explain, not a claim that changing it alone solves the board. */
export function omMissedLink(board: OneMatchBoard, chain: OneMatchChain): MissedLink | null {
  for (const shot of chain.shots) {
    if (shot.to < 0) continue;
    const to = standing(board, shot.to, shot.dir, chain, chain.when[shot.from]!);
    if (to >= 0 && chain.when[to] === -1) return { from: shot.from, stop: shot.to, to, reason: "Blast stopped here" };
  }
  for (const { from } of chain.shots) {
    for (let d = 0; d < 4; d++) {
      const to = standing(board, from, d, chain, chain.when[from]!);
      if (to >= 0 && chain.when[to] === -1) {
        return { from, stop: from, to, reason: board.cells[from]! & OM_LOOSE ? "Arm faced away" : "No arm this way" };
      }
    }
  }
  return null;
}
