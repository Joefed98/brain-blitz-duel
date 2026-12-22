/**
 * A fast path counter for Trail's bank builder (trailRev 1): the same rules as trail.ts trCountSolutions, on bit boards. The
 * check counts every board again with the shared solver. A board is two 32-bit words, eight bits a row (rows 0 to 3, then 4
 * to 7), so squares never wrap from one row to the next. 1 and the last number are always given.
 */
import { trNeighbours, type TrailRules } from "../trail";

export interface PathCount {
  found: number;
  /** False when the budget ran out first. */
  settled: boolean;
}

export function countPaths(givens: readonly (number | null)[], side: number, rules: TrailRules | null, limit: number, budget: number): PathCount {
  const n = side * side;
  const lo = new Int32Array(n);
  const hi = new Int32Array(n);
  for (let c = 0; c < n; c++) {
    const bit = (Math.floor(c / side) % 4) * 8 + (c % side);
    if (c < 4 * side) lo[c] = 1 << bit;
    else hi[c] = 1 << bit;
  }
  const near = Array.from({ length: n }, (_, c) => trNeighbours(c, side));
  const at = new Int16Array(n + 2).fill(-1);
  givens.forEach((g, c) => g != null && (at[g] = c));
  const nextGiven = new Int16Array(n + 2).fill(-1);
  for (let s = n - 1; s >= 1; s--) nextGiven[s] = at[s + 1]! >= 0 ? s + 1 : nextGiven[s + 1]!;
  const start = at[1]!;
  const end = at[n]!;
  const far = (a: number, b: number) => Math.max(Math.abs(((a / side) | 0) - ((b / side) | 0)), Math.abs((a % side) - (b % side)));
  const region = rules?.regions ?? givens.map(() => 0);
  const need = rules?.crossings ?? [];
  const left = [...need];
  const rLo = need.map((_, r) => region.reduce((m, x, c) => (x === r ? m | lo[c]! : m), 0));
  const rHi = need.map((_, r) => region.reduce((m, x, c) => (x === r ? m | hi[c]! : m), 0));
  const rest = need.map((_, r) => region.filter((x) => x === r).length);

  let freeLo = 0;
  let freeHi = 0;
  for (let c = 0; c < n; c++) {
    freeLo |= lo[c]!;
    freeHi |= hi[c]!;
  }
  let outLo = 0;
  let outHi = 0;
  /** Every square of the mask reachable by king moves from the start squares (into outLo, outHi). */
  const spread = (aLo: number, aHi: number, mLo: number, mHi: number) => {
    for (;;) {
      const wl = aLo | (aLo << 1) | (aLo >>> 1);
      const wh = aHi | (aHi << 1) | (aHi >>> 1);
      const bl = (wl | (wl << 8) | (wl >>> 8) | ((wh & 0xff) << 24)) & mLo;
      const bh = (wh | (wh << 8) | (wh >>> 8) | (wl >>> 24)) & mHi;
      if (bl === aLo && bh === aHi) break;
      aLo = bl;
      aHi = bh;
    }
    outLo = aLo;
    outHi = aHi;
  };
  let found = 0;
  let nodes = 0;

  /** Whether the counts can still come out from `cell` with `free` squares to go. */
  const fits = (cell: number, free: number): boolean => {
    for (let r = 0; r < need.length; r++) {
      if (need[r]! < 0) continue;
      const k = left[r]!;
      const inside = region[cell] === r ? 1 : 0;
      if (k < 0 || k > 2 * rest[r]! + inside) return false;
      if ((k & 1) !== (inside ^ (region[end] === r ? 1 : 0))) return false;
      if (!inside && rest[r]! > 0 && k === 0) return false;
      if (inside && k === 0 && rest[r] !== free) return false;
    }
    for (let r = 0; r < need.length; r++) {
      if (need[r]! < 0 || !rest[r]) continue;
      // The region's unvisited squares lie in no more pieces than the visits its count still allows.
      let visits = region[cell] === r ? 1 + (left[r]! >> 1) : (left[r]! + 1) >> 1;
      let a = rLo[r]! & freeLo;
      let b = rHi[r]! & freeHi;
      if (visits >= rest[r]!) continue;
      while (a | b) {
        if (!visits--) return false;
        const seedLo = a & -a;
        spread(seedLo, seedLo ? 0 : b & -b, a, b);
        a &= ~outLo;
        b &= ~outHi;
      }
    }
    return true;
  };

  const go = (step: number, cell: number, prev: number): void => {
    if (found >= limit || ++nodes > budget) return;
    if (!fits(cell, n - step)) return;
    if (step === n) {
      found++;
      return;
    }
    spread(lo[cell]!, hi[cell]!, freeLo | lo[cell]!, freeHi | hi[cell]!);
    if (outLo !== (freeLo | lo[cell]!) || outHi !== (freeHi | hi[cell]!)) return;
    // Only squares beside the last one just lost a way in; one with a single way left must be the end.
    if (prev >= 0)
      for (const c of near[prev]!) {
        if (!(lo[c]! & freeLo) && !(hi[c]! & freeHi)) continue;
        let ways = 0;
        for (const x of near[c]!) if (x === cell || lo[x]! & freeLo || hi[x]! & freeHi) ways++;
        if (!ways || (ways === 1 && c !== end)) return;
      }
    const want = at[step + 1]!;
    const ng = nextGiven[step]!;
    for (const c of near[cell]!) {
      if (!(lo[c]! & freeLo) && !(hi[c]! & freeHi)) continue;
      if (want >= 0 ? c !== want : givens[c] != null) continue;
      if (ng > step + 1 && far(c, at[ng]!) > ng - step - 1) continue;
      const [from, to] = [region[cell]!, region[c]!];
      freeLo &= ~lo[c]!;
      freeHi &= ~hi[c]!;
      if (rules) {
        rest[to]!--;
        if (from !== to) {
          left[from]!--;
          left[to]!--;
        }
      }
      go(step + 1, c, cell);
      if (rules) {
        rest[to]!++;
        if (from !== to) {
          left[from]!++;
          left[to]!++;
        }
      }
      freeLo |= lo[c]!;
      freeHi |= hi[c]!;
      if (found >= limit || nodes > budget) return;
    }
  };
  freeLo &= ~lo[start]!;
  freeHi &= ~hi[start]!;
  if (rules) rest[region[start]!]!--;
  go(1, start, -1);
  return { found, settled: nodes <= budget };
}
