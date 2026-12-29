import { finishParts, partialParts, scoreRev1 } from "./puzzleScoreRev";
import { speedBonusCurve } from "./speedPar";
/**
 * Light Up rules, shared by the phone (live lighting, auto-lock) and the
 * server (grading, generation). Bulbs light their row and column up to a wall;
 * a layout is valid when every white cell is lit, no bulb lights another, and
 * every numbered wall has exactly that many bulbs orthogonally beside it.
 */

export const LIGHTUP_SIZE = 9;
/** The depth revision's slightly bigger grid (depthRev 1, 25 Oct 2026): 9 wide, 10 tall. */
export const LIGHTUP_DEPTH_HEIGHT = 10;

export interface LightUpBoard {
  size: number;
  /** Rows, when taller than wide (the depth revision); absent = `size`. */
  height?: number | undefined;
  walls: readonly number[];
  /** Parallel to walls: the number, or -1 for a plain wall. */
  wallNumbers: readonly number[];
  /** lampRev 1: the bracket squares, where a lamp is a corner lamp (it lights two sides). Absent = the older rules. */
  brackets?: readonly number[] | undefined;
}

/*
 * Corner lamps (lampRev 1, docs/gameplay/games/lightup.md). Wherever a lamp is a number, an ordinary bulb is its square
 * and a corner lamp is its square + LAMP_CODE × (1 + facing), so lists of lamps compare with their facings included.
 */
export const LAMP_CODE = 1000;
/** Tap order: up and left, up and right, down and right, down and left. */
export const LAMP_FACINGS = ["up and left", "up and right", "down and right", "down and left"] as const;
/** Down, up, right, left. */
export const LAMP_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const FACING_DIRS: readonly (readonly number[])[] = [[1, 3], [1, 2], [0, 2], [0, 3]];

export const lampCell = (lamp: number): number => lamp % LAMP_CODE;
/** 0 to 3, or -1 for an ordinary bulb. */
export const lampFacing = (lamp: number): number => Math.floor(lamp / LAMP_CODE) - 1;
export const cornerLamp = (cell: number, facing: number): number => cell + LAMP_CODE * (facing + 1);
/** Whether a lamp shines in direction `dir` (an index of LAMP_DIRS); a corner lamp's hood covers its other two sides. */
export function lampShines(facing: number, dir: number): boolean {
  return facing < 0 || FACING_DIRS[facing]!.includes(dir);
}
export const oppositeDir = (dir: number): number => dir ^ 1;

/** Every lamp's light, a run of squares (the lamp's own first) for each side it shines on, up to a wall or a hood. */
export function lampRays(board: LightUpBoard, lamps: readonly number[]): { lamp: number; dir: number; cells: number[] }[] {
  const { size } = board;
  const height = lightUpHeightOf(board);
  const walls = new Set(board.walls);
  const facing = new Map(lamps.filter((l) => l >= LAMP_CODE).map((l) => [lampCell(l), lampFacing(l)]));
  const out: { lamp: number; dir: number; cells: number[] }[] = [];
  for (const lamp of lamps) {
    const from = lampCell(lamp);
    LAMP_DIRS.forEach(([dr, dc], dir) => {
      if (!lampShines(lampFacing(lamp), dir)) return;
      const cells = [from];
      for (let r = Math.floor(from / size) + dr, c = (from % size) + dc; r >= 0 && c >= 0 && r < height && c < size; r += dr, c += dc) {
        const cell = r * size + c;
        if (walls.has(cell)) break;
        const hood = facing.get(cell);
        if (hood !== undefined && !lampShines(hood, oppositeDir(dir))) break;
        cells.push(cell);
      }
      out.push({ lamp, dir, cells });
    });
  }
  return out;
}

/** A stored board's rows: its `height` (the depth revision's taller grid) or its `size` (square, every older board). */
export function lightUpHeightOf(board: { size: number; height?: number | undefined }): number {
  return typeof board.height === "number" && board.height > 0 ? board.height : board.size;
}

export function orth(cell: number, size: number, height = size): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  if (r > 0) out.push(cell - size);
  if (r < height - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out;
}

/** Cells a bulb at `cell` would light (itself included), stopping at walls. */
export function sightLine(cell: number, size: number, wallSet: ReadonlySet<number>, height = size): number[] {
  const out = [cell];
  const r = Math.floor(cell / size);
  const c = cell % size;
  for (const [dr, dc] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    let rr = r + dr;
    let cc = c + dc;
    while (rr >= 0 && cc >= 0 && rr < height && cc < size && !wallSet.has(rr * size + cc)) {
      out.push(rr * size + cc);
      rr += dr;
      cc += dc;
    }
  }
  return out;
}

