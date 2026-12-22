/**
 * Labyrinth's rhythm gates (mazeRev 7, mazeGates.ts): placing the gates on a dealt maze and carving each one's bypass.
 * Server-only (the deal's seeded randomness).
 *
 * A gate sits on the best route; its bypass is one wall opened between a cell hanging off the route before the gate and
 * one hanging off it after, so the new loop leaves the route before the gate and rejoins it after, GATE_BYPASS_MIN to
 * GATE_BYPASS_MAX moves longer than the route between. The route stays the shortest way (each bypass is longer), so the
 * stored solution and par are unchanged; the bypasses' route segments never overlap, so each loop goes round one gate.
 * Keys, the start and the exit are never on a bypass's new opening (a key stays at a dead end's tip).
 */
import { MAZE_E, MAZE_N, MAZE_S, MAZE_W, mazeCorridorNeighbours, mazeRoute } from "./maze";
import { GATE_BEAT_MS, type MazeGate } from "./mazeGates";
import { mazeKeyTour } from "./mazeKeys";
import type { MazePuzzleData } from "./types";

export const GATE_BYPASS_MIN = 6;
export const GATE_BYPASS_MAX = 8;

/** Gates by level (Easy two, Normal and Hard three, Expert four). */
export const GATE_COUNTS = { easy: 2, normal: 3, hard: 3, expert: 4 } as const;

/** Each cell's route index it hangs from and its distance from the route (the maze before any bypass is a tree). */
export function hangs(cells: number[], route: number[], cols: number): { root: Int32Array; depth: Int32Array } {
  const root = new Int32Array(cells.length).fill(-1);
  const depth = new Int32Array(cells.length).fill(-1);
  const queue: number[] = [];
  route.forEach((c, i) => {
    root[c] = i;
    depth[c] = 0;
    queue.push(c);
  });
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q]!;
    for (const n of mazeCorridorNeighbours(cells, c, cols)) {
      if (root[n] !== -1) continue;
      root[n] = root[c]!;
      depth[n] = depth[c]! + 1;
      queue.push(n);
    }
  }
  return { root, depth };
}

export function openWall(cells: number[], a: number, b: number, cols: number): void {
  if (b === a + 1) {
    cells[a] = cells[a]! | MAZE_E;
    cells[b] = cells[b]! | MAZE_W;
  } else if (b === a - 1) {
    cells[a] = cells[a]! | MAZE_W;
    cells[b] = cells[b]! | MAZE_E;
  } else if (b === a + cols) {
    cells[a] = cells[a]! | MAZE_S;
    cells[b] = cells[b]! | MAZE_N;
  } else if (b === a - cols) {
    cells[a] = cells[a]! | MAZE_N;
    cells[b] = cells[b]! | MAZE_S;
  }
}

/**
 * The maze with `count` gates on its best route and a bypass carved round each, or null when this maze has no room for
 * them (the deal tries another). Gates sit near even fractions of the route, away from its ends.
 */
export function withMazeGates<T extends MazePuzzleData>(maze: T, count: number): (T & { gates: MazeGate[] }) | null {
  const cols = maze.cols ?? 19;
  const rows = Math.ceil(maze.cells.length / cols);
  const route = maze.solution ?? mazeRoute(maze.cells, maze.start, maze.exit, cols);
  if (route.length < 12 * count) return null;
  const { root, depth } = hangs(maze.cells, route, cols);
  const keep = new Set<number>([maze.start, maze.exit, ...(maze.keys ?? [])]);
  // Every closed wall joining two cells that hang from different route places: [i, j, extra, a, b].
  const walls: [number, number, number, number, number][] = [];
  for (let a = 0; a < maze.cells.length; a++) {
    for (const b of [a + 1, a + cols]) {
      if (b >= maze.cells.length || (b === a + 1 && (a + 1) % cols === 0) || Math.floor(b / cols) >= rows) continue;
      if (mazeCorridorNeighbours(maze.cells, a, cols).includes(b)) continue;
      if (keep.has(a) || keep.has(b)) continue;
      const ra = root[a]!;
      const rb = root[b]!;
      if (ra < 0 || rb < 0 || ra === rb) continue;
      const [i, j] = ra < rb ? [ra, rb] : [rb, ra];
      const extra = depth[a]! + depth[b]! + 1 - (j - i);
      if (extra >= GATE_BYPASS_MIN && extra <= GATE_BYPASS_MAX && j - i >= 2) walls.push([i, j, extra, a, b]);
    }
  }
  const onTour = maze.keys?.length ? new Set(mazeKeyTour(maze.cells, cols, maze.start, maze.keys, maze.exit)) : null;
  const cells = [...maze.cells];
  const gates: MazeGate[] = [];
  const used: [number, number][] = [];
  const base = Math.floor(Math.random() * GATE_BEAT_MS);
  for (let g = 0; g < count; g++) {
    const want = Math.round(((g + 1) * (route.length - 1)) / (count + 1));
    let best: { k: number; wall: (typeof walls)[number] } | null = null;
    for (const w of walls) {
      const [i, j] = w;
      if (used.some(([u, v]) => !(j < u || i > v))) continue;
      if (i < 3 || j > route.length - 4) continue;
      // The gate: the route cell inside the skipped span nearest the place wanted (on a keyed maze, one the key walk
      // passes, so every gate stands on the par walk).
      let k = -1;
      for (let c = i + 1; c < j; c++) if (!keep.has(route[c]!) && (!onTour || onTour.has(route[c]!)) && (k < 0 || Math.abs(c - want) < Math.abs(k - want))) k = c;
      if (k < 0) continue;
      if (!best || Math.abs(k - want) < Math.abs(best.k - want)) best = { k, wall: w };
    }
    if (!best || Math.abs(best.k - want) > route.length / (2 * (count + 1))) return null;
    const [i, j, , a, b] = best.wall;
    openWall(cells, a, b, cols);
    used.push([i, j]);
    gates.push({ cell: route[best.k]!, offsetMs: (base + Math.round((g * GATE_BEAT_MS) / count)) % GATE_BEAT_MS });
  }
  // The route is still the shortest way (each bypass is longer).
  const again = mazeRoute(cells, maze.start, maze.exit, cols);
  if (again.length !== route.length) return null;
  // On a keyed maze the key walk on the gated board still passes every gate (a bypass can't become a shortcut between
  // key legs).
  if (maze.keys?.length) {
    const tour = new Set(mazeKeyTour(cells, cols, maze.start, maze.keys, maze.exit));
    if (gates.some((g) => !tour.has(g.cell))) return null;
  }
  return { ...maze, cells, gates };
}
