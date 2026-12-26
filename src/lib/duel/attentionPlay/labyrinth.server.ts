/**
 * Labyrinth `mazeRev 8`'s deal (attentionPlay/labyrinth.ts): a level maze, its gates with a bypass carved round each,
 * the gates' beats chosen so a detour beats the shortest corridor, and par frozen by exact search. Server-only (the
 * deal's seeded randomness).
 */
import type { Level } from "@/lib/levels/levels";
import { mazeCorridorNeighbours, mazeRoute } from "../maze";
import { generateMazeLevel } from "../maze.server";
import { GATE_BEAT_MS, type MazeGate } from "../mazeGates";
import { hangs, openWall } from "../mazeGates.server";
import { mazeKeyTour } from "../mazeKeys";
import { mazeKeysFor } from "../mazeKeys.server";
import { shuffled } from "../random";
import type { MazePuzzleData } from "../types";
import { MAZE_PLAY_LEVELS, MAZE_REV_PLAY, MAZE_STEP_MS, mazeFastest, type MazePlayLevel } from "./labyrinth";

/** The first gate's places in its beat a deal tries (Trial: each a sixteenth of a beat on). */
const BEAT_TRIES = 16;
/** How many sets of keys a maze is tried with before another is carved. */
const KEY_TRIES = 8;

/**
 * The maze with the level's gates on its best route, each with a bypass, or null when there is no room. A bypass is one
 * wall opened between a branch leaving the route before the gate and one leaving it after; the stretches never overlap,
 * so each goes round one gate and none is needed to pass another.
 */
function gatesOn(maze: MazePuzzleData, row: MazePlayLevel): { cells: number[]; at: number[] } | null {
  const { cols, rows } = row;
  const route = maze.solution!;
  const { root, depth } = hangs(maze.cells, route, cols);
  const keep = new Set<number>([maze.start, maze.exit, ...(maze.keys ?? [])]);
  const onTour = maze.keys?.length ? new Set(mazeKeyTour(maze.cells, cols, maze.start, maze.keys, maze.exit)) : null;
  const walls: { i: number; j: number; extra: number; a: number; b: number }[] = [];
  for (let a = 0; a < maze.cells.length; a++) {
    for (const b of [a + 1, a + cols]) {
      if (b >= cols * rows || (b === a + 1 && b % cols === 0) || keep.has(a) || keep.has(b)) continue;
      if (mazeCorridorNeighbours(maze.cells, a, cols).includes(b)) continue;
      const i = Math.min(root[a]!, root[b]!);
      const j = Math.max(root[a]!, root[b]!);
      const extra = depth[a]! + depth[b]! + 1 - (j - i);
      if (i >= 3 && j <= route.length - 4 && j - i >= 2 && extra >= row.bypassMin && extra <= row.bypassMax) walls.push({ i, j, extra, a, b });
    }
  }
  const cells = [...maze.cells];
  const at: number[] = [];
  const used: (typeof walls)[number][] = [];
  for (let g = 0; g < row.gates; g++) {
    const want = Math.round(((g + 1) * (route.length - 1)) / (row.gates + 1));
    let best: { k: number; wall: (typeof walls)[number] } | null = null;
    for (const wall of walls) {
      if (used.some((u) => wall.i <= u.j && u.i <= wall.j)) continue;
      const last = Math.min(wall.j - 1, wall.i + (row.gateNearJunction ?? Number.POSITIVE_INFINITY));
      for (let k = wall.i + 1; k <= last; k++) {
        const c = route[k]!;
        if (keep.has(c) || (onTour && !onTour.has(c))) continue;
        if (!best || Math.abs(k - want) < Math.abs(best.k - want)) best = { k, wall };
      }
    }
    if (!best || Math.abs(best.k - want) > route.length / (2 * (row.gates + 1))) return null;
    openWall(cells, best.wall.a, best.wall.b, cols);
    used.push(best.wall);
    at.push(route[best.k]!);
  }
  // Every key and the exit can be reached with all the gates shut, so no wait is ever forced.
  const seen = new Set([maze.start]);
  for (const c of seen) for (const n of mazeCorridorNeighbours(cells, c, cols)) if (!at.includes(n)) seen.add(n);
  return [maze.exit, ...(maze.keys ?? [])].every((c) => seen.has(c)) ? { cells, at } : null;
}