export function whiteCells(board: LightUpBoard): number[] {
  const wallSet = new Set(board.walls);
  return [...Array(board.size * lightUpHeightOf(board)).keys()].filter((cell) => !wallSet.has(cell));
}

export interface LightUpStatus {
  lit: Set<number>;
  /** The squares of bulbs lit by another bulb. */
  clashing: Set<number>;
  whites: number;
  numbersOk: boolean;
}

export function lightUpStatus(board: LightUpBoard, bulbs: readonly number[]): LightUpStatus {
  const height = lightUpHeightOf(board);
  const bulbSet = new Set(bulbs.map(lampCell));
  const lit = new Set<number>(bulbSet);
  const clashing = new Set<number>();
  for (const { lamp, cells } of lampRays(board, bulbs)) {
    const from = lampCell(lamp);
    for (const cell of cells) {
      lit.add(cell);
      if (cell !== from && bulbSet.has(cell)) clashing.add(from);
    }
  }
  const numbersOk = board.walls.every((wall, i) => {
    const n = board.wallNumbers[i] ?? -1;
    return n < 0 || orth(wall, board.size, height).filter((cell) => bulbSet.has(cell)).length === n;
  });
  return { lit, clashing, whites: board.size * height - board.walls.length, numbersOk };
}

export function lightUpValid(board: LightUpBoard, bulbs: readonly number[]): boolean {
  const s = lightUpStatus(board, bulbs);
  return s.clashing.size === 0 && s.numbersOk && s.lit.size === s.whites;
}

export function encodeBulbs(bulbs: readonly number[]): string {
  return [...new Set(bulbs)].sort((a, b) => a - b).join(",");
}

/** lampRev 1's draft: the lamps (a corner lamp as square:facing), then ";" and the dots (notes, for the free note rule). */
export function encodeLamps(lamps: readonly number[], dots: readonly number[]): string {
  const list = [...new Set(lamps)].sort((a, b) => lampCell(a) - lampCell(b)).map((l) => (l < LAMP_CODE ? `${l}` : `${lampCell(l)}:${lampFacing(l)}`));
  const notes = [...new Set(dots)].sort((a, b) => a - b).join(".");
  return notes ? `${list.join(",")};${notes}` : list.join(",");
}

/** The dotted squares of a lampRev 1 draft. */
export function decodeLampDots(raw: string): number[] {
  const at = String(raw ?? "").indexOf(";");
  return at < 0 ? [] : raw.slice(at + 1).split(".").map((x) => Number.parseInt(x, 10)).filter((x) => Number.isInteger(x) && x >= 0);
}

function decodeCornerLamps(raw: string, board: LightUpBoard, brackets: ReadonlySet<number>): number[] {
  const walls = new Set(board.walls);
  const cells = board.size * lightUpHeightOf(board);
  const out = new Map<number, number>();
  for (const part of String(raw ?? "").split(";")[0]!.split(",")) {
    const m = /^(\d{1,3})(?::([0-3]))?$/.exec(part);
    if (!m) continue;
    const cell = Number(m[1]);
    // A bracket's lamp always has a facing and no other lamp does.
    if (cell >= cells || walls.has(cell) || out.has(cell) || brackets.has(cell) !== (m[2] !== undefined)) continue;
    out.set(cell, m[2] === undefined ? cell : cornerLamp(cell, Number(m[2])));
  }
  return [...out.values()];
}

export function decodeBulbs(raw: string, board: LightUpBoard): number[] {
  if (board.brackets) return decodeCornerLamps(raw, board, new Set(board.brackets));
  const wallSet = new Set(board.walls);
  const cells = String(raw ?? "")
    .split(",")
    .map((part) => Number.parseInt(part, 10))
    .filter((cell) => Number.isInteger(cell) && cell >= 0 && cell < board.size * lightUpHeightOf(board) && !wallSet.has(cell));
  return [...new Set(cells)];
}

/**
 * Counts valid layouts up to `limit` by backtracking over white cells in order. `onSolution` (optional, display tools
 * only) is told each layout found, as its bulbs; the count is the same with or without it.
 */
export function countLightUpSolutions(board: LightUpBoard, limit = 2, onSolution?: (bulbs: number[]) => void): number {
  if (board.brackets?.length) return countLampSolutions(board, limit, onSolution);
  return countPlainSolutions(board, limit, onSolution, []);
}

/**
 * lampRev 1: every choice for the brackets (left without a lamp, or a corner lamp facing one of four ways), then the
 * ordinary bulbs round it.
 */
