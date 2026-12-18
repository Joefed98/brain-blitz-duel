/**
 * Colour Connect rules. Shared by the phone (to draw and edit paths live) and by the
 * server (to re-check every path a phone sends). Pure logic, no generator and
 * no stored answers.
 */

import { prePatternDec14Pinned, usesPatternDec14 } from "./patternDec14";
import { prePatternNov15Pinned, usesPatternNov15 } from "./patternNov15";
import { FLOW_CELLS, FLOW_COLS as N, type FlowColour, type FlowOneWay, type FlowPair } from "./types";

/**
 * flowRev 3 (the Pattern overhaul, 15 Nov 2026): drawing over another colour's line cuts that line back to the
 * square before the crossing, and a still tap on a dot no longer clears its line (only a drag restarts it). Older
 * stamps keep the old rule: another colour's line refuses the step, and a still tap on a dot clears its line.
 */
export function flowCutsLines(puzzle: unknown): boolean {
  return usesPatternNov15(puzzle, "flow");
}

/** A still tap on a dot clears its line only before flowRev 3 (from it a stray touch leaves a finished pair alone). */
export function flowTapClears(puzzle: unknown): boolean {
  return !flowCutsLines(puzzle);
}

/** Whether today's deal is on flowRev 3 (help and intro texts; checks pinning the stamps before read the old rule). */
export function flowCutsDealt(): boolean {
  return !prePatternNov15Pinned();
}

/** Twelve distinct path colours, so up to twelve pairs never share a hue. */
export const FLOW_COLOUR_HEX: Record<FlowColour, string> = {
  RED: "#FF4D4D",
  BLUE: "#4D8CFF",
  GREEN: "#3DDC84",
  PURPLE: "#B26BFF",
  PINK: "#FF6BD6",
  ORANGE: "#FF8A3D",
  BROWN: "#A86B32",
  YELLOW: "#FFE600",
  TEAL: "#19C9C0",
  WHITE: "#F2F2F2",
  LIME: "#A8F03A",
  SILVER: "#8E98AE",
  // Levels (15 Nov 2026): Expert's two extra colours, in the hue gaps the twelve leave (a sky cyan, a light tan).
  CYAN: "#5ED3FF", // design-lint-ignore: game art, a line colour like the twelve above
  TAN: "#D8B784", // design-lint-ignore: game art, a line colour like the twelve above
};

/**
 * The grid a board is drawn and graded on (levels, 15 Nov 2026): 9 × 9 for every Normal and Hard deal and every round
 * before levels; a level's own size when the puzzle carries `cols` / `rows` (Easy 6 × 6, Expert 9 × 12).
 */
export interface FlowGrid {
  cols: number;
  rows: number;
}

export const FLOW_GRID_NORMAL: FlowGrid = { cols: N, rows: N };

export function flowGrid(puzzle: { cols?: number; rows?: number } | null | undefined): FlowGrid {
  const cols = puzzle?.cols;
  const rows = puzzle?.rows;
  if (!cols && !rows) return FLOW_GRID_NORMAL;
  return { cols: cols ?? N, rows: rows ?? cols ?? N };
}

export function flowCellCount(grid: FlowGrid = FLOW_GRID_NORMAL): number {
  return grid.cols * grid.rows;
}

export function flowRow(cell: number, cols: number = N): number {
  return Math.floor(cell / cols);
}

export function flowCol(cell: number, cols: number = N): number {
  return cell % cols;
}

/** The orthogonal neighbours of a cell, inside the grid. */
export function flowNeighbours(cell: number, grid: FlowGrid = FLOW_GRID_NORMAL): number[] {
  const { cols, rows } = grid;
  const out: number[] = [];
  const row = flowRow(cell, cols);
  const col = flowCol(cell, cols);
  if (row > 0) out.push(cell - cols);
  if (row < rows - 1) out.push(cell + cols);
  if (col > 0) out.push(cell - 1);
  if (col < cols - 1) out.push(cell + 1);
  return out;
}

export function flowAdjacent(a: number, b: number, grid: FlowGrid = FLOW_GRID_NORMAL): boolean {
  return flowNeighbours(a, grid).includes(b);
}

