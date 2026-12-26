/**
 * The exact fewest paints for a two-front board (agreed/floodFronts.ts): A* over the patches each front holds and the
 * two held colours, both fronts, the lock, the join and Expert's matching join included. The bound never overestimates:
 * a paint takes one colour at most and moves one front out by one ring of patches at most. Server only.
 */
import { FLOOD_BLOCKED } from "../flood";
import { floodMoveOf, type FloodFront, type FloodFrontRules } from "./floodFronts";

export type FloodFrontsSolved = { kind: "solved"; par: number; route: number[] } | { kind: "none" } | { kind: "budget" };

interface Patches {
  n: number;
  words: number;
  colour: Uint8Array;
  adj: number[][];
  /** Patches of a colour, and patches touching a patch, as bit sets. */
  ofColour: Uint32Array[];
  touch: Uint32Array[];
  first: number;
  last: number;
  /** How many square edges two touching patches share. */
  edges: Map<string, number>;
}

export function floodPatches(grid: readonly number[], cols: number, colours: number): Patches {
  const id = new Int32Array(grid.length).fill(-1);
  const colour: number[] = [];
  const around = (cell: number) => [cell % cols > 0 ? cell - 1 : -1, cell % cols < cols - 1 ? cell + 1 : -1, cell - cols, cell + cols].filter((x) => x >= 0 && x < grid.length);
  grid.forEach((c, start) => {
    if (id[start] !== -1 || c === FLOOD_BLOCKED) return;
    const stack = [start];
    id[start] = colour.length;
    while (stack.length)
      for (const next of around(stack.pop()!))
        if (id[next] === -1 && grid[next] === c) {
          id[next] = colour.length;
          stack.push(next);
        }
    colour.push(c);
  });
  const n = colour.length;
  const edges = new Map<string, number>();
  const sets = colour.map(() => new Set<number>());
  grid.forEach((_, cell) => {
    const a = id[cell]!;
    if (a < 0) return;
    for (const next of around(cell)) {
      const b = id[next]!;
      if (b <= a) continue;
      sets[a]!.add(b);
      sets[b]!.add(a);
      edges.set(`${a}-${b}`, (edges.get(`${a}-${b}`) ?? 0) + 1);
    }
  });
  const words = (n + 31) >> 5;
  const bits = (list: Iterable<number>) => {
    const w = new Uint32Array(words);
    for (const r of list) w[r >> 5]! |= 1 << (r & 31);
    return w;
  };
  return {
    n,
    words,
    colour: Uint8Array.from(colour),
    adj: sets.map((s) => [...s]),
    ofColour: Array.from({ length: colours }, (_, c) => bits(colour.flatMap((v, r) => (v === c ? [r] : [])))),
    touch: sets.map((s) => bits(s)),
    first: id[0]!,
    last: id[grid.length - 1]!,
    edges,
  };
}

interface Node {
  g: number;
  a: Uint32Array;
  b: Uint32Array;
  /** The patches touching each front, whoever holds them. */
  ta: Uint32Array;
  tb: Uint32Array;
  ca: number;
  cb: number;
  joined: boolean;
  parent: Node | null;
  move: number;
}

