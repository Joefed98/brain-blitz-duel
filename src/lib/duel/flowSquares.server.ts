/**
 * Chroma Lines' bridges and one-ways (flowRev 4, the Pattern redesign, 14 Dec 2026; flow.ts has the shared rules).
 * Server-only.
 *
 * A flowRev 4 board is the board flowRev 3 deals (the same bank entry, already proved to have exactly one solution)
 * with new squares laid on its own solution:
 *
 *   - a **bridge** joins two lines whose ends sit either side of a third line's straight square: the two become one
 *     line running straight over the bridge, across the third (so the board has one pair fewer);
 *   - a **one-way** marks a straight square of a line with the way that line runs (from its start dot `a`).
 *
 * Every board is then proved again on the new rules by the exhaustive solver (`countFlowSquaresSolutions`: the board as
 * a graph where each bridge is two lanes, one across and one up and down, and one-ways are steps allowed one way), so
 * it has exactly one solution; Hard and Expert boards must also be finished by the human-style solver
 * (flowHuman.server.ts, given the same graph), as their banks require today. The squares are chosen from a seeded
 * stream of the board itself, so the same board always gets the same squares (rooms identical for every player).
 * When no choice of bridges proves, the board takes fewer bridges (then none: the one-ways alone, then the plain
 * board), so a deal always exists and is always proved.
 */
import { flowGrid, flowNeighbours, flowDirStep, flowOneWayOk, verifyFlow, type FlowGrid, type FlowSquares } from "./flow";
import { solveFlowLikeAPerson } from "./flowHuman.server";
import type { FlowOneWay, FlowPair, FlowPuzzleData } from "./types";

/** How many bridges and one-ways a board takes by its size (Easy's 6 × 6 none). */
export interface FlowSquareCounts {
  bridges: number;
  oneways: number;
  /** The exhaustive proof's node budget (the level bank's own). */
  budget: number;
  /** Hard and Expert: the human-style solver must finish the board too. */
  human: boolean;
}

export function flowSquareCounts(grid: FlowGrid): FlowSquareCounts | null {
  if (grid.cols === 9 && grid.rows === 9) return { bridges: 1, oneways: 2, budget: 60_000, human: false };
  if (grid.cols === 9 && grid.rows === 11) return { bridges: 2, oneways: 2, budget: 200_000, human: true };
  if (grid.cols === 9 && grid.rows === 13) return { bridges: 2, oneways: 2, budget: 200_000, human: true };
  return null;
}

/* ------------------------------------------------------------------ the board as a graph */

export interface FlowGraph {
  /** Nodes: every square (a bridge's square is its across lane), then each bridge's up-and-down lane. */
  nodes: number;
  nb: number[][];
  /** The grid square a node lies on. */
  cellOf: (node: number) => number;
  /** A step from node to node allowed in the line's own direction (start towards end). */
  stepOk: (from: number, to: number) => boolean;
}

export function flowGraph(grid: FlowGrid, squares: FlowSquares): FlowGraph {
  const cells = grid.cols * grid.rows;
  const bridgeIndex = new Map(squares.bridges.map((b, k) => [b, k]));
  const oneway = new Map(squares.oneways.map((o) => [o.cell, o]));
  const nodeOf = (from: number, to: number): number => {
    const k = bridgeIndex.get(to);
    return k !== undefined && Math.abs(to - from) !== 1 ? cells + k : to;
  };
  const straightOf = (o: FlowOneWay) => {
    const d = flowDirStep(o.dir, grid.cols);
    return [o.cell - d, o.cell + d];
  };
  const allowed = (cell: number, n: number): boolean => {
    const oc = oneway.get(cell);
    if (oc && !straightOf(oc).includes(n)) return false;
    const on = oneway.get(n);
    if (on && !straightOf(on).includes(cell)) return false;
    return true;
  };
  const nb: number[][] = [];
  for (let c = 0; c < cells; c++) {
    let list = flowNeighbours(c, grid);
    if (bridgeIndex.has(c)) list = list.filter((n) => Math.abs(n - c) === 1);
    nb.push(list.filter((n) => allowed(c, n)).map((n) => nodeOf(c, n)));
  }
  for (const b of squares.bridges) {
    nb.push(flowNeighbours(b, grid).filter((n) => Math.abs(n - b) !== 1 && allowed(b, n)).map((n) => nodeOf(b, n)));
  }
  const cellOf = (node: number) => (node < cells ? node : squares.bridges[node - cells]!);
  return {
    nodes: cells + squares.bridges.length,
    nb,
    cellOf,
    stepOk: (from, to) => flowOneWayOk(cellOf(from), cellOf(to), squares, grid.cols),
  };
}

