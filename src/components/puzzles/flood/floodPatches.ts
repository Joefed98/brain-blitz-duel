/**
 * Colour Flood's board as patches: touching squares of one paint drawn as one moulded piece (signed December 2026).
 * Pure geometry for the renderer; the board, the flood and the answer come from src/lib/duel.
 */
import { FLOOD_BLOCKED } from "@/lib/duel/flood";

/** A board's drawing: its size in px, and the dark joint between two pieces. */
export interface FloodPlan {
  cols: number;
  rows: number;
  w: number;
  h: number;
  /** One square's step across and down, and the piece's own size in it. */
  px: number;
  py: number;
  tw: number;
  th: number;
}

export function floodPlan(cols: number, rows: number, w: number, h: number): FloodPlan {
  const gx = Math.min(2, w / cols / 12);
  const gy = Math.min(3, h / rows / 9);
  const px = (w + gx) / cols;
  const py = (h + gy) / rows;
  return { cols, rows, w, h, px, py, tw: px - gx, th: py - gy };
}

export interface FloodPatch {
  colour: number;
  cells: number[];
  /** The whole outline: rounded where it turns outwards, square where it turns in. */
  path: string;
  /** Its lit and shaded edges, each a straight run. */
  edges: FloodEdge[];
  /** Where a glint sits: every top-left corner that turns outwards. */
  glints: [number, number][];
}

export interface FloodEdge {
  side: "top" | "left" | "right" | "foot";
  x: number;
  y: number;
  w: number;
  h: number;
}

const n1 = (n: number) => Math.round(n * 100) / 100;

/** Splits the board into patches. `owner` keeps two fronts of one colour apart (floodRev 4). */
export function floodPatches(grid: readonly number[], plan: FloodPlan, owner?: ArrayLike<number>): FloodPatch[] {
  const { cols, rows, px, py, tw, th } = plan;
  const of = new Int16Array(grid.length).fill(-1);
  const groups: number[][] = [];
  const near = (c: number) => [c % cols > 0 ? c - 1 : -1, c % cols < cols - 1 ? c + 1 : -1, c - cols, c + cols].filter((n) => n >= 0 && n < grid.length);
  grid.forEach((colour, start) => {
    if (colour === FLOOD_BLOCKED || of[start] !== -1) return;
    const id = groups.length;
    const cells = [start];
    of[start] = id;
    for (let i = 0; i < cells.length; i++)
      for (const n of near(cells[i]!))
        if (of[n] === -1 && grid[n] === colour && (owner?.[n] ?? 0) === (owner?.[start] ?? 0)) {
          of[n] = id;
          cells.push(n);
        }
    groups.push(cells);
  });
  const lipH = Math.min(11, th * 0.4);
  const footH = Math.min(7, th * 0.3);
  const sideW = Math.min(6, tw * 0.17);
  const round = Math.min(6, tw * 0.2, th * 0.32);
  return groups.map((cells, id) => {
    const mine = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows && of[y * cols + x] === id;
    // Every side of every square on the outline, walked clockwise: 0 along the top, 1 down, 2 back along the foot, 3 up.
    const sides = new Map<number, true>();
    const key = (x: number, y: number, d: number) => (y * cols + x) * 4 + d;
    for (const c of cells) {
      const x = c % cols;
      const y = (c - x) / cols;
      if (!mine(x, y - 1)) sides.set(key(x, y, 0), true);
      if (!mine(x + 1, y)) sides.set(key(x, y, 1), true);
      if (!mine(x, y + 1)) sides.set(key(x, y, 2), true);
      if (!mine(x - 1, y)) sides.set(key(x, y, 3), true);
    }
    const step = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
    const line = (x: number, y: number, d: number) => (d === 0 ? y * py : d === 1 ? x * px + tw : d === 2 ? y * py + th : x * px);
    let path = "";
    const edges: FloodEdge[] = [];
    const glints: [number, number][] = [];
    for (const first of sides.keys()) {
      if (!sides.has(first)) continue;
      const runs: { d: number; at: number; out: boolean }[] = [];
      let k = first;
      do {
        sides.delete(k);
        const d = k % 4;
        const c = (k - d) / 4;
        const x = c % cols;
        const y = (c - x) / cols;
        const [dx, dy] = step[d]!;
        const [ox, oy] = step[(d + 3) % 4]!;
        const ahead = mine(x + dx, y + dy);
        // Outwards round this square, straight on along the next, or inwards round the one beyond.
        const turn = !ahead ? 1 : mine(x + dx + ox, y + dy + oy) ? -1 : 0;
        if (turn !== 0) runs.push({ d, at: line(x, y, d), out: turn === 1 });
        k = turn === 1 ? key(x, y, (d + 1) % 4) : turn === 0 ? key(x + dx, y + dy, d) : key(x + dx + ox, y + dy + oy, (d + 3) % 4);
      } while (k !== first && sides.has(k));
      const m = runs.length;
      runs.forEach((run, i) => {
        const prev = runs[(i + m - 1) % m]!;
        const next = runs[(i + 1) % m]!;
        const flat = run.d % 2 === 0;
        const from = prev.at;
        const to = next.at;
        const sign = to > from ? 1 : -1;
        const a = from + (prev.out ? sign * round : 0);
        const b = to - (run.out ? sign * round : 0);
        path += i === 0 ? `M${n1(flat ? a : run.at)} ${n1(flat ? run.at : a)}` : "";
        path += flat ? `H${n1(b)}` : `V${n1(b)}`;
        if (run.out) {
          const after = next.at;
          const turnSign = [1, 1, -1, -1][next.d]!;
          path += flat ? `A${n1(round)} ${n1(round)} 0 0 1 ${n1(after)} ${n1(run.at + turnSign * round)}` : `A${n1(round)} ${n1(round)} 0 0 1 ${n1(run.at + turnSign * round)} ${n1(after)}`;
        }
        const lo = Math.min(from, to);
        const len = Math.abs(to - from);
        if (run.d === 0) edges.push({ side: "top", x: lo, y: run.at, w: len, h: lipH });
        else if (run.d === 1) edges.push({ side: "right", x: run.at - sideW, y: lo, w: sideW, h: len });
        else if (run.d === 2) edges.push({ side: "foot", x: lo, y: run.at - footH, w: len, h: footH });
        else edges.push({ side: "left", x: run.at, y: lo, w: sideW, h: len });
        if (run.d === 0 && prev.out) glints.push([lo, run.at]);
      });
      path += "Z";
    }
    return { colour: grid[cells[0]!]!, cells, path, edges, glints };
  });
}

export const floodStones = (grid: readonly number[]): number[] => grid.flatMap((v, i) => (v === FLOOD_BLOCKED ? [i] : []));
