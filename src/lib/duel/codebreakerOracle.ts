/**
 * Codebreaker's oracle (Dec 2026, codebreakerRev 1): a fixed, deterministic way to crack any code, used to prove each
 * level's par (codebreakerLevels.ts) for EVERY code of the level (scripts/codebreaker-check.ts) and by the checks' kit
 * players. Never shipped in a deal and never run by the phone: the deal draws a uniform code, because the proof covers
 * them all.
 *
 * The strategy: the level's standard opening (Easy 012, Normal 0011, Hard 00112, Expert 001122), then at each step the
 * guess that leaves the smallest worst-case group of codes still possible (minimax), chosen from the possible codes (up
 * to the shape's ORACLE_POOL of them, in canonical order) plus an even spread of codes from the whole set, a possible
 * code winning a tie. Integers only; same tree every run.
 *
 * Worst cases (every code): Easy 4, Normal 5, Hard 7, Expert 8 (the levels' par). Expert's whole tree takes about 25 s.
 */

import { allCodebreakerCodes } from "./codebreaker";

/** Per shape: at most this many possible codes are tried as the next guess, plus this many spread over the whole set. */
export const ORACLE_POOL: Readonly<Record<string, readonly [pool: number, spread: number]>> = {
  "3x4": [24, 24],
  "4x6": [1296, 1296],
  "5x7": [400, 400],
  "6x8": [300, 300],
};

export const ORACLE_OPENING: Readonly<Record<string, readonly number[]>> = {
  "3x4": [0, 1, 2],
  "4x6": [0, 0, 1, 1],
  "5x7": [0, 0, 1, 1, 2],
  "6x8": [0, 0, 1, 1, 2, 2],
};

export interface OracleShape {
  pegs: number;
  colours: number;
  repeats: boolean;
}

export interface OracleTree {
  shape: OracleShape;
  codes: number[][];
  /** For each code index, the tries the oracle needs (1 = the opening was the code). */
  depth: Int8Array;
  /** The guess (code index) at each node, keyed by the feedback history ("" root, then "f1,f2,…"). */
  guess: Map<string, number>;
  worst: number;
  histogram: number[];
}

/** Builds the oracle's whole decision tree for a shape (deterministic). */
export function buildOracleTree(shape: OracleShape): OracleTree {
  const { pegs: n, colours: k, repeats } = shape;
  const codes = allCodebreakerCodes(n, k, repeats);
  const N = codes.length;
  const D = new Uint8Array(N * n);
  codes.forEach((c, i) => c.forEach((v, p) => (D[i * n + p] = v)));
  const cs = new Int8Array(k);
  const cg = new Int8Array(k);
  const W = n + 1;
  const fb = (a: number, b: number) => {
    cs.fill(0);
    cg.fill(0);
    let ex = 0;
    const ao = a * n;
    const bo = b * n;
    for (let p = 0; p < n; p++) {
      const x = D[ao + p]!;
      const y = D[bo + p]!;
      if (x === y) ex++;
      else {
        cs[x]!++;
        cg[y]!++;
      }
    }
    let co = 0;
    for (let c = 0; c < k; c++) co += cs[c]! < cg[c]! ? cs[c]! : cg[c]!;
    return ex * W + co;
  };
  const WIN = n * W;
  const cnt = new Int32Array(W * W);
  const [poolMax, spreadMax] = ORACLE_POOL[`${n}x${k}`] ?? [300, 300];
  const step = Math.max(1, Math.floor(N / spreadMax));
  const spread: number[] = [];
  for (let i = 0; i < N; i += step) spread.push(i);
  const pick = (c: Int32Array): number => {
    if (c.length <= 2) return c[0]!;
    const inC = new Set<number>(c);
    const pool: number[] = [...(c.length <= poolMax ? c : c.subarray(0, poolMax)), ...spread.filter((x) => !inC.has(x))];
    let best = -1;
    let bw = Number.MAX_SAFE_INTEGER;
    let bc = false;
    for (const g of pool) {
      cnt.fill(0);
      let w = 0;
      for (const x of c) {
        const f = fb(x, g);
        if (++cnt[f]! > w) {
          w = cnt[f]!;
          if (w > bw) break;
        }
      }
      const ic = inC.has(g);
      if (w < bw || (w === bw && ic && !bc)) {
        bw = w;
        best = g;
        bc = ic;
      }
    }
    return best;
  };
  const opening = ORACLE_OPENING[`${n}x${k}`];
  const openIdx = opening ? codes.findIndex((c) => c.every((v, i) => v === opening[i])) : -1;
  const depth = new Int8Array(N);
  const guess = new Map<string, number>();
  let worst = 0;
  const histogram: number[] = [];
  const solve = (c: Int32Array, d: number, key: string, g0: number) => {
    const g = g0 >= 0 ? g0 : pick(c);
    guess.set(key, g);
    const groups = new Map<number, number[]>();
    for (const x of c) {
      const f = fb(x, g);
      let a = groups.get(f);
      if (!a) groups.set(f, (a = []));
      a.push(x);
    }
    for (const [f, a] of [...groups].sort((p, q) => p[0] - q[0])) {
      if (f === WIN) {
        depth[g] = d;
        worst = Math.max(worst, d);
        histogram[d] = (histogram[d] ?? 0) + 1;
        continue;
      }
      solve(Int32Array.from(a), d + 1, key ? `${key},${f}` : `${f}`, -1);
    }
  };
  solve(Int32Array.from({ length: N }, (_, i) => i), 1, "", openIdx);
  for (let i = 0; i < histogram.length; i++) histogram[i] ??= 0;
  return { shape, codes, depth, guess, worst, histogram };
}

/** The oracle's tries on one code, as guesses in order (the last is the code), from a built tree. */
export function oracleLine(tree: OracleTree, code: readonly number[]): number[][] {
  const n = tree.shape.pegs;
  const out: number[][] = [];
  let key = "";
  for (let i = 0; i < 16; i++) {
    const g = tree.guess.get(key);
    if (g === undefined) break;
    const guess = tree.codes[g]!;
    out.push(guess);
    let ex = 0;
    const cs = new Array<number>(tree.shape.colours).fill(0);
    const cg = new Array<number>(tree.shape.colours).fill(0);
    for (let p = 0; p < n; p++) {
      if (guess[p] === code[p]) ex++;
      else {
        cs[code[p]!]!++;
        cg[guess[p]!]!++;
      }
    }
    let co = 0;
    for (let c = 0; c < cs.length; c++) co += Math.min(cs[c]!, cg[c]!);
    if (ex === n) break;
    const f = ex * (n + 1) + co;
    key = key ? `${key},${f}` : `${f}`;
  }
  return out;
}