/**
 * Counts solutions on the graph (stopping at `limit`; -1 when the node budget runs out): countFlowSolutions' search
 * (flow.server.ts) with every line drawn from its start dot and one-ways taken only their own way. A line crossing
 * itself on a bridge counts here though the rules refuse it, so the count is never too low: 1 proves the board.
 */
export function countFlowSquaresSolutions(pairs: readonly FlowPair[], walls: readonly number[], graph: FlowGraph, limit = 2, budget = 60_000): number {
  const NB = graph.nb;
  const N = graph.nodes;
  const P = pairs.length;
  const owner = new Int8Array(N).fill(-1);
  for (const w of walls) owner[w] = -2;
  const head = new Int16Array(P);
  const target = new Int16Array(P);
  const done = new Uint8Array(P);
  pairs.forEach((p, i) => {
    owner[p.a] = i;
    owner[p.b] = i;
    head[i] = p.a;
    target[i] = p.b;
  });
  let found = 0;
  let nodes = 0;
  let empty = N - walls.length - 2 * P;
  const seen = new Int32Array(N);
  let stamp = 0;
  const queue = new Int16Array(N);

  const feasible = (): boolean => {
    for (let c = 0; c < N; c++) {
      if (owner[c] !== -1) continue;
      let ok = 0;
      for (const n of NB[c]!) {
        const o = owner[n]!;
        if (o === -1) ok++;
        else if (o >= 0 && !done[o] && (head[o] === n || target[o] === n)) ok++;
      }
      if (ok < 2) return false;
    }
    for (let i = 0; i < P; i++) {
      if (done[i]) continue;
      stamp++;
      let qh = 0;
      let qt = 0;
      queue[qt++] = head[i]!;
      seen[head[i]!] = stamp;
      let reached = false;
      while (qh < qt && !reached) {
        const c = queue[qh++]!;
        for (const n of NB[c]!) {
          if (n === target[i]) {
            reached = true;
            break;
          }
          if (owner[n] === -1 && seen[n] !== stamp) {
            seen[n] = stamp;
            queue[qt++] = n;
          }
        }
      }
      if (!reached) return false;
    }
    stamp++;
    const regionStamp = stamp;
    for (let c = 0; c < N; c++) {
      if (owner[c] !== -1 || seen[c] === regionStamp) continue;
      let qh = 0;
      let qt = 0;
      queue[qt++] = c;
      seen[c] = regionStamp;
      const touchH = new Set<number>();
      const touchT = new Set<number>();
      while (qh < qt) {
        const x = queue[qh++]!;
        for (const n of NB[x]!) {
          const o = owner[n]!;
          if (o === -1) {
            if (seen[n] !== regionStamp) {
              seen[n] = regionStamp;
              queue[qt++] = n;
            }
          } else if (o >= 0 && !done[o]) {
            if (head[o] === n) touchH.add(o);
            if (target[o] === n) touchT.add(o);
          }
        }
      }
      let any = false;
      for (const o of touchH) if (touchT.has(o)) {
        any = true;
        break;
      }
      if (!any) return false;
    }
    return true;
  };

  const search = (): void => {
    if (found >= limit || found < 0) return;
    if (++nodes > budget) {
      found = -1;
      return;
    }
    let best = -1;
    let bestMoves: number[] = [];
    let open = 0;
    for (let i = 0; i < P; i++) {
      if (done[i]) continue;
      open++;
      const moves: number[] = [];
      for (const n of NB[head[i]!]!) {
        if ((owner[n] === -1 || n === target[i]) && graph.stepOk(head[i]!, n)) moves.push(n);
      }
      if (moves.length === 0) return;
      if (best === -1 || moves.length < bestMoves.length) {
        best = i;
        bestMoves = moves;
      }
      if (moves.length === 1) break;
    }
    if (open === 0) {
      if (empty === 0) found++;
      return;
    }
    const i = best;
    const prev = head[i]!;
    for (const n of bestMoves) {
      if (n === target[i]) {
        done[i] = 1;
        if (feasible() || (empty === 0 && done.every(Boolean))) search();
        done[i] = 0;
      } else {
        owner[n] = i;
        head[i] = n;
        empty--;
        if (feasible()) search();
        empty++;
        head[i] = prev;
        owner[n] = -1;
      }
      if (found >= limit || found < 0) return;
    }
  };

  if (feasible()) search();
  return found;
}

/* ------------------------------------------------------------------ laying the squares */