/** "0,1,2|7,8,9" — one cell list per pair, in pair order. */
export function encodeFlowPaths(paths: number[][]): string {
  return paths.map((path) => path.join(",")).join("|");
}

export function decodeFlowPaths(raw: string, pairs: number, cells: number = FLOW_CELLS): number[][] {
  const parts = String(raw ?? "")
    .split("|")
    .slice(0, pairs);
  const out: number[][] = [];
  for (let index = 0; index < pairs; index++) {
    out.push(
      (parts[index] ?? "")
        .split(",")
        .map((value) => Number.parseInt(value, 10))
        .filter((cell) => Number.isInteger(cell) && cell >= 0 && cell < cells)
        .slice(0, cells),
    );
  }
  return out;
}

export interface FlowVerdict {
  /** True for each pair whose path legally joins its two dots. */
  joined: boolean[];
  /** How many pairs are joined by legal, non-overlapping paths. */
  pairsJoined: number;
  /** How many cells those paths cover. */
  filled: number;
  solved: boolean;
}

/**
 * Checks every path itself: contiguous single steps, no repeats, the right two
 * dots at the ends, and no cell shared with another pair. Paths that break a
 * rule simply do not count — they never invalidate the rest of the board.
 */
export function verifyFlow(
  pairs: FlowPair[],
  paths: number[][],
  walls: readonly number[] = [],
  grid: FlowGrid = FLOW_GRID_NORMAL,
  squares: FlowSquares = NO_FLOW_SQUARES,
): FlowVerdict {
  // flowRev 4's bridges and one-ways have their own walk; a board without them (every older stamp, Easy) is checked
  // exactly as before.
  if (hasFlowSquares(squares)) return verifyFlowSquares(pairs, paths, walls, grid, squares);
  const wallSet = new Set(walls);
  const used = new Set<number>();
  const joined: boolean[] = [];

  const legal = pairs.map((pair, index) => {
    const path = paths[index] ?? [];
    if (path.length < 2) return null;
    const seen = new Set<number>();
    for (let i = 0; i < path.length; i++) {
      const cell = path[i]!;
      if (seen.has(cell) || wallSet.has(cell)) return null;
      seen.add(cell);
      if (cell < 0 || cell >= flowCellCount(grid)) return null;
      if (i > 0 && !flowAdjacent(path[i - 1]!, cell, grid)) return null;
    }
    const first = path[0]!;
    const last = path[path.length - 1]!;
    const ends = (first === pair.a && last === pair.b) || (first === pair.b && last === pair.a);
    if (!ends) return null;
    // A path may not run through another pair's dot.
    for (const other of pairs) {
      if (other === pair) continue;
      if (seen.has(other.a) || seen.has(other.b)) return null;
    }
    return path;
  });

  for (const path of legal) {
    if (!path) {
      joined.push(false);
      continue;
    }
    if (path.some((cell) => used.has(cell))) {
      joined.push(false);
      continue;
    }
    for (const cell of path) used.add(cell);
    joined.push(true);
  }

  const pairsJoined = joined.filter(Boolean).length;
  return {
    joined,
    pairsJoined,
    filled: used.size,
    solved: pairsJoined === pairs.length && used.size === flowCellCount(grid) - wallSet.size,
  };
}

/** How many cells the player's own paths currently cover, legal or not (flowRev 4: a bridge's two lanes count apart). */
export function flowFilledCells(paths: number[][], squares: FlowSquares = NO_FLOW_SQUARES): number {
  const cells = new Set<string | number>();
  const bridges = new Set(squares.bridges);
  for (const path of paths) {
    path.forEach((cell, i) => {
      if (!bridges.has(cell)) cells.add(cell);
      else cells.add(`${cell}${flowLaneAt(path, i) ?? "H"}`);
    });
  }
  return cells.size;
}

/** The squares a solved board fills: every square but the walls, and each bridge twice (flowRev 4). */
export function flowFillTotal(grid: FlowGrid, walls: readonly number[], squares: FlowSquares = NO_FLOW_SQUARES): number {
  return flowCellCount(grid) - walls.length + squares.bridges.length;
}

