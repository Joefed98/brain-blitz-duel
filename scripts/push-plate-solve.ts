/**
 * The exact push solver for Heave's shutter boards (pushRev 5, 22 Dec 2026): A* over (the plain crates, the gold crate, the
 * worker's reach) in pushes, with the real shutters and the refused pushes. Its bound is each crate's fewest pushes to a
 * mark of its own (the best matching), on the warehouse with its shutters open and no other crate, so it never says too
 * much. Used by scripts/push-plate-bank.ts and re-run by scripts/push-plate-check.ts.
 */
import type { PushGate } from "../src/lib/duel/push";
import { PUSH_CELLS, PUSH_COLS as N, type SlideDir } from "../src/lib/duel/types";

export interface PlateBoard { walls: number[]; targets: number[]; crates: number[]; pusher: number; gold: number; gates: PushGate[] }
const DIRS: SlideDir[] = ["U", "D", "L", "R"];
const STEP = [-N, N, -1, 1];
export interface PlateSolve { pushes: { cell: number; dir: SlideDir }[]; states: number }

/**
 * The fewest pushes. "none": every reachable state was tried and none solves it. "cap": gave up.
 * `once`: the gold plate may open its shutter only once (the gold crate never goes back on it).
 */
export function solvePlates(b: PlateBoard, max: number, cap: number, once = false): PlateSolve | "none" | "cap" {
  const wall = new Uint8Array(PUSH_CELLS);
  for (const w of b.walls) wall[w] = 1;
  const floor = Array.from({ length: PUSH_CELLS }, (_, c) => c).filter((c) => !wall[c]);
  const id = new Int8Array(PUSH_CELLS).fill(-1);
  floor.forEach((c, i) => (id[c] = i));
  const pow = floor.map((_, i) => 2 ** i);
  const T = b.targets.length;
  // Pushes from every square to each mark, one crate alone.
  const dist = b.targets.map((t) => {
    const d = new Uint8Array(PUSH_CELLS).fill(99);
    d[t] = 0;
    for (let f = [t], k = 1; f.length; k++) {
      const next: number[] = [];
      for (const c of f) for (const s of STEP) { const from = c - s, stand = from - s; if (from < 0 || from >= PUSH_CELLS || wall[from] || stand < 0 || stand >= PUSH_CELLS || wall[stand] || d[from] !== 99) continue; d[from] = k; next.push(from); }
      f = next;
    }
    return d;
  });
  const plate = b.gates.find((g) => g.gold)?.plate ?? -1;
  // For `once`: with the gold crate off its plate for good, each section must already hold as many crates as marks.
  const near = new Set([plate]);
  if (once) for (const c of near) for (const s of STEP) if (!wall[c + s] && !b.gates.some((g) => g.cell === c + s)) near.add(c + s);
  const nearMarks = b.targets.filter((t) => near.has(t)).length;
  const lower = (crates: readonly number[]): number => {
    let best = new Uint8Array(1 << T).fill(250);
    best[0] = 0;
    for (let i = 0; i < crates.length; i++) {
      const next = new Uint8Array(1 << T).fill(250);
      for (let m = 0; m < 1 << T; m++) {
        if (best[m]! >= 250) continue;
        for (let t = 0; t < T; t++) { if (m & (1 << t)) continue; const v = best[m]! + dist[t]![crates[i]!]!; if (v < 99 && v < next[m | (1 << t)]!) next[m | (1 << t)] = v; }
      }
      best = next;
    }
    return best[(1 << T) - 1]!;
  };
  const bounds = new Map<number, number>();
  const occ = new Uint8Array(PUSH_CELLS), seen = new Uint8Array(PUSH_CELLS), stack = new Int16Array(PUSH_CELLS);
  const isOpen = (g: PushGate, crates: readonly number[]) => (g.gold ? crates[0] === g.plate : crates.includes(g.plate));
  const setOcc = (crates: readonly number[]) => {
    occ.set(wall);
    for (const c of crates) occ[c] = 1;
    for (const g of b.gates) if (!isOpen(g, crates)) occ[g.cell] = 1;
  };
  /** Floods the worker's reach into `seen`; returns its lowest square. */
  const flood = (from: number): number => {
    seen.fill(0);
    seen[from] = 1;
    let n = 1, low = from;
    stack[0] = from;
    while (n) {
      const c = stack[--n]!;
      for (const s of STEP) { const t = c + s; if (!occ[t] && !seen[t]) { seen[t] = 1; if (t < low) low = t; stack[n++] = t; } }
    }
    return low;
  };
  // crates[0] is the gold one; the others are kept sorted.
  const start = [b.crates[b.gold]!, ...b.crates.filter((_, i) => i !== b.gold).sort((x, y) => x - y)];
  const keyOf = (crates: readonly number[], low: number, spent: boolean) => { let m = 0; for (let i = 1; i < crates.length; i++) m += pow[id[crates[i]!]!]!; return ((m * 41 + id[crates[0]!]!) * 41 + id[low]!) * 2 + (spent ? 1 : 0); };
  const boundOf = (crates: readonly number[]) => { let m = 0; for (const c of crates) m += pow[id[c]!]!; let v = bounds.get(m); if (v === undefined) bounds.set(m, (v = lower(crates))); return v; };
  interface S { crates: number[]; low: number; g: number; from: S | null; cell: number; dir: number; spent: boolean; key: number }
  setOcc(start);
  const low0 = flood(b.pusher), h0 = boundOf(start);
  if (h0 >= 99) return "none";
  const first: S = { crates: start, low: low0, g: 0, from: null, cell: -1, dir: -1, spent: false, key: keyOf(start, low0, false) };
  const buckets: S[][] = [];
  buckets[h0] = [first];
  const best = new Map<number, number>([[first.key, 0]]);
  let states = 0;
  for (let f = h0; f < buckets.length; f++) {
    const q = buckets[f];
    if (!q) continue;
    if (f > max) return "cap";
    while (q.length) {
      const s = q.pop()!;
      if (best.get(s.key)! < s.g) continue;
      if (s.crates.every((c) => b.targets.includes(c))) {
        const pushes: PlateSolve["pushes"] = [];
        for (let w: S | null = s; w?.from; w = w.from) pushes.unshift({ cell: w.cell, dir: DIRS[w.dir]! });
        return { pushes, states };
      }
      if (++states > cap) return "cap";
      setOcc(s.crates);
      flood(s.low);
      const reach = seen.slice();
      for (let i = 0; i < s.crates.length; i++) {
        const c = s.crates[i]!;
        for (let d = 0; d < 4; d++) {
          const to = c + STEP[d]!;
          if (!reach[c - STEP[d]!]) continue;
          setOcc(s.crates);
          if (occ[to]) continue;
          const crates = s.crates.slice();
          crates[i] = to;
          if (once && s.spent && to === plate && i === 0) continue;
          if (b.gates.some((g) => !isOpen(g, crates) && (g.cell === c || crates.includes(g.cell)))) continue;
          if (i > 0) { const rest = crates.slice(1).sort((x, y) => x - y); for (let k = 0; k < rest.length; k++) crates[k + 1] = rest[k]!; }
          const h = boundOf(crates);
          if (h >= 99) continue;
          setOcc(crates);
          const low = flood(c), spent = once && (s.spent || (i === 0 && c === plate));
          if (spent && crates.filter((x) => near.has(x)).length !== nearMarks) continue;
          const key = keyOf(crates, low, spent), g = s.g + 1;
          if ((best.get(key) ?? 999) <= g) continue;
          best.set(key, g);
          (buckets[g + h] ??= []).push({ crates, low, g, from: s, cell: c, dir: d, spent, key });
        }
      }
    }
  }
  return "none";
}