function countLampSolutions(board: LightUpBoard, limit: number, onSolution?: (bulbs: number[]) => void): number {
  const brackets = board.brackets!;
  let found = 0;
  const choose = (i: number, lamps: number[]): void => {
    if (found >= limit) return;
    if (i === brackets.length) {
      if (lightUpStatus(board, lamps).clashing.size) return;
      found += countPlainSolutions(board, limit - found, onSolution, lamps);
      return;
    }
    for (let f = 0; f < 4; f++) choose(i + 1, [...lamps, cornerLamp(brackets[i]!, f)]);
    choose(i + 1, lamps);
  };
  choose(0, []);
  return found;
}

/** `corner`: the corner lamps standing; a bracket without one stays empty. */
function countPlainSolutions(board: LightUpBoard, limit: number, onSolution: ((bulbs: number[]) => void) | undefined, corner: readonly number[]): number {
  const { size } = board;
  const height = lightUpHeightOf(board);
  // A corner lamp stops light as a wall does (its hood, or a clash refused below), and lights its two sides from the start.
  const wallSet = new Set([...board.walls, ...corner.map(lampCell)]);
  const noBulb = new Set(board.brackets ?? []);
  const whites = whiteCells(board).filter((cell) => !wallSet.has(cell));
  const order = new Map(whites.map((cell, i) => [cell, i]));
  const sight = new Map(whites.map((cell) => [cell, sightLine(cell, size, wallSet, height)]));
  // After deciding index i, these cells must already be lit / these walls complete.
  const litDue: number[][] = whites.map(() => []);
  for (const cell of whites) {
    const last = Math.max(...sight.get(cell)!.map((other) => order.get(other)!));
    litDue[last]!.push(cell);
  }
  const wallDue: number[][] = whites.map(() => []);
  const numbered = board.walls
    .map((wall, i) => ({ wall, n: board.wallNumbers[i] ?? -1 }))
    .filter((w) => w.n >= 0);
  const wallsBeside = new Map<number, number[]>();
  for (const [index, w] of numbered.entries()) {
    const around = orth(w.wall, size, height).filter((cell) => !wallSet.has(cell));
    const held = corner.filter((l) => orth(w.wall, size, height).includes(lampCell(l))).length;
    if (!around.length) {
      if (w.n !== held) return 0;
      continue;
    }
    wallDue[Math.max(...around.map((cell) => order.get(cell)!))]!.push(index);
    for (const cell of around) wallsBeside.set(cell, [...(wallsBeside.get(cell) ?? []), index]);
  }
  const wallCount = numbered.map((w) => corner.filter((l) => orth(w.wall, size, height).includes(lampCell(l))).length);
  const litCount = new Array<number>(size * height).fill(0);
  for (const ray of lampRays(board, corner)) for (const cell of ray.cells) litCount[cell]! += 1;
  let found = 0;
  const placed: number[] = [];

  const walk = (i: number): void => {
    if (found >= limit) return;
    if (i === whites.length) {
      found += 1;
      onSolution?.([...placed, ...corner]);
      return;
    }
    const cell = whites[i]!;
    const tryState = (bulb: boolean) => {
      const line = sight.get(cell)!;
      if (bulb) {
        if (litCount[cell]! > 0 || noBulb.has(cell)) return;
        for (const w of wallsBeside.get(cell) ?? []) if (wallCount[w]! >= numbered[w]!.n) return;
        for (const other of line) litCount[other]! += 1;
        for (const w of wallsBeside.get(cell) ?? []) wallCount[w]! += 1;
        placed.push(cell);
      }
      const ok =
        litDue[i]!.every((due) => litCount[due]! > 0) &&
        wallDue[i]!.every((w) => wallCount[w] === numbered[w]!.n);
      if (ok) walk(i + 1);
      if (bulb) {
        placed.pop();
        for (const other of line) litCount[other]! -= 1;
        for (const w of wallsBeside.get(cell) ?? []) wallCount[w]! -= 1;
      }
    };
    tryState(true);
    tryState(false);
  };
  walk(0);
  return found;
}

/** Solved = 100 + time bonus; otherwise 70 × lit ÷ whites − 5 per clashing bulb. */
export function scoreLightUp(
  solved: boolean,
  msRemaining: number,
  timeLimitMs: number,
  lit: number,
  whites: number,
  clashing: number,
): number {
  if (scoreRev1()) {
    if (solved) return finishParts(speedBonusCurve(30, msRemaining, timeLimitMs));
    if (whites <= 0) return partialParts(0);
    return partialParts(Math.round((110 * lit) / whites) - 5 * clashing);
  }
  if (solved) return Math.min(150, 130 + speedBonusCurve(20, msRemaining, timeLimitMs));
  if (whites <= 0) return 0;
  return Math.max(0, Math.round((110 * lit) / whites) - 5 * clashing);
}
