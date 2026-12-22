/**
 * Builds a Loopline board with tagged pairs (fencesRev 2, 22 Dec 2026) from a seed: a loop, pairs that suit the level,
 * then the fewest numbers that leave one loop with the pairs. An 8 × 8 can take seconds, so the banks are built by
 * scripts/loopline-agreed-bank.ts. Pure, seeded.
 */
import { cellEdges, edgeDots, fencesEdgeCount } from "../fences";
import { randomLoop, solveFencesTied } from "../fences.server";
import { personSeconds, solveLikePerson } from "../logicHuman.server";
import type { SeededRng } from "../seededRng";
import type { FencesPuzzleData } from "../types";
import { FENCES_REV_AGREED, LOOPLINE_AGREED, type LooplineLevel } from "./loopline";
import type { LoopTie } from "./loopTies";

const middle = (size: number, e: number): [number, number] => {
  const [a, b] = edgeDots(size, e);
  const w = size + 1;
  return [(Math.floor(a / w) + Math.floor(b / w)) / 2, ((a % w) + (b % w)) / 2];
};
const apart = (size: number, a: number, b: number) => {
  const [x, y] = [middle(size, a), middle(size, b)];
  return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]);
};

/** One try; null when a test fails: one loop with the pairs, two or more without any one of them, fair for a person. */
export function buildLoopline(rng: SeededRng, level: LooplineLevel): FencesPuzzleData | null {
  const L = LOOPLINE_AGREED.levels[level];
  const { size } = L;
  const solution = randomLoop(rng, size);
  const on = new Set(solution);
  const edges = Array.from({ length: fencesEdgeCount(size) }, (_, e) => e);
  const off = edges.filter((e) => !on.has(e));
  const cellsOf = (e: number) => Array.from({ length: size * size }, (_, c) => c).filter((c) => (cellEdges(size, c) as readonly number[]).includes(e));

  const ties: LoopTie[] = [];
  const bare = new Set<number>();
  const taken = new Set<number>();
  for (const kind of L.ties) {
    let tie: LoopTie | null = null;
    for (let k = 0; k < 40 && !tie; k++) {
      const used = kind === "used" || (kind !== "unused" && rng.below(2) === 0);
      const a = rng.pick(used ? solution : off);
      const b = rng.pick(kind === "opposite" ? (used ? off : solution) : used ? solution : off);
      if (a === b || taken.has(a) || taken.has(b) || apart(size, a, b) < (kind === "remote" ? size / 2 : 2)) continue;
      tie = kind === "opposite" ? { a, b, opposite: true } : { a, b };
      if (kind === "remote") for (const c of [...cellsOf(a), ...cellsOf(b)]) bare.add(c);
    }
    if (!tie) return null;
    ties.push(tie);
    taken.add(tie.a).add(tie.b);
  }

  const clues = Array.from({ length: size * size }, (_, c) => (bare.has(c) ? -1 : cellEdges(size, c).filter((e) => on.has(e)).length));
  const one = () => solveFencesTied(size, clues, ties).solutions === 1;
  if (!one()) return null;
  // The numbers round a tagged edge go first, so the pair has something to say.
  const beside = new Set(ties.flatMap((t) => [...cellsOf(t.a), ...cellsOf(t.b)]));
  const order = rng.shuffle(Array.from({ length: size * size }, (_, c) => c)).sort((a, b) => Number(beside.has(b)) - Number(beside.has(a)));
  for (const c of order) {
    if (clues[c]! < 0) continue;
    if (clues.filter((v) => v >= 0).length <= L.minClues) break;
    const keep = clues[c]!;
    clues[c] = -1;
    if (!one()) clues[c] = keep;
  }
  if (ties.some((_, i) => solveFencesTied(size, clues, ties.filter((_t, j) => j !== i)).solutions < 2)) return null;
  const board: FencesPuzzleData = { type: "fences", fencesRev: FENCES_REV_AGREED, size, clues, ties, solution, timeLimitMs: L.timeLimitMs, levelFullByS: L.fullByS };
  const person = solveLikePerson(board);
  if (!person.solved || person.eliminations < L.person[0] || person.eliminations > L.person[1] || personSeconds(board, person) > L.timeLimitMs / 1000) return null;
  return board;
}
