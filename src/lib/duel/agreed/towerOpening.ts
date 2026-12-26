/**
 * Hanoi, towerRev 3 (22 Dec 2026): what a start's shortest routes ask of a player before the largest ring is home, for
 * choosing deals by the structure of the opening. Every shortest route is walked at once (the spreads a given number of
 * moves nearer, from the exact distances), so a fact here holds on all of them, not on one stored route. Codes as in
 * towerScatterSolve.ts (gold 0, two bits a ring, ring 1 lowest). Pure.
 */
import { scatterMove } from "../towerScatterSolve";

export interface TowerOpening {
  /** The exact fewest moves. */
  par: number;
  /** The latest move any shortest route brings the largest ring to gold on, as a share of par. */
  largestHomeBy: number;
  /** The smaller of the two waiting stacks when the largest ring moves, at least this many rings on every shortest route. */
  secondStack: number;
  /** Neighbouring sizes already sharing a post at the start. */
  pairs: number;
  /** The longest run of neighbouring sizes on one post that no shortest route touches before the largest ring is home. */
  keptRun: number;
  /** First moves that tidy (a ring onto the next size up) and yet lie on no shortest route. */
  falseOpenings: number;
  /** The smallest rings start tidy together, and every shortest route has them apart when the ring under them lifts. */
  splitsTidyStack: boolean;
}

const POSTS = 4;
const postOf = (code: number, ring: number) => Math.floor(code / POSTS ** (ring - 1)) % POSTS;

/** `distance` gives the exact fewest moves from any spread. */
export function towerOpening(start: number, n: number, distance: (code: number) => number): TowerOpening {
  const par = distance(start);
  let pairs = 0;
  for (let d = 1; d < n; d++) if (postOf(start, d) === postOf(start, d + 1)) pairs++;
  let tidy = 1;
  while (tidy < n && postOf(start, tidy + 1) === postOf(start, 1)) tidy++;
  let under = 0;
  for (let d = tidy + 1; d <= n && !under; d++) if (postOf(start, d) === postOf(start, 1)) under = d;

  let falseOpenings = 0;
  for (let from = 0; from < POSTS; from++)
    for (let to = 0; to < POSTS; to++) {
      const next = scatterMove(start, n, from, to);
      if (next === null || distance(next) < par) continue;
      const moved = Math.round(Math.log2(Math.abs(next - start) / Math.abs(to - from)) / 2) + 1;
      if (moved < n && postOf(start, moved + 1) === to) falseOpenings++;
    }

  const touched = new Array<boolean>(n + 1).fill(false);
  let secondStack = n;
  let last = 0;
  let splits = tidy >= 2 && under > 0;
  let layer = new Set<number>([start]);
  for (let k = 1; layer.size && k <= par; k++) {
    const after = new Set<number>();
    for (const at of layer)
      for (let from = 0; from < POSTS; from++)
        for (let to = 0; to < POSTS; to++) {
          const next = scatterMove(at, n, from, to);
          if (next === null || distance(next) !== par - k) continue;
          const ring = Math.round(Math.log2(Math.abs(next - at) / Math.abs(to - from)) / 2) + 1;
          touched[ring] = true;
          if (ring === under && postOf(at, ring) === postOf(start, ring)) {
            let whole = true;
            for (let d = 2; d <= tidy; d++) if (postOf(at, d) !== postOf(at, 1)) whole = false;
            if (whole) splits = false;
          }
          if (ring === n && to === 0) {
            last = k;
            const held = [0, 0, 0, 0];
            for (let d = 1; d < n; d++) held[postOf(at, d)]!++;
            held.sort((a, b) => b - a);
            secondStack = Math.min(secondStack, held[1]!);
          } else after.add(next);
        }
    layer = after;
  }
  let keptRun = 0;
  for (let d = 1, run = 0; d <= n; d++) {
    run = touched[d] ? 0 : run && postOf(start, d) === postOf(start, d - 1) ? run + 1 : 1;
    keptRun = Math.max(keptRun, run);
  }
  return { par, largestHomeBy: last / par, secondStack, pairs, keptRun, falseOpenings, splitsTidyStack: splits };
}
