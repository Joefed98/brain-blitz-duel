/**
 * Colour Flood's two fronts (floodRev 4, 22 Dec 2026; docs/gameplay/games/flood.md). Top-left and bottom-right are
 * separate fronts with a row of colours each. A choice repaints a whole front and takes in every touching patch of that
 * colour. From Normal a front may not pick the colour the other front holds. Once the fronts touch they join in the
 * colour just chosen and one row is left; on Expert (`match`) touching only opens the other front's colour, and picking
 * it is what joins them. A refused colour spends no move. Pure; phone and server run this same code.
 */
import { FLOOD_BLOCKED, floodPlayable } from "../flood";

export interface FloodFrontRules {
  /** A front may not pick the colour the other front holds. */
  lock: boolean;
  /** Touching fronts join only when one picks the other's colour, which touching opens. */
  match: boolean;
}

export type FloodFront = 0 | 1;

/** A move as one number: the colour on the top-left front (and once joined), the colour + 10 on the bottom-right one. */
export const FLOOD_FRONT_STEP = 10;
export const floodMoveOf = (front: FloodFront, colour: number): number => front * FLOOD_FRONT_STEP + colour;

export interface FloodFrontBoard {
  grid: number[];
  /** 0 outside, 1 the top-left front, 2 the bottom-right front; all 1 once joined. */
  owner: Uint8Array;
  joined: boolean;
}

function near(cell: number, cols: number, cells: number): number[] {
  const col = cell % cols;
  return [col > 0 ? cell - 1 : -1, col < cols - 1 ? cell + 1 : -1, cell - cols, cell + cols].filter((n) => n >= 0 && n < cells);
}

/** Takes in every unowned square of `colour` touching `front`, and what touches those. */
function grow(b: FloodFrontBoard, cols: number, front: 1 | 2, colour: number): void {
  const stack: number[] = [];
  b.owner.forEach((o, i) => o === front && stack.push(i));
  while (stack.length)
    for (const n of near(stack.pop()!, cols, b.grid.length))
      if (b.owner[n] === 0 && b.grid[n] === colour) {
        b.owner[n] = front;
        stack.push(n);
      }
}

/** True when the two fronts share an edge. */
export function floodTouching(b: FloodFrontBoard, cols: number): boolean {
  return !b.joined && b.owner.some((o, i) => o === 1 && near(i, cols, b.grid.length).some((n) => b.owner[n] === 2));
}

/** The squares of both fronts along the shared edge (the join marker). */
export function floodContact(b: FloodFrontBoard, cols: number): number[] {
  if (b.joined) return [];
  return [...b.owner.keys()].filter((i) => b.owner[i] !== 0 && near(i, cols, b.grid.length).some((n) => b.owner[n] === 3 - b.owner[i]!));
}

export function floodFrontStart(grid: readonly number[], cols: number): FloodFrontBoard {
  const b: FloodFrontBoard = { grid: [...grid], owner: new Uint8Array(grid.length), joined: false };
  b.owner[0] = 1;
  grow(b, cols, 1, grid[0]!);
  const last = grid.length - 1;
  if (b.owner[last]) b.joined = true;
  else {
    b.owner[last] = 2;
    grow(b, cols, 2, grid[last]!);
  }
  return b;
}

/** The colour a front holds. */
export function floodHeld(b: FloodFrontBoard, front: FloodFront): number {
  return b.grid[b.joined || front === 0 ? 0 : b.grid.length - 1]!;
}

export type FloodRefusal = "held" | "locked" | "gone";

/** Why a front may not pick this colour now, or null when it may. */
export function floodRefusal(b: FloodFrontBoard, cols: number, rules: FloodFrontRules, front: FloodFront, colour: number): FloodRefusal | null {
  if (b.joined && front === 1) return "gone";
  if (floodHeld(b, front) === colour) return "held";
  if (b.joined || floodHeld(b, front === 0 ? 1 : 0) !== colour) return null;
  if (rules.match) return floodTouching(b, cols) ? null : "locked";
  return rules.lock ? "locked" : null;
}

/** One paint. The caller has checked floodRefusal. */
export function floodPaint(b: FloodFrontBoard, cols: number, rules: FloodFrontRules, front: FloodFront, colour: number): FloodFrontBoard {
  const matching = !b.joined && floodHeld(b, front === 0 ? 1 : 0) === colour;
  const next: FloodFrontBoard = { grid: [...b.grid], owner: b.owner.slice(), joined: b.joined };
  const mark = next.joined || front === 0 ? 1 : 2;
  const repaint = () => next.owner.forEach((o, i) => o === mark && (next.grid[i] = colour));
  repaint();
  grow(next, cols, mark, colour);
  if (!next.joined && floodTouching(next, cols) && (!rules.match || matching)) {
    // The union takes the colour just chosen and grows once more from the other front's edge.
    next.joined = true;
    next.owner.forEach((o, i) => {
      if (o === 0) return;
      next.owner[i] = 1;
      next.grid[i] = colour;
    });
    grow(next, cols, 1, colour);
  }
  return next;
}

export function floodFrontsDone(b: FloodFrontBoard): boolean {
  return b.joined && b.owner.every((o, i) => o !== 0 || b.grid[i] === FLOOD_BLOCKED);
}

const taken = (b: FloodFrontBoard) => b.owner.reduce((n, o) => n + (o ? 1 : 0), 0);

export interface FloodFrontReplay {
  board: FloodFrontBoard;
  solved: boolean;
  /** Paints that counted. */
  moves: number;
  /** Paints that took a square or joined the fronts. */
  useful: number;
  /** Squares held at the start and now (each counted once), and squares in play. */
  first: number;
  held: number;
  playable: number;
  outOfMoves: boolean;
  /** For each counted paint: its place in the list and the squares it took. */
  gains: { at: number; squares: number }[];
}

/** The one place a move list is played: the phone's board, the server's grade and the reveal. */
export function replayFloodFronts(grid: readonly number[], cols: number, rules: FloodFrontRules, moves: readonly number[], limit: number | null): FloodFrontReplay {
  let board = floodFrontStart(grid, cols);
  const first = taken(board);
  let held = first;
  let useful = 0;
  const gains: FloodFrontReplay["gains"] = [];
  let solved = floodFrontsDone(board);
  for (let at = 0; at < moves.length && !solved && (limit === null || gains.length < limit); at++) {
    const move = moves[at]!;
    const front: FloodFront = move >= FLOOD_FRONT_STEP ? 1 : 0;
    const colour = move % FLOOD_FRONT_STEP;
    if (move < 0 || floodRefusal(board, cols, rules, front, colour)) continue;
    const next = floodPaint(board, cols, rules, front, colour);
    const now = taken(next);
    if (now > held || next.joined !== board.joined) useful++;
    gains.push({ at, squares: now - held });
    held = now;
    board = next;
    solved = floodFrontsDone(board);
  }
  return { board, solved, moves: gains.length, useful, first, held, playable: floodPlayable(grid), outOfMoves: !solved && limit !== null && gains.length >= limit, gains };
}
