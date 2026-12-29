import { orthNeighbours, tentsHeightOf, tentsOpenGround, type TentsBoard } from "@/lib/duel/tents";

/**
 * Tents and Trees' finish (display only): the way the light walks from the gates to each tent. The shortest way over open
 * ground, inwards from its gate before it turns aside, cut into runs between the places it forks, so each run is one drawn line.
 */
export interface CampRun {
  /** The line, in squares (a square's middle is x + 0.5, y + 0.5). */
  d: string;
  /** Squares walked before this run starts, and how many it covers. */
  from: number;
  steps: number;
}

export interface CampWalk {
  runs: CampRun[];
  /** Squares the light has walked when it reaches each tent. */
  reach: Map<number, number>;
  far: number;
}

const OUT = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] } as const;

export function campWalk(board: TentsBoard, tents: readonly number[]): CampWalk {
  const runs: CampRun[] = [];
  const reach = new Map<number, number>();
  if (!board.gates?.length) return { runs, reach, far: 0 };
  const { size } = board;
  const height = tentsHeightOf(board);
  const closed = new Set((board.hedges ?? []).map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`));
  const shut = (a: number, b: number) => closed.has(`${Math.min(a, b)}-${Math.max(a, b)}`);
  const ground = tentsOpenGround(board, tents);
  const depth = new Map<number, number>();
  const parent = new Map<number, number>();
  /** The step straight in from the gate a square is reached from. */
  const inwards = new Map<number, number>();
  let layer: number[] = [];
  for (const gate of board.gates)
    if (ground.has(gate.cell) && !depth.has(gate.cell)) {
      depth.set(gate.cell, 1);
      inwards.set(gate.cell, -(OUT[gate.side][0] + OUT[gate.side][1] * size));
      layer.push(gate.cell);
    }
  while (layer.length) {
    const next: number[] = [];
    const reachFrom = (cell: number, to: number) => {
      depth.set(to, depth.get(cell)! + 1);
      parent.set(to, cell);
      inwards.set(to, inwards.get(cell)!);
      next.push(to);
    };
    const open = (cell: number, to: number) => ground.has(to) && !depth.has(to) && !shut(cell, to);
    // Inwards first, so a way climbs from its gate and only then turns to a tent (the signed ways).
    for (const cell of layer) {
      const on = cell + inwards.get(cell)!;
      if (orthNeighbours(cell, size, height).includes(on) && open(cell, on)) reachFrom(cell, on);
    }
    for (const cell of layer) for (const to of orthNeighbours(cell, size, height)) if (open(cell, to)) reachFrom(cell, to);
    layer = next;
  }
  const kids = new Map<number, Set<number>>();
  const used = new Set<number>();
  for (const tent of tents) {
    let at: number | undefined;
    for (const n of orthNeighbours(tent, size, height))
      if (depth.has(n) && !shut(tent, n) && (at === undefined || depth.get(n)! < depth.get(at)!)) at = n;
    if (at === undefined) continue;
    reach.set(tent, depth.get(at)! + 1);
    let child = tent;
    while (at !== undefined) {
      const set = kids.get(at) ?? new Set<number>();
      set.add(child);
      kids.set(at, set);
      used.add(at);
      child = at;
      at = parent.get(at);
    }
  }
  const xy = (cell: number) => `${(cell % size) + 0.5} ${Math.floor(cell / size) + 0.5}`;
  const walk = (start: string, first: number, from: number) => {
    let d = `M${start}L${xy(first)}`;
    let steps = 1;
    let cell = first;
    for (;;) {
      const on = [...(kids.get(cell) ?? [])];
      if (on.length === 1) {
        cell = on[0]!;
        d += `L${xy(cell)}`;
        steps += 1;
        continue;
      }
      runs.push({ d, from, steps });
      for (const kid of on) walk(xy(cell), kid, from + steps);
      return;
    }
  };
  for (const gate of board.gates) {
    if (!used.has(gate.cell) || parent.has(gate.cell)) continue;
    const [dx, dy] = OUT[gate.side];
    walk(`${(gate.cell % size) + 0.5 + dx * 0.72} ${Math.floor(gate.cell / size) + 0.5 + dy * 0.72}`, gate.cell, 0);
  }
  return { runs, reach, far: Math.max(1, ...runs.map((run) => run.from + run.steps)) };
}