/* ------------------------------------------------------------------ flowRev 4: bridges and one-ways (14 Dec 2026) */

export type FlowDir = FlowOneWay["dir"];

/** A board's bridge and one-way squares (both empty before flowRev 4, and on Easy). */
export interface FlowSquares {
  bridges: readonly number[];
  oneways: readonly FlowOneWay[];
}

export const NO_FLOW_SQUARES: FlowSquares = { bridges: [], oneways: [] };

/** True for a stored puzzle on flowRev 4 or later (the Pattern redesign). */
export function flowUsesSquares(puzzle: unknown): boolean {
  return usesPatternDec14(puzzle, "flow");
}

/** Whether today's deal is on flowRev 4 (help and intro texts; checks pinning the stamps before read the old rules). */
export function flowSquaresDealt(): boolean {
  return !prePatternDec14Pinned();
}

/** The puzzle's bridges and one-ways: only a flowRev 4 puzzle has any (an older one is read as having none). */
export function flowSquares(puzzle: unknown): FlowSquares {
  if (!flowUsesSquares(puzzle)) return NO_FLOW_SQUARES;
  const p = puzzle as { bridges?: unknown; oneways?: unknown };
  const bridges = Array.isArray(p.bridges) ? p.bridges.filter((c): c is number => Number.isInteger(c)) : [];
  const oneways = Array.isArray(p.oneways)
    ? (p.oneways as FlowOneWay[]).filter((o) => o && Number.isInteger(o.cell) && (o.dir === "N" || o.dir === "E" || o.dir === "S" || o.dir === "W"))
    : [];
  return bridges.length || oneways.length ? { bridges, oneways } : NO_FLOW_SQUARES;
}

export function hasFlowSquares(squares: FlowSquares | null | undefined): boolean {
  return !!squares && (squares.bridges.length > 0 || squares.oneways.length > 0);
}

/** The cell offset one step in a direction. */
export function flowDirStep(dir: FlowDir, cols: number): number {
  return dir === "E" ? 1 : dir === "W" ? -1 : dir === "S" ? cols : -cols;
}

/** Which way a line runs through `path[i]`: "H" across, "V" up and down, null when it can't tell (a lone square). */
export function flowLaneAt(path: readonly number[], i: number): "H" | "V" | null {
  const cell = path[i]!;
  const other = i > 0 ? path[i - 1] : path[i + 1];
  if (other === undefined) return null;
  return Math.abs(other - cell) === 1 ? "H" : "V";
}

/**
 * The one-way rule on a step from `from` to `to`, in the line's own direction (start dot towards end dot): a step into
 * a one-way square must come from straight behind its arrows, and a step out of one must go straight ahead.
 */
export function flowOneWayOk(from: number, to: number, squares: FlowSquares, cols: number): boolean {
  for (const o of squares.oneways) {
    const d = flowDirStep(o.dir, cols);
    if (o.cell === to && from !== to - d) return false;
    if (o.cell === from && to !== from + d) return false;
  }
  return true;
}

/** A path oriented from its pair's start dot (`a`) when it touches it; otherwise as drawn. */
function forwardPath(path: readonly number[], pair: { a: number; b: number }): readonly number[] {
  return path[0] === pair.b || path[path.length - 1] === pair.a ? [...path].reverse() : path;
}

/**
 * flowRev 4's rules on one path (already contiguous, unrepeated, inside the grid): every bridge crossed straight and never
 * at an end, every one-way crossed the way it points (the path read from its start dot).
 */
function flowPathKeepsSquares(path: readonly number[], pair: { a: number; b: number }, squares: FlowSquares, cols: number): boolean {
  const bridges = new Set(squares.bridges);
  const fwd = forwardPath(path, pair);
  for (let i = 0; i < fwd.length; i++) {
    const cell = fwd[i]!;
    if (bridges.has(cell)) {
      if (i === 0 || i === fwd.length - 1) return false;
      if (fwd[i + 1]! - cell !== cell - fwd[i - 1]!) return false;
    }
    if (i > 0 && !flowOneWayOk(fwd[i - 1]!, cell, squares, cols)) return false;
  }
  return true;
}