/** Every order to fetch the keys in, as steps on the board (gates open), fewest first. */
export function mazeOrderSteps(p: Pick<MazePuzzleData, "cells" | "start" | "exit">, keys: readonly number[], cols: number): number[] {
  const far = new Map([p.start, ...keys].map((c) => {
    const d = new Int32Array(p.cells.length).fill(-1);
    d[c] = 0;
    const queue = [c];
    for (let q = 0; q < queue.length; q++) for (const n of mazeCorridorNeighbours(p.cells, queue[q]!, cols)) if (d[n]! < 0) (d[n] = d[queue[q]!]! + 1), queue.push(n);
    return [c, d] as const;
  }));
  const out: number[] = [];
  const walk = (here: number, left: readonly number[], steps: number) => {
    if (!left.length) out.push(steps + far.get(here)![p.exit]!);
    for (const k of left) walk(k, left.filter((x) => x !== k), steps + far.get(here)![k]!);
  };
  walk(p.start, keys, 0);
  return out.sort((a, b) => a - b);
}

export function dealMazePlay(p: MazePuzzleData, level: Level): MazePuzzleData {
  const row = MAZE_PLAY_LEVELS[level];
  const { gates: _gates, keys: _keys, stars: _stars, par: _par, timeLimitMs: _limit, ...rest } = p;
  const { keys: count = 0, tourMin = 0, tourMax = 0, keysByQuarter = false } = row;
  for (let attempt = 0; attempt < 2_000; attempt++) {
    const bare = generateMazeLevel(row);
    for (let tries = 0; tries < (count ? KEY_TRIES : 1); tries++) {
      const found = count ? mazeKeysFor(bare, { ...row, keys: count, tourMin, tourMax, keysByQuarter }) : null;
      if (count && !found) break;
      const maze: MazePuzzleData = found ? { ...bare, keys: found.keys } : bare;
      const placed = gatesOn(maze, row);
      if (!placed) continue;
      const { cells, at } = placed;
      if (row.rivalOrderShare !== undefined) {
        const orders = mazeOrderSteps({ ...maze, cells }, maze.keys!, row.cols);
        if (orders[1]! > orders[0]! * (1 + row.rivalOrderShare)) continue;
      }
      const board = {
        ...rest,
        mazeRev: MAZE_REV_PLAY,
        cells,
        start: maze.start,
        exit: maze.exit,
        solution: mazeRoute(cells, maze.start, maze.exit, row.cols),
        cols: row.cols,
        rows: row.rows,
        ...(maze.keys ? { keys: maze.keys } : {}),
      };
      for (const b of shuffled(Array.from({ length: BEAT_TRIES }, (_, i) => i))) {
        const gates: MazeGate[] = at.map((cell, g) => ({
          cell,
          offsetMs: Math.round((b * GATE_BEAT_MS) / BEAT_TRIES + (row.timing === "alternate" ? (g % 2) * (GATE_BEAT_MS / 2) : (g * GATE_BEAT_MS) / at.length)) % GATE_BEAT_MS,
        }));
        const fast = mazeFastest({ ...board, gates });
        if (!fast || (row.linkedMs && (fast.steps === fast.shortestSteps || fast.shortestFinishMs - fast.finishMs < row.linkedMs))) continue;
        return {
          ...board,
          gates,
          par: fast.steps,
          timeLimitMs: row.timeLimitMs,
          play: { stepMs: MAZE_STEP_MS, fullByS: row.fullByS, parZeroAt: row.parZeroAt },
        };
      }
    }
  }
  throw new Error("Maze generator could not place the level's timed gates");
}
