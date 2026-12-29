/**
 * Fillomino's solver (moved out of fillomino.server.ts on 14 Dec 2026, unchanged, so the review frames' development-only
 * solve can load it; fillomino.server.ts re-exports it, and the deal and its checks read it from there). Pure; integers
 * only. See fillomino.server.ts for what it proves and how.
 */
import { FILLOMINO_MAX_N, fillominoNeighbours, fillominoSolvedGrid } from "./fillomino";

export interface FillominoSolveResult {
  /** Solutions found, at most `limit`. */
  count: number;
  /** The first solution found (every square's number), or null. */
  solution: number[] | null;
  /** Every solution found (at most `limit`). */
  solutions: number[][];
  /** Search nodes visited. */
  nodes: number;
  /** Nodes with two or more ways on. */
  branches: number;
  /** True when the search stopped at its node budget (the count is then a lower bound). */
  exhausted: boolean;
}

/**
 * The solver's deductions as a person-style model (logicHuman.server.ts): each blank's possible numbers (a region may
 * not touch an equal full region and must have room to grow), forced numbers, and a region with one way to grow taking
 * it. State: the numbers set (0 blank) and, per square, the numbers ruled out.
 */
export function fillominoDeductions(size: number) {
  const n = size * size;
  const nbs: number[][] = Array.from({ length: n }, (_, c) => fillominoNeighbours(size, c));

  /** Groups of equal set numbers: id per square (−1 blank), each group's size and number. */
  const groupsOf = (vals: number[]) => {
    const id = new Int16Array(n).fill(-1);
    const sizes: number[] = [];
    const nums: number[] = [];
    const stack: number[] = [];
    for (let s0 = 0; s0 < n; s0++) {
      if (!vals[s0] || id[s0] !== -1) continue;
      const g = sizes.length;
      let count = 0;
      id[s0] = g;
      stack.push(s0);
      while (stack.length) {
        const c = stack.pop()!;
        count++;
        for (const nb of nbs[c]!) if (id[nb] === -1 && vals[nb] === vals[s0]) (id[nb] = g), stack.push(nb);
      }
      sizes.push(count);
      nums.push(vals[s0]!);
    }
    return { id, sizes, nums };
  };

  /**
   * For each number v, the size of every square's component of squares a v region could use: blanks that may still be v,
   * and v squares in groups not yet full. `reach[v * n + c]`.
   */
  const reachOf = (vals: number[], excl: Int32Array, gr: ReturnType<typeof groupsOf>): Int16Array => {
    const reach = new Int16Array((FILLOMINO_MAX_N + 1) * n);
    const comp = new Int16Array(n);
    const stack: number[] = [];
    const members: number[] = [];
    for (let v = 1; v <= FILLOMINO_MAX_N; v++) {
      const open = (c: number) => {
        const w = vals[c]!;
        if (w === 0) return !(excl[c]! & (1 << v));
        return w === v && gr.sizes[gr.id[c]!]! < v;
      };
      comp.fill(0);
      for (let s0 = 0; s0 < n; s0++) {
        if (comp[s0] || !open(s0)) continue;
        members.length = 0;
        comp[s0] = 1;
        stack.push(s0);
        while (stack.length) {
          const c = stack.pop()!;
          members.push(c);
          for (const nb of nbs[c]!) if (!comp[nb] && open(nb)) (comp[nb] = 1), stack.push(nb);
        }
        for (const c of members) reach[v * n + c] = members.length;
      }
    }
    return reach;
  };

  /**
   * Can square c (blank) take v? The groups it would join must total at most v (so it touches no full v group), and the
   * squares a v region could use from it must number at least v.
   */
  const canTake = (excl: Int32Array, gr: ReturnType<typeof groupsOf>, reach: Int16Array, c: number, v: number): boolean => {
    if (excl[c]! & (1 << v)) return false;
    let total = 1;
    let j0 = -1;
    let j1 = -1;
    let j2 = -1;
    for (const nb of nbs[c]!) {
      const g = gr.id[nb]!;
      if (g < 0 || gr.nums[g] !== v || g === j0 || g === j1 || g === j2) continue;
      if (j0 < 0) j0 = g;
      else if (j1 < 0) j1 = g;
      else j2 = g;
      total += gr.sizes[g]!;
    }
    if (total > v) return false;
    return total === v || reach[v * n + c]! >= v;
  };

  /** Propagates to a fixed point; returns the candidate masks, or null on a contradiction. */
  const propagate = (vals: number[], excl: Int32Array): { cand: Int32Array; gr: ReturnType<typeof groupsOf> } | null => {
    for (let round = 0; round < 200; round++) {
      const gr = groupsOf(vals);
      // Groups over their number are dead.
      for (let g = 0; g < gr.sizes.length; g++) if (gr.sizes[g]! > gr.nums[g]!) return null;
      const cand = new Int32Array(n);
      const reach = reachOf(vals, excl, gr);
      let changed = false;
      for (let c = 0; c < n; c++) {
        if (vals[c]) continue;
        let m = 0;
        for (let v = 1; v <= FILLOMINO_MAX_N; v++) if (canTake(excl, gr, reach, c, v)) m |= 1 << v;
        if (!m) return null;
        cand[c] = m;
        if ((m & (m - 1)) === 0) {
          vals[c] = 31 - Math.clz32(m);
          changed = true;
        }
      }
      if (changed) continue;
      // An unfinished group must grow: with one way on, it takes it; with none, dead.
      for (let g = 0; g < gr.sizes.length; g++) {
        const v = gr.nums[g]!;
        if (gr.sizes[g]! >= v) continue;
        let only = -1;
        let ways = 0;
        for (let c = 0; c < n && ways < 2; c++) {
          if (gr.id[c] !== g) continue;
          for (const nb of nbs[c]!) if (!vals[nb] && cand[nb]! & (1 << v) && nb !== only) (ways++, (only = nb));
        }
        if (ways === 0) return null;
        if (ways === 1) {
          vals[only] = v;
          changed = true;
          break;
        }
      }
      if (!changed) return { cand, gr };
    }
    return null;
  };

  return { n, nbs, groupsOf, propagate };
}

