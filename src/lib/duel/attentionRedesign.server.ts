/**
 * The Attention redesign's deal (attentionRedesign.ts), the parts that need the server's generators: Labyrinth
 * `mazeRev 7` puts its rhythm gates (mazeGates.ts) on a Normal maze, building a fresh Normal maze if the one dealt has
 * no room for them, and (attentionLevels.server.ts) on every level maze; Double Take `spotRev 5` paints its two pictures
 * (doubleTakePainted.server.ts). Server-only.
 */
import { dealPinned } from "./dealEra";
import { dealAttentionRedesign } from "./attentionRedesign";
import { MAZE_REV_D3 } from "./d3Attention";
import { generateMazeDepth } from "./maze.server";
import { MAZE_REV_GATES, type MazeGate } from "./mazeGates";
import { GATE_COUNTS, withMazeGates } from "./mazeGates.server";
import { parOfParMoves } from "./parMoves";
import type { MazePuzzleData, PuzzleData, SpotPuzzleData } from "./types";
import { SPOT_REV_NEXT } from "./attentionOverhaul";
import { dealPaintedSpot } from "./doubleTakePainted.server";
import { spotPerPicture } from "./attentionLevels";

/** A Normal Labyrinth one stamp up, with its gates (the same board when it has room for them). */
function gatedNormalMaze(p: MazePuzzleData): MazePuzzleData {
  for (let attempt = 0; attempt < 400; attempt++) {
    const base: MazePuzzleData = attempt === 0 ? p : (() => {
      const { stars: _stars, ...fresh } = generateMazeDepth(p.mazeRev);
      return { ...p, cells: fresh.cells, start: fresh.start, exit: fresh.exit, solution: fresh.solution!, cols: fresh.cols!, rows: fresh.rows! };
    })();
    const gated = withMazeGates(base, GATE_COUNTS.normal);
    if (gated) return { ...gated, mazeRev: MAZE_REV_GATES, ...(typeof p.par === "number" ? { par: parOfParMoves(gated) } : {}) };
  }
  throw new Error("Maze generator could not place the gates");
}

/** The level deal's maze with its gates (attentionLevels.server.ts builds the board; null when it has no room). */
export function gateLevelMaze<T extends MazePuzzleData>(maze: T, count: number): (T & { gates: MazeGate[] }) | null {
  return withMazeGates(maze, count);
}

export function dealAttentionRedesignServer<T extends PuzzleData>(puzzle: T): T {
  const shared = dealAttentionRedesign(puzzle);
  if (dealPinned("preAttentionRedesign")) return shared;
  if (shared.type === "maze" && (shared as MazePuzzleData).mazeRev === MAZE_REV_D3) return gatedNormalMaze(shared as MazePuzzleData) as unknown as T;
  // Double Take spotRev 5: two painted scenes in place of the shape grids (the level deal paints its own).
  if (shared.type === "spotdiff" && (shared as SpotPuzzleData).spotRev === SPOT_REV_NEXT) {
    const s = shared as SpotPuzzleData;
    return dealPaintedSpot(s, { perPicture: spotPerPicture(s), hidden: !!s.bonus, lean: "any", mirror: false }) as unknown as T;
  }
  return shared;
}