export function solveFloodFronts(grid: readonly number[], cols: number, colours: number, rules: FloodFrontRules, most: number, budget: number): FloodFrontsSolved {
  const p = floodPatches(grid, cols, colours);
  const { n, words, adj, colour, touch, ofColour } = p;
  if (p.first === p.last) return { kind: "none" };
  const dist = new Int16Array(n);
  const queue = new Int32Array(n);
  /** Rings of patches still outside, colours still outside, and the paints it takes to meet and join. */
  const bound = (s: Node): number => {
    dist.fill(-1);
    let tail = 0;
    for (let r = 0; r < n; r++)
      if (((s.a[r >> 5]! | s.b[r >> 5]!) >>> (r & 31)) & 1) {
        dist[r] = 0;
        queue[tail++] = r;
      }
    let left = 0;
    let far = 0;
    for (let q = 0; q < tail; q++) {
      const r = queue[q]!;
      for (const x of adj[r]!)
        if (dist[x] === -1) {
          far = dist[x] = dist[r]! + 1;
          left |= 1 << colour[x]!;
          queue[tail++] = x;
        }
    }
    let count = 0;
    for (; left; left &= left - 1) count++;
    let meet = 0;
    if (!s.joined) {
      // The patches between the fronts, and on a matching join the join itself.
      dist.fill(-1);
      tail = 0;
      for (let r = 0; r < n; r++)
        if ((s.a[r >> 5]! >>> (r & 31)) & 1) {
          dist[r] = 0;
          queue[tail++] = r;
        }
      search: for (let q = 0; q < tail; q++) {
        const r = queue[q]!;
        for (const x of adj[r]!) {
          if (dist[x] !== -1) continue;
          dist[x] = dist[r]! + 1;
          if ((s.b[x >> 5]! >>> (x & 31)) & 1) {
            meet = dist[x]! - 1 + (rules.match ? 1 : 0);
            break search;
          }
          queue[tail++] = x;
        }
      }
    }
    return Math.max(far, count, meet);
  };
  const keyOf = (s: Node) => {
    let k = String.fromCharCode((s.joined ? 64 : 0) + s.ca * 8 + s.cb + 1);
    for (let w = 0; w < words; w++) k += String.fromCharCode(s.a[w]! & 0xffff, s.a[w]! >>> 16);
    if (!s.joined) for (let w = 0; w < words; w++) k += String.fromCharCode(s.b[w]! & 0xffff, s.b[w]! >>> 16);
    return k;
  };
  const meets = (x: Uint32Array, y: Uint32Array) => {
    for (let w = 0; w < words; w++) if (x[w]! & y[w]!) return true;
    return false;
  };
  const one = (r: number) => {
    const w = new Uint32Array(words);
    w[r >> 5]! |= 1 << (r & 31);
    return w;
  };
  const step = (s: Node, front: FloodFront, c: number): Node | null => {
    const mine = front === 0 || s.joined ? s.a : s.b;
    const reach = front === 0 || s.joined ? s.ta : s.tb;
    const held = front === 0 || s.joined ? s.ca : s.cb;
    if (held === c) return null;
    let join = false;
    if (!s.joined && (front === 0 ? s.cb : s.ca) === c) {
      if (rules.match) {
        if (!meets(s.ta, s.b)) return null;
        join = true;
      } else if (rules.lock) return null;
    }
    let grew = false;
    let own = new Uint32Array(words);
    const ring = ofColour[c]!;
    for (let w = 0; w < words; w++) {
      const add = (reach[w]! & ring[w]! & ~s.a[w]! & ~s.b[w]!) >>> 0;
      if (add) grew = true;
      own[w] = mine[w]! | add;
    }
    // A joined flood gains nothing by painting a colour it does not touch; two fronts may, to give a colour back.
    if (!grew && s.joined) return null;
    let far = reach.slice();
    const spread = (from: Uint32Array, was: Uint32Array, into: Uint32Array) => {
      for (let w = 0; w < words; w++)
        for (let v = (from[w]! & ~was[w]!) >>> 0; v; v &= v - 1) {
          const t = touch[(w << 5) + (31 - Math.clz32(v & -v))]!;
          for (let k = 0; k < words; k++) into[k]! |= t[k]!;
        }
    };
    spread(own, mine, far);
    if (s.joined) return { g: s.g + 1, a: own, b: own, ta: far, tb: far, ca: c, cb: c, joined: true, parent: s, move: c };
    const other = front === 0 ? s.b : s.a;
    const otherReach = front === 0 ? s.tb : s.ta;
    if (join || (!rules.match && meets(far, other))) {
      const both = own.map((v, w) => v | other[w]!);
      const reachBoth = far.map((v, w) => v | otherReach[w]!);
      const grown = both.map((v, w) => v | (reachBoth[w]! & ring[w]!));
      spread(grown, both, reachBoth);
      own = grown;
      far = reachBoth;
      return { g: s.g + 1, a: own, b: own, ta: far, tb: far, ca: c, cb: c, joined: true, parent: s, move: floodMoveOf(front, c) };
    }
    return front === 0
      ? { g: s.g + 1, a: own, b: s.b, ta: far, tb: s.tb, ca: c, cb: s.cb, joined: false, parent: s, move: c }
      : { g: s.g + 1, a: s.a, b: own, ta: s.ta, tb: far, ca: s.ca, cb: c, joined: false, parent: s, move: floodMoveOf(1, c) };
  };
  const start: Node = { g: 0, a: one(p.first), b: one(p.last), ta: touch[p.first]!.slice(), tb: touch[p.last]!.slice(), ca: colour[p.first]!, cb: colour[p.last]!, joined: false, parent: null, move: -1 };
  // Buckets by f, deepest first inside one, so the last ring is a dive.
  const open: Node[][][] = Array.from({ length: most + 1 }, () => []);
  const push = (s: Node, f: number) => {
    if (f > most) return;
    (open[f]![s.g] ??= []).push(s);
  };
  const seen = new Map<string, number>([[keyOf(start), 0]]);
  push(start, bound(start));
  let visited = 0;
  for (let f = 0; f <= most; f++) {
    const level = open[f]!;
    for (let g = level.length - 1; g >= 0; g = Math.min(level.length - 1, g)) {
      const s = level[g]?.pop();
      if (!s) {
        g--;
        continue;
      }
      if ((seen.get(keyOf(s)) ?? Infinity) < s.g) continue;
      if (f === s.g && s.joined) {
        const route: number[] = [];
        for (let w: Node | null = s; w && w.move >= 0; w = w.parent) route.unshift(w.move);
        return { kind: "solved", par: s.g, route };
      }
      if (++visited > budget) return { kind: "budget" };
      let top = g;
      for (const front of s.joined ? ([0] as const) : ([0, 1] as const))
        for (let c = 0; c < colours; c++) {
          const next = step(s, front, c);
          if (!next) continue;
          const k = keyOf(next);
          if ((seen.get(k) ?? Infinity) <= next.g) continue;
          seen.set(k, next.g);
          const at = Math.max(f, next.g + bound(next));
          push(next, at);
          if (at === f) top = Math.max(top, next.g);
        }
      g = top;
    }
  }
  return { kind: "none" };
}