/** A small seeded stream (mulberry32), so a board's squares never touch the deal's own random draws. */
function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boardSeed(puzzle: FlowPuzzleData): number {
  const text = `flowRev4:${puzzle.pairs.map((p) => `${p.a}-${p.b}`).join(",")}|${(puzzle.walls ?? []).join(",")}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

function shuffle<T>(list: T[], rnd: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export interface Lines {
  pairs: FlowPair[];
  paths: number[][];
  bridges: number[];
}

/** One side of a bridge: a line's part running into the bridge's neighbour square, and what is left of that line. */
interface Side {
  line: number;
  /** The part, ending on the neighbour square (for the far side it is reversed to start there). */
  part: number[];
  /** The rest of the line when the neighbour square was inside it (a new line of its own), else null. */
  rest: number[] | null;
}

/** The ways a line can run into square `u`: from an end square whole, or from inside it, split there. */
function sidesAt(lines: Lines, u: number, grid: FlowGrid): Side[] {
  const li = lines.paths.findIndex((p) => p.includes(u));
  if (li < 0) return [];
  const path = lines.paths[li]!;
  const k = path.indexOf(u);
  if (k === path.length - 1) return [{ line: li, part: path, rest: null }];
  if (k === 0) return [{ line: li, part: [...path].reverse(), rest: null }];
  const out: Side[] = [];
  const ok = (rest: number[]) => rest.length >= 3 && !flowNeighbours(rest[0]!, grid).includes(rest[rest.length - 1]!) && !rest.some((c) => lines.bridges.includes(c) && (c === rest[0] || c === rest[rest.length - 1]));
  // The part from the start to u (the rest keeps the line's end), or from the end back to u (the rest keeps its start).
  const tail = path.slice(k + 1);
  if (ok(tail)) out.push({ line: li, part: path.slice(0, k + 1), rest: tail });
  const head = path.slice(0, k);
  if (ok(head)) out.push({ line: li, part: path.slice(k).reverse(), rest: head });
  return out;
}

/**
 * Every way to lay one more bridge on the lines (each a new set of lines), in the stream's order: a straight square x
 * of one line, and the two squares either side of it across that line, each the end of another line (joined over the
 * bridge into one line) or inside one (that line is split there: its part joins over the bridge, its rest becomes a line
 * of its own). At most one side may split, so a board never gains a pair (nor needs a colour it hasn't got).
 */
export function bridgeOptions(lines: Lines, grid: FlowGrid, rnd: () => number): Lines[] {
  const { cols, rows } = grid;
  const out: Lines[] = [];
  lines.paths.forEach((path, li) => {
    for (let i = 1; i < path.length - 1; i++) {
      const x = path[i]!;
      if (path[i + 1]! - x !== x - path[i - 1]!) continue;
      if (lines.bridges.some((b) => b === x || flowNeighbours(b, grid).includes(x))) continue;
      const across = Math.abs(x - path[i - 1]!) === 1;
      const r = Math.floor(x / cols);
      const c = x % cols;
      if (across ? r === 0 || r === rows - 1 : c === 0 || c === cols - 1) continue;
      const [u, v] = across ? [x - cols, x + cols] : [x - 1, x + 1];
      if (lines.bridges.includes(u) || lines.bridges.includes(v)) continue;
      for (const su of sidesAt(lines, u, grid)) {
        for (const sv of sidesAt(lines, v, grid)) {
          if (su.line === sv.line || su.line === li || sv.line === li) continue;
          if (su.rest && sv.rest) continue;
          const merged = [...su.part, x, ...[...sv.part].reverse()];
          const a = merged[0]!;
          const b = merged[merged.length - 1]!;
          if (flowNeighbours(a, grid).includes(b)) continue;
          // The whole side's line gives its slot (and colour) to the joined line; a split side keeps its own for its rest.
          const whole = su.rest ? sv : su;
          const split = su.rest ? su : sv.rest ? sv : null;
          const pairs: FlowPair[] = [];
          const paths: number[][] = [];
          lines.pairs.forEach((pair, k) => {
            if (k === whole.line) {
              pairs.push({ colour: pair.colour, a, b });
              paths.push(merged);
            } else if (split && k === split.line) {
              pairs.push({ colour: pair.colour, a: split.rest![0]!, b: split.rest![split.rest!.length - 1]! });
              paths.push(split.rest!);
            } else if (k === su.line || k === sv.line) {
              // the second whole side, joined into the first's line
            } else {
              pairs.push(pair);
              paths.push(lines.paths[k]!);
            }
          });
          out.push({ pairs, paths, bridges: [...lines.bridges, x] });
        }
      }
    }
  });
  return shuffle(out, rnd);
}

/** One-ways on straight squares of different lines, well inside each line, never beside a bridge or each other. */
function pickOneWays(lines: Lines, grid: FlowGrid, count: number, rnd: () => number): FlowOneWay[] {
  const near = (a: number, b: number) => a === b || flowNeighbours(a, grid).includes(b);
  const out: FlowOneWay[] = [];
  for (const li of shuffle(lines.paths.map((_, k) => k), rnd)) {
    if (out.length >= count) break;
    const path = lines.paths[li]!;
    if (path.length < 6) continue;
    const spots: number[] = [];
    for (let i = 2; i <= path.length - 3; i++) {
      const x = path[i]!;
      if (path[i + 1]! - x !== x - path[i - 1]!) continue;
      if (lines.bridges.some((b) => near(b, x) || b === path[i - 1] || b === path[i + 1])) continue;
      if (out.some((o) => near(o.cell, x))) continue;
      spots.push(i);
    }
    if (!spots.length) continue;
    const i = spots[Math.floor(rnd() * spots.length)]!;
    const step = path[i + 1]! - path[i]!;
    const dir = step === 1 ? "E" : step === -1 ? "W" : step > 0 ? "S" : "N";
    out.push({ cell: path[i]!, dir });
  }
  return out;
}

/** Whether a board with these squares is proved: exactly one solution, and (Hard, Expert) finished by a person. */
export function flowSquaresProved(puzzle: FlowPuzzleData, counts: FlowSquareCounts): boolean {
  const grid = flowGrid(puzzle);
  const squares: FlowSquares = { bridges: puzzle.bridges ?? [], oneways: puzzle.oneways ?? [] };
  // The stored solution must keep every rule (a line may not cross itself on a bridge, which the
  // graph's count allows); with it valid, a count of 1 means it is the only solution.
  if (!puzzle.solution || !verifyFlow(puzzle.pairs, puzzle.solution, puzzle.walls ?? [], grid, squares).solved) return false;
  const graph = flowGraph(grid, squares);
  if (countFlowSquaresSolutions(puzzle.pairs, puzzle.walls ?? [], graph, 2, counts.budget) !== 1) return false;
  if (counts.human && !solveFlowLikeAPerson(puzzle.pairs, puzzle.walls ?? [], grid, graph).solved) return false;
  return true;
}

/** How many bridge layouts are tried at each bridge count before taking one fewer. */
const BRIDGE_TRIES = 48;

/**
 * flowRev 4's deal (PATTERN_DEC14_VARY): the stamped board with its bridges and one-ways, proved. Easy (6 × 6), and any
 * board without its solution (never dealt), stay as they are.
 */
export function addFlowSquares(puzzle: FlowPuzzleData, salt = 0, bridgeTries = BRIDGE_TRIES): FlowPuzzleData {
  const grid = flowGrid(puzzle);
  const counts = flowSquareCounts(grid);
  const solution = puzzle.solution;
  if (!counts || !solution || solution.length !== puzzle.pairs.length) return puzzle;
  const rnd = stream(boardSeed(puzzle) ^ salt);
  // Every line read from its start dot `a`.
  const base: Lines = {
    pairs: puzzle.pairs.map((p) => ({ ...p })),
    paths: solution.map((path, i) => (path[0] === puzzle.pairs[i]!.a ? [...path] : [...path].reverse())),
    bridges: [],
  };
  const build = (lines: Lines): FlowPuzzleData => {
    const oneways = pickOneWays(lines, grid, counts.oneways, rnd);
    const made: FlowPuzzleData = { ...puzzle, pairs: lines.pairs, solution: lines.paths };
    if (lines.bridges.length) made.bridges = [...lines.bridges];
    else delete made.bridges;
    if (oneways.length) made.oneways = oneways;
    else delete made.oneways;
    return made;
  };
  for (let want = counts.bridges; want >= 0; want--) {
    let tries = 0;
    const search = (lines: Lines): FlowPuzzleData | null => {
      if (lines.bridges.length === want) {
        tries++;
        const made = build(lines);
        return flowSquaresProved(made, counts) ? made : null;
      }
      for (const next of bridgeOptions(lines, grid, rnd)) {
        if (tries >= bridgeTries) return null;
        // A line may not cross itself on a bridge: skip a join that would make one.
        if (next.paths.some((path) => new Set(path).size !== path.length)) continue;
        const made = search(next);
        if (made) return made;
      }
      return null;
    };
    const made = search(base);
    if (made) return made;
  }
  // Nothing proved (never seen): the plain board, proved when it was banked.
  return puzzle;
}