/** verifyFlow on a board with bridges or one-ways (flowRev 4): a bridge holds two lines, one across and one up and down. */
function verifyFlowSquares(pairs: FlowPair[], paths: number[][], walls: readonly number[], grid: FlowGrid, squares: FlowSquares): FlowVerdict {
  const wallSet = new Set(walls);
  const bridges = new Set(squares.bridges);
  const used = new Set<string | number>();
  const joined: boolean[] = [];
  const legal = pairs.map((pair, index) => {
    const path = paths[index] ?? [];
    if (path.length < 2) return null;
    const seen = new Set<number>();
    for (let i = 0; i < path.length; i++) {
      const cell = path[i]!;
      if (seen.has(cell) || wallSet.has(cell)) return null;
      seen.add(cell);
      if (cell < 0 || cell >= flowCellCount(grid)) return null;
      if (i > 0 && !flowAdjacent(path[i - 1]!, cell, grid)) return null;
    }
    const first = path[0]!;
    const last = path[path.length - 1]!;
    if (!((first === pair.a && last === pair.b) || (first === pair.b && last === pair.a))) return null;
    for (const other of pairs) {
      if (other === pair) continue;
      if (seen.has(other.a) || seen.has(other.b)) return null;
    }
    if (!flowPathKeepsSquares(path, pair, squares, grid.cols)) return null;
    return path;
  });
  const keyOf = (path: readonly number[], i: number): string | number => (bridges.has(path[i]!) ? `${path[i]}${flowLaneAt(path, i)}` : path[i]!);
  for (const path of legal) {
    if (!path) {
      joined.push(false);
      continue;
    }
    const keys = path.map((_, i) => keyOf(path, i));
    if (keys.some((k) => used.has(k))) {
      joined.push(false);
      continue;
    }
    for (const k of keys) used.add(k);
    joined.push(true);
  }
  const pairsJoined = joined.filter(Boolean).length;
  return {
    joined,
    pairsJoined,
    filled: used.size,
    solved: pairsJoined === pairs.length && used.size === flowFillTotal(grid, walls, squares),
  };
}

/** What one cell under a drawing finger does to the paths (the phone's drawing rule, shared for checks). */
export interface FlowDrawStep {
  /** The paths after the step (the same array when nothing changed). */
  paths: number[][];
  /** The path grew or was rubbed out behind the finger. */
  moved: boolean;
  /** The step reached the path's partner dot. */
  completed: boolean;
  /** The step was refused (not a neighbour, a wall, its own path, another colour). */
  rejected: boolean;
  /** flowRev 3: the pair whose line the step cut back (null when none). */
  cut: number | null;
}

/** `path` cut back to the squares before `cell` (empty when only its dot would be left). */
export function flowCutBack(path: readonly number[], cell: number): number[] {
  const at = path.indexOf(cell);
  if (at < 0) return [...path];
  return at <= 1 ? [] : path.slice(0, at);
}

/**
 * One step of a drag on pair `active` onto `cell`. `restartFrom` is the dot a drag began on (pattern review fixes,
 * 15 Nov 2026): touching a dot no longer wipes its path at once, so a stray touch on a finished pair leaves it
 * alone; the path restarts from that dot only on the drag's first real step off it. With `cut` (flowRev 3,
 * `flowCutsLines`) a step onto another colour's line cuts that line back to the square before the crossing (a dot is
 * still refused); without it the step is refused, as before.
 */
