import { finishParts, partialParts, scoreRev1 } from "./puzzleScoreRev";
import { speedBonusCurve } from "./speedPar";
/**
 * Tents and Trees rules, shared by the phone (live feedback, auto-lock) and the
 * server (grading, generation). A layout is valid when every row and column
 * count matches, no tent sits on a tree, no two tents touch (diagonals too) and
 * the tents can be paired one-to-one with orthogonally adjacent trees.
 */

export const TENTS_SIZE = 8;
export const TENTS_CELLS = TENTS_SIZE * TENTS_SIZE;
/** The depth revision's larger field (depthRev 1, 25 Oct 2026): 8 wide, 9 tall, 12–13 pairs. */
export const TENTS_DEPTH_HEIGHT = 9;

/** A stored board's rows: its `height` (the depth revision's taller field) or its `size` (square, every older board). */
export function tentsHeightOf(board: { size: number; height?: number | undefined }): number {
  return typeof board.height === "number" && board.height > 0 ? board.height : board.size;
}

export function tentsRowCol(cell: number, size = TENTS_SIZE): { r: number; c: number } {
  return { r: Math.floor(cell / size), c: cell % size };
}

export function orthNeighbours(cell: number, size = TENTS_SIZE, height = size): number[] {
  const { r, c } = tentsRowCol(cell, size);
  const out: number[] = [];
  if (r > 0) out.push(cell - size);
  if (r < height - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out;
}

export function tentsTouch(a: number, b: number, size = TENTS_SIZE): boolean {
  if (a === b) return false;
  const p = tentsRowCol(a, size);
  const q = tentsRowCol(b, size);
  return Math.abs(p.r - q.r) <= 1 && Math.abs(p.c - q.c) <= 1;
}

export function encodeTents(tents: readonly number[]): string {
  return [...new Set(tents)].sort((a, b) => a - b).join(",");
}

export function decodeTents(raw: string, size = TENTS_SIZE, height = size): number[] {
  const cells = String(raw ?? "")
    .split(",")
    .map((part) => Number.parseInt(part, 10))
    .filter((cell) => Number.isInteger(cell) && cell >= 0 && cell < size * height);
  return [...new Set(cells)].slice(0, size * height);
}

/** True when every tent can be paired with its own orthogonally adjacent tree. */
export function tentsMatchTrees(
  trees: readonly number[],
  tents: readonly number[],
  size = TENTS_SIZE,
  height = size,
): boolean {
  if (trees.length !== tents.length) return false;
  const treeIndex = new Map(trees.map((cell, index) => [cell, index]));
  const options = tents.map((tent) =>
    orthNeighbours(tent, size, height)
      .map((cell) => treeIndex.get(cell))
      .filter((index): index is number => index !== undefined),
  );
  const owner = new Array<number>(trees.length).fill(-1);
  const augment = (tent: number, seen: boolean[]): boolean => {
    for (const tree of options[tent]!) {
      if (seen[tree]) continue;
      seen[tree] = true;
      if (owner[tree] === -1 || augment(owner[tree]!, seen)) {
        owner[tree] = tent;
        return true;
      }
    }
    return false;
  };
  for (let tent = 0; tent < tents.length; tent++) {
    if (!augment(tent, new Array<boolean>(trees.length).fill(false))) return false;
  }
  return true;
}

export function lineCounts(tents: readonly number[], size = TENTS_SIZE, height = size) {
  const rows = new Array<number>(height).fill(0);
  const cols = new Array<number>(size).fill(0);
  for (const tent of tents) {
    const { r, c } = tentsRowCol(tent, size);
    rows[r]! += 1;
    cols[c]! += 1;
  }
  return { rows, cols };
}

export interface TentsBoard {
  size: number;
  /** Rows, when taller than wide (the depth revision); absent = `size`. */
  height?: number | undefined;
  trees: readonly number[];
  rowCounts: readonly number[];
  colCounts: readonly number[];
  /** The campsite's gates (tentsRev 1): every tent needs open ground all the way to one. Absent = the older rules. */
  gates?: readonly TentsGate[] | undefined;
  /** Edges between two squares a hedge closes to walking (tentsRev 1, Expert). */
  hedges?: readonly (readonly [number, number])[] | undefined;
}

/** A gate: the edge square it opens onto and the side of the field it stands on. */
export interface TentsGate {
  cell: number;
  side: "n" | "e" | "s" | "w";
}

const edgeKey = (a: number, b: number) => (a < b ? a * 1000 + b : b * 1000 + a);

/**
 * tentsRev 1: the ground reachable from a gate, walking side by side over squares with no tree and no tent (grass is
 * open) and through no hedge. A gate whose own square is blocked opens onto nothing.
 */
export function tentsOpenGround(board: TentsBoard, tents: Iterable<number>): Set<number> {
  const height = tentsHeightOf(board);
  const blocked = new Set<number>([...board.trees, ...tents]);
  const hedges = new Set((board.hedges ?? []).map(([a, b]) => edgeKey(a, b)));
  const seen = new Set<number>();
  const stack: number[] = [];
  for (const gate of board.gates ?? [])
    if (!blocked.has(gate.cell) && !seen.has(gate.cell)) {
      seen.add(gate.cell);
      stack.push(gate.cell);
    }
  while (stack.length) {
    const cell = stack.pop()!;
    for (const next of orthNeighbours(cell, board.size, height)) {
      if (blocked.has(next) || seen.has(next) || hedges.has(edgeKey(cell, next))) continue;
      seen.add(next);
      stack.push(next);
    }
  }
  return seen;
}

/** tentsRev 1: the tents with a way out (their lanterns are lit): beside reachable ground with no hedge between. */
export function tentsLit(board: TentsBoard, tents: readonly number[]): Set<number> {
  const height = tentsHeightOf(board);
  const ground = tentsOpenGround(board, tents);
  const hedges = new Set((board.hedges ?? []).map(([a, b]) => edgeKey(a, b)));
  return new Set(tents.filter((t) => orthNeighbours(t, board.size, height).some((n) => ground.has(n) && !hedges.has(edgeKey(t, n)))));
}

/** True when every tent has a way to a gate (always, on a board without gates). */
export function tentsAllReach(board: TentsBoard, tents: readonly number[]): boolean {
  return !board.gates?.length || tentsLit(board, tents).size === new Set(tents).size;
}

/** tentsRev 1's draft: the tents, then ";" and the grass squares (notes; they tell a tent turned to grass from one undone). */
export function encodeTentsCamp(tents: readonly number[], grass: readonly number[]): string {
  const notes = [...new Set(grass)].sort((a, b) => a - b).join(".");
  return notes ? `${encodeTents(tents)};${notes}` : encodeTents(tents);
}

/** The grass squares of a tentsRev 1 draft (decodeTents reads its tents). */
export function decodeTentsGrass(raw: string, size = TENTS_SIZE, height = size): number[] {
  const at = String(raw ?? "").indexOf(";");
  if (at < 0) return [];
  const cells = raw.slice(at + 1).split(".").map((part) => Number.parseInt(part, 10));
  return [...new Set(cells.filter((c) => Number.isInteger(c) && c >= 0 && c < size * height))];
}

export function tentsLayoutValid(board: TentsBoard, tents: readonly number[]): boolean {
  const { size, trees } = board;
  const height = tentsHeightOf(board);
  const treeSet = new Set(trees);
  if (tents.length !== trees.length) return false;
  if (tents.some((tent) => treeSet.has(tent))) return false;
  for (let i = 0; i < tents.length; i++) {
    for (let j = i + 1; j < tents.length; j++) {
      if (tentsTouch(tents[i]!, tents[j]!, size)) return false;
    }
  }
  const { rows, cols } = lineCounts(tents, size, height);
  for (let i = 0; i < height; i++) if ((board.rowCounts[i] ?? -1) >= 0 && rows[i] !== board.rowCounts[i]) return false;
  for (let i = 0; i < size; i++) if ((board.colCounts[i] ?? -1) >= 0 && cols[i] !== board.colCounts[i]) return false;
  return tentsMatchTrees(trees, tents, size, height) && tentsAllReach(board, tents);
}

/**
 * Counts valid layouts up to `limit` by backtracking over tree-adjacent cells. `onSolution` (optional, display only: the
 * redesign's loss and the dev review frames, 14 Dec 2026) is handed each layout found; the count is unchanged.
 */
export function countTentSolutions(board: TentsBoard, limit = 2, onSolution?: (tents: number[]) => void): number {
  const { size, trees, rowCounts, colCounts } = board;
  const height = tentsHeightOf(board);
  const treeSet = new Set(trees);
  const candidateSet = new Set<number>();
  for (const tree of trees) {
    for (const cell of orthNeighbours(tree, size, height)) if (!treeSet.has(cell)) candidateSet.add(cell);
  }
  const candidates = [...candidateSet].sort((a, b) => a - b);
  const rowLeft = new Array<number>(height).fill(0);
  const colLeft = new Array<number>(size).fill(0);
  for (const cell of candidates) {
    const { r, c } = tentsRowCol(cell, size);
    rowLeft[r]! += 1;
    colLeft[c]! += 1;
  }
  const rowUsed = new Array<number>(height).fill(0);
  const colUsed = new Array<number>(size).fill(0);
  const chosen: number[] = [];
  let found = 0;

  const walk = (index: number): void => {
    if (found >= limit) return;
    if (index === candidates.length) {
      for (let i = 0; i < height; i++) if ((rowCounts[i] ?? -1) >= 0 && rowUsed[i] !== rowCounts[i]) return;
      for (let i = 0; i < size; i++) if ((colCounts[i] ?? -1) >= 0 && colUsed[i] !== colCounts[i]) return;
      if (tentsMatchTrees(trees, chosen, size, height) && tentsAllReach(board, chosen)) {
        found += 1;
        onSolution?.([...chosen]);
      }
      return;
    }
    const cell = candidates[index]!;
    const { r, c } = tentsRowCol(cell, size);
    rowLeft[r]! -= 1;
    colLeft[c]! -= 1;
    // Place a tent here.
    if (
      ((rowCounts[r] ?? -1) < 0 || rowUsed[r]! < rowCounts[r]!) &&
      ((colCounts[c] ?? -1) < 0 || colUsed[c]! < colCounts[c]!) &&
      !chosen.some((tent) => tentsTouch(tent, cell, size))
    ) {
      rowUsed[r]! += 1;
      colUsed[c]! += 1;
      chosen.push(cell);
      walk(index + 1);
      chosen.pop();
      rowUsed[r]! -= 1;
      colUsed[c]! -= 1;
    }
    // Leave it empty — only if the line can still reach its count.
    if (
      ((rowCounts[r] ?? -1) < 0 || rowUsed[r]! + rowLeft[r]! >= rowCounts[r]!) &&
      ((colCounts[c] ?? -1) < 0 || colUsed[c]! + colLeft[c]! >= colCounts[c]!)
    ) {
      walk(index + 1);
    }
    rowLeft[r]! += 1;
    colLeft[c]! += 1;
  };
  walk(0);
  return found;
}

/** Puzzle score rev 1: each tent off the solution costs this, so tents everywhere earn nothing. */
export const TENTS_REV1_WRONG_PENALTY = 10;

/** 10 per correctly placed tent, up to 110; all correct with no wrong tents = 130 + up to 20 for speed (speedBonusCurve). Cap 150. */
export function scoreTents(
  _solved: boolean,
  msRemaining: number,
  timeLimitMs: number,
  correct: number,
  wrong: number,
  trees: number,
): number {
  const perfect = trees > 0 && correct === trees && wrong === 0;
  if (scoreRev1()) {
    // Rev 1: 120 + PAR(30); otherwise 10 per right tent − TENTS_REV1_WRONG_PENALTY per wrong one, at most 110.
    if (perfect) return finishParts(speedBonusCurve(30, msRemaining, timeLimitMs));
    return partialParts(10 * Math.max(0, correct) - TENTS_REV1_WRONG_PENALTY * Math.max(0, wrong));
  }
  if (perfect) return Math.min(150, 130 + speedBonusCurve(20, msRemaining, timeLimitMs));
  return Math.min(110, 10 * Math.max(0, correct));
}
