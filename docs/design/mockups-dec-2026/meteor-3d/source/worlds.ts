/**
 * The three shapes, as squares and headings (prototype only: nothing here is used by the app).
 * A place is `cell`; a heading is `h`. Every world answers the same questions, so one set of rules and one set of computer
 * players run on all of them, and the renderer only has to turn a place into a point in space.
 */
export type V3 = [number, number, number];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const AX: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const axOf = (v: V3) => AX.findIndex((a) => dot(a, v) > 0.7);

export interface Move { cell: number; h: number; warp?: number }
export interface World {
  kind: "box" | "cube" | "drum";
  n: number;
  /** One square on, going `h`. Null: glass. `warp` is the mouth it went in by (`cell` is then the other mouth). */
  go(cell: number, h: number, warps?: number[]): Move | null;
  /** The headings a swipe can choose from here (never back). */
  turns(cell: number, h: number): number[];
  lane(cell: number, h: number): boolean;
  /** The place in the world's own flat measure, and the way a heading points in it. */
  at(cell: number): V3;
  dir(cell: number, h: number): V3;
  /** Whether a player can see a thing at `b` from `a` going `h` (the beginner's search time). */
  sees(a: number, h: number, b: number): boolean;
  laneCells(): number[];
  /** The mouth straight through from this one (box: null, any two places). */
  through(cell: number): number | null;
}

/* ── inside a glass box, N a side ── */
export function box(N: number, lanes: { axis: 0 | 1 | 2; a: number; b: number }[]): World {
  const id = (p: V3) => p[0] + p[1] * N + p[2] * N * N;
  const at = (c: number): V3 => [c % N, Math.floor(c / N) % N, Math.floor(c / (N * N))];
  const others = (ax: number) => [0, 1, 2].filter((i) => i !== ax);
  const onLane = (c: number, h: number) => lanes.some((l) => {
    if (h >> 1 !== l.axis) return false;
    const [i, j] = others(l.axis);
    const p = at(c);
    return p[i!] === l.a && p[j!] === l.b;
  });
  return {
    kind: "box", n: N ** 3, at, dir: (_c, h) => AX[h]!,
    go(c, h, warps) {
      const q = add(at(c), AX[h]!);
      if (q.some((v) => v < 0 || v >= N)) return null;
      const cell = id(q);
      const w = warps?.indexOf(cell) ?? -1;
      return w < 0 ? { cell, h } : { cell: warps![w ^ 1]!, h, warp: cell };
    },
    turns: (_c, h) => [0, 1, 2, 3, 4, 5].filter((k) => k >> 1 !== h >> 1),
    lane: onLane,
    sees(a, h, b) { const d = add(at(b), at(a), -1); return dot(norm(d), AX[h]!) > 0.72; },
    laneCells: () => lanes.flatMap((l) => Array.from({ length: N }, (_, k) => { const p: V3 = [0, 0, 0]; const [i, j] = others(l.axis); p[l.axis] = k; p[i!] = l.a; p[j!] = l.b; return id(p); })),
    through: () => null,
  };
}

/* ── the outside of a cube, N squares a side: a place is a point on a face, a heading one of the six ways in space ── */
export function cube(N: number, belts: { axis: 0 | 1 | 2; at: number }[]): World & { face(c: number): number } {
  const H = (N - 1) / 2;
  const pts: V3[] = [];
  const faces: number[] = [];
  const key = new Map<string, number>();
  const name = (f: number, p: V3) => `${f}:${p.map((v) => Math.round(v * 2)).join()}`;
  AX.forEach((n, f) => {
    const [u, v] = [0, 1, 2].filter((i) => i !== f >> 1) as [number, number];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p: V3 = [n[0] * (H + 0.5), n[1] * (H + 0.5), n[2] * (H + 0.5)];
      p[u] = i - H; p[v] = j - H;
      key.set(name(f, p), pts.length); pts.push(p); faces.push(f);
    }
  });
  const step = (c: number, h: number): Move => {
    const f = faces[c]!, p = pts[c]!, q = add(p, AX[h]!);
    const ax = h >> 1;
    if (Math.abs(q[ax]!) <= H) return { cell: key.get(name(f, q))!, h };
    // Over the edge: the face the heading points at, on its row nearest the old face, going down away from it.
    const r: V3 = [...p];
    r[ax] = AX[h]![ax]! * (H + 0.5);
    r[f >> 1] = AX[f]![f >> 1]! * H;
    return { cell: key.get(name(h, r))!, h: f ^ 1 };
  };
  const through = (c: number) => { const r: V3 = [...pts[c]!]; const f = faces[c]!; r[f >> 1] = -r[f >> 1]!; return key.get(name(f ^ 1, r))!; };
  const lane = (c: number, h: number) => belts.some((b) => faces[c]! >> 1 !== b.axis && pts[c]![b.axis] === b.at && h >> 1 !== b.axis);
  return {
    kind: "cube", n: pts.length, at: (c) => pts[c]!, dir: (_c, h) => AX[h]!, face: (c) => faces[c]!,
    go(c, h, warps) {
      const m = step(c, h);
      // Through the cube to the far face, and the same way on the screen: as if it had gone half way round.
      return warps?.includes(m.cell) ? { cell: through(m.cell), h: m.h ^ 1, warp: m.cell } : m;
    },
    turns: (c, h) => [0, 1, 2, 3, 4, 5].filter((k) => k >> 1 !== h >> 1 && k >> 1 !== faces[c]! >> 1),
    lane,
    sees: (a, _h, b) => faces[a] === faces[b],
    laneCells: () => pts.map((_, c) => c).filter((c) => belts.some((b) => faces[c]! >> 1 !== b.axis && pts[c]![b.axis] === b.at)),
    through,
  };
}

/* ── the drum: the old board rolled into a tube, M round and R tall. Top and bottom join, as the old board's did ── */
export function drum(M: number, R: number, cols: number[], rows: number[]): World {
  const D: V3[] = [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]];
  const id = (x: number, y: number) => ((y + R) % R) * M + ((x + M) % M);
  return {
    kind: "drum", n: M * R, at: (c) => [c % M, Math.floor(c / M), 0], dir: (_c, h) => D[h]!,
    go(c, h, warps) {
      const cell = id((c % M) + D[h]![0], Math.floor(c / M) + D[h]![1]);
      return warps?.includes(cell) ? { cell: id((cell % M) + M / 2, Math.floor(cell / M)), h, warp: cell } : { cell, h };
    },
    turns: (_c, h) => (h % 2 ? [0, 2] : [1, 3]),
    lane: (c, h) => (h % 2 ? rows.includes(Math.floor(c / M)) : cols.includes(c % M)),
    sees(a, _h, b) { const d = Math.abs((a % M) - (b % M)); return Math.min(d, M - d) <= M * 0.21; },
    laneCells: () => Array.from({ length: M * R }, (_, c) => c).filter((c) => cols.includes(c % M) || rows.includes(Math.floor(c / M))),
    through: (c) => id((c % M) + M / 2, Math.floor(c / M)),
  };
}