/** Counts solutions up to `limit`. `givens`: one per square, 0 = blank. */
export function solveFillomino(
  size: number,
  givens: readonly number[],
  limit = 2,
  budget = Infinity,
  /** The rules of deduction and the finished test (fillominoRev 4 adds its links to both, agreed/regionsSolve.ts). */
  rules: { d: Pick<ReturnType<typeof fillominoDeductions>, "n" | "nbs" | "propagate">; finished: (vals: readonly number[]) => boolean } = {
    d: fillominoDeductions(size),
    finished: (vals) => fillominoSolvedGrid(size, vals),
  },
): FillominoSolveResult {
  const { n, nbs, propagate } = rules.d;
  const res: FillominoSolveResult = { count: 0, solution: null, solutions: [], nodes: 0, branches: 0, exhausted: false };
  const ALL = (1 << (FILLOMINO_MAX_N + 1)) - 2; // bits 1…9
  const walk = (vals: number[], excl: Int32Array): void => {
    if (res.count >= limit || res.exhausted) return;
    res.nodes++;
    if (res.nodes > budget) {
      res.exhausted = true;
      return;
    }
    const state = propagate(vals, excl);
    if (!state) return;
    const { cand, gr } = state;
    // Branch on an unfinished region's growth (the one with fewest ways on), else on the blank with fewest candidates.
    let pick = -1;
    let pv = 0;
    let best = 99;
    for (let g = 0; g < gr.sizes.length; g++) {
      const v = gr.nums[g]!;
      if (gr.sizes[g]! >= v) continue;
      const ways: number[] = [];
      for (let c = 0; c < n; c++) {
        if (gr.id[c] !== g) continue;
        for (const nb of nbs[c]!) if (!vals[nb] && cand[nb]! & (1 << v) && !ways.includes(nb)) ways.push(nb);
      }
      if (ways.length < best) (best = ways.length), (pick = ways[0]!), (pv = v);
    }
    if (pick < 0) {
      for (let c = 0; c < n; c++) {
        if (vals[c]) continue;
        let k = 0;
        for (let m = cand[c]!; m; m &= m - 1) k++;
        if (k < best) (best = k), (pick = c);
      }
      if (pick >= 0) pv = 31 - Math.clz32(cand[pick]! & -cand[pick]!);
    }
    if (pick < 0) {
      if (rules.finished(vals)) {
        res.count++;
        if (!res.solution) res.solution = [...vals];
        res.solutions.push([...vals]);
      }
      return;
    }
    res.branches++;
    const take = [...vals];
    take[pick] = pv;
    walk(take, Int32Array.from(excl));
    if (res.count >= limit || res.exhausted) return;
    const other = Int32Array.from(excl);
    other[pick] = other[pick]! | (1 << pv);
    walk([...vals], other);
  };
  void ALL;
  walk(givens.map((v) => (v > 0 && v <= FILLOMINO_MAX_N ? v : 0)), new Int32Array(n));
  return res;
}

/** Solutions up to `limit` (2 proves uniqueness: 1 means exactly one). */
export function countFillominoSolutions(size: number, givens: readonly number[], limit = 2): number {
  return solveFillomino(size, givens, limit).count;
}

/** The grade of a board: branching nodes of the full uniqueness search. */
export function gradeFillomino(size: number, givens: readonly number[]): number {
  return solveFillomino(size, givens, 2).branches;
}