export function flowDrawStep(
  current: number[][],
  active: number,
  cell: number,
  pairs: { a: number; b: number }[],
  walls: number[],
  restartFrom: number | null = null,
  cut = false,
  grid: FlowGrid = FLOW_GRID_NORMAL,
  squares: FlowSquares = NO_FLOW_SQUARES,
): FlowDrawStep {
  // flowRev 4's bridges and one-ways have their own step; a board without them draws exactly as before.
  if (hasFlowSquares(squares)) return flowDrawStepSquares(current, active, cell, pairs, walls, restartFrom, cut, grid, squares);
  const same = { paths: current, moved: false, completed: false, rejected: false, cut: null };
  const path = restartFrom !== null ? [restartFrom] : (current[active] ?? []);
  const last = path[path.length - 1];
  if (last === undefined || cell === last) return same;
  // Backing up over the previous cell rubs the path out behind the finger.
  if (path.length > 1 && cell === path[path.length - 2]) {
    return { ...same, paths: current.map((value, index) => (index === active ? path.slice(0, -1) : value)), moved: true };
  }
  const reject = { ...same, rejected: true };
  if (!flowAdjacent(last, cell, grid)) return reject;
  if (path.includes(cell) || walls.includes(cell)) return reject;
  const pair = pairs[active]!;
  // Its own partner dot is welcome; any other colour's dot is refused.
  const ends = cell === pair.a || cell === pair.b;
  if (pairs.some((other, index) => index !== active && (other.a === cell || other.b === cell))) return reject;
  // Another colour's path: refused before flowRev 3; from it, that line is cut back to the square before the crossing.
  const crossed = current.findIndex((value, index) => index !== active && value.includes(cell));
  if (crossed !== -1 && !cut) return reject;
  const next = [...current];
  if (crossed !== -1) next[crossed] = flowCutBack(current[crossed]!, cell);
  next[active] = [...path, cell];
  return { paths: next, moved: true, completed: ends, rejected: false, cut: crossed === -1 ? null : crossed };
}


/**
 * flowDrawStep on a board with bridges or one-ways (flowRev 4). As before, plus: a line runs straight over a bridge and
 * may share it only with a line crossing the other way (one on the same lane is cut back, as a crossing is); a line
 * runs straight through a one-way square the way it points, read from the start dot (a line drawn from its end dot
 * enters from the arrows' head).
 */
function flowDrawStepSquares(
  current: number[][],
  active: number,
  cell: number,
  pairs: { a: number; b: number }[],
  walls: number[],
  restartFrom: number | null,
  cut: boolean,
  grid: FlowGrid,
  squares: FlowSquares,
): FlowDrawStep {
  const same = { paths: current, moved: false, completed: false, rejected: false, cut: null };
  const path = restartFrom !== null ? [restartFrom] : (current[active] ?? []);
  const last = path[path.length - 1];
  if (last === undefined || cell === last) return same;
  if (path.length > 1 && cell === path[path.length - 2]) {
    return { ...same, paths: current.map((value, index) => (index === active ? path.slice(0, -1) : value)), moved: true };
  }
  const reject = { ...same, rejected: true };
  if (!flowAdjacent(last, cell, grid)) return reject;
  if (path.includes(cell) || walls.includes(cell)) return reject;
  const pair = pairs[active]!;
  const bridges = new Set(squares.bridges);
  // Straight over a bridge: the step off one carries on the way the line came in.
  if (bridges.has(last) && path.length > 1 && cell - last !== last - path[path.length - 2]!) return reject;
  // One-ways, read in the line's own direction (from its start dot, or backwards when drawn from its end dot).
  const forward = path[0] !== pair.b;
  if (!(forward ? flowOneWayOk(last, cell, squares, grid.cols) : flowOneWayOk(cell, last, squares, grid.cols))) return reject;
  const ends = cell === pair.a || cell === pair.b;
  // A bridge is never a line's end: a dot is never on one, so stepping onto a bridge needs a square beyond it.
  if (pairs.some((other, index) => index !== active && (other.a === cell || other.b === cell))) return reject;
  const lane = Math.abs(cell - last) === 1 ? "H" : "V";
  const crossed = current.findIndex((value, index) => {
    if (index === active) return false;
    const at = value.indexOf(cell);
    if (at < 0) return false;
    // On a bridge, only a line on the same lane is in the way.
    return !bridges.has(cell) || (flowLaneAt(value, at) ?? lane) === lane;
  });
  if (crossed !== -1 && !cut) return reject;
  const next = [...current];
  if (crossed !== -1) next[crossed] = flowCutBack(current[crossed]!, cell);
  next[active] = [...path, cell];
  return { paths: next, moved: true, completed: ends, rejected: false, cut: crossed === -1 ? null : crossed };
}
