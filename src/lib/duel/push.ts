/**
 * Push rules. One step function used by the phone (to move the pusher live)
 * and by the server (to replay the moves a phone sends). No layouts and no
 * solutions live here.
 */

import { PUSH_COLS as N, type SlideDir } from "./types";

export const PUSH_DIRS: SlideDir[] = ["U", "D", "L", "R"];

export function pushStep(cell: number, dir: SlideDir): number | null {
  const row = Math.floor(cell / N);
  const col = cell % N;
  if (dir === "U") return row > 0 ? cell - N : null;
  if (dir === "D") return row < N - 1 ? cell + N : null;
  if (dir === "L") return col > 0 ? cell - 1 : null;
  return col < N - 1 ? cell + 1 : null;
}

export function decodePushMoves(raw: string): SlideDir[] {
  return String(raw ?? "")
    .toUpperCase()
    .split("")
    .filter((char): char is SlideDir => (PUSH_DIRS as string[]).includes(char))
    .slice(0, 400);
}

export function encodePushMoves(moves: SlideDir[]): string {
  return moves.join("");
}

export interface PushState {
  pusher: number;
  crates: number[];
}

/**
 * One step of the pusher. Walking into a crate pushes it when the cell beyond
 * is free — never into a wall and never into a second crate.
 */
export function movePusher(
  state: PushState,
  dir: SlideDir,
  walls: Set<number>,
): { state: PushState; moved: boolean; pushed: boolean } {
  const ahead = pushStep(state.pusher, dir);
  if (ahead === null || walls.has(ahead)) return { state, moved: false, pushed: false };

  const crateIndex = state.crates.indexOf(ahead);
  if (crateIndex === -1) {
    return { state: { pusher: ahead, crates: state.crates }, moved: true, pushed: false };
  }

  const beyond = pushStep(ahead, dir);
  if (beyond === null || walls.has(beyond) || state.crates.includes(beyond)) {
    return { state, moved: false, pushed: false };
  }
  const crates = [...state.crates];
  crates[crateIndex] = beyond;
  return { state: { pusher: ahead, crates }, moved: true, pushed: true };
}

export interface PushReplay {
  state: PushState;
  /** Steps that actually moved the pusher. */
  moves: number;
  pushes: number;
  cratesOnTargets: number;
  solved: boolean;
}

export function cratesOnTargets(crates: number[], targets: number[]): number {
  return crates.filter((crate) => targets.includes(crate)).length;
}

/** Replays a move list on the stored layout. Illegal steps are simply ignored. */
export function replayPush(
  walls: number[],
  targets: number[],
  pusher: number,
  crates: number[],
  moves: SlideDir[],
): PushReplay {
  const blocked = new Set(walls);
  let state: PushState = { pusher, crates: [...crates] };
  let count = 0;
  let pushes = 0;

  for (const dir of moves) {
    const result = movePusher(state, dir, blocked);
    if (!result.moved) continue;
    state = result.state;
    count += 1;
    if (result.pushed) pushes += 1;
    if (cratesOnTargets(state.crates, targets) === targets.length) break;
  }

  const on = cratesOnTargets(state.crates, targets);
  return {
    state,
    moves: count,
    pushes,
    cratesOnTargets: on,
    solved: on === targets.length,
  };
}

/** One stored push: which crate cell moved, and in which direction. */
export interface PushMove {
  cell: number;
  dir: SlideDir;
}

export function decodePushSolution(raw: string): PushMove[] {
  return String(raw ?? "")
    .split(",")
    .map((part) => {
      const [cell, dir] = part.split(":");
      return { cell: Number.parseInt(cell ?? "", 10), dir: (dir ?? "") as SlideDir };
    })
    .filter((move) => Number.isInteger(move.cell) && (PUSH_DIRS as string[]).includes(move.dir));
}

export function encodePushSolution(moves: PushMove[]): string {
  return moves.map((move) => `${move.cell}:${move.dir}`).join(",");
}

/** Crate positions after each stored push, for the reveal playback. */
export function pushSolutionFrames(crates: number[], solution: PushMove[]): number[][] {
  const frames: number[][] = [[...crates]];
  let current = [...crates];
  for (const move of solution) {
    const index = current.indexOf(move.cell);
    const to = pushStep(move.cell, move.dir);
    if (index === -1 || to === null) continue;
    current = [...current];
    current[index] = to;
    frames.push(current);
  }
  return frames;
}

/* ------------------------------------------------------------------ pushRev 4: Undo costs a move */

/**
 * The Pattern redesign (14 Dec 2026, patternDec14.ts, gallery #720 option A): on pushRev 4 the phone's answer is a log
 * of its steps and Undos (`Z`), in order. An Undo still puts the board back one step, but it counts as a move: the
 * figure, the par bonus and the waste are worked out on `counted` = the pushes left on the board + the Undos. Reset
 * clears the log (as before). Older stamps never read a `Z` (decodePushMoves drops it), so they replay as before.
 */
export const PUSH_UNDO = "Z";
export type PushLogStep = SlideDir | typeof PUSH_UNDO;
/** The log's cap (each Undo is an entry, so twice the move list's 400). */
export const PUSH_LOG_MAX = 800;

export function decodePushLog(raw: string): PushLogStep[] {
  return String(raw ?? "")
    .toUpperCase()
    .split("")
    .filter((char): char is PushLogStep => char === PUSH_UNDO || (PUSH_DIRS as string[]).includes(char))
    .slice(0, PUSH_LOG_MAX);
}

export function encodePushLog(log: readonly PushLogStep[]): string {
  return log.join("");
}

export interface PushLogReplay extends PushReplay {
  /** Undos that put a step back (an Undo with nothing to undo is ignored). */
  undos: number;
  /** What the figure, par and waste count: the pushes left on the board + the Undos. */
  counted: number;
  /** The steps left on the board, in order (the move list an Undo-free player would have sent). */
  kept: SlideDir[];
}

/** Replays a pushRev 4 log on the stored layout. Illegal steps are ignored; the log stops at the solve. */
export function replayPushLog(
  walls: number[],
  targets: number[],
  pusher: number,
  crates: number[],
  log: readonly PushLogStep[],
): PushLogReplay {
  const blocked = new Set(walls);
  const history: { state: PushState; dir: SlideDir | null; pushed: boolean }[] = [{ state: { pusher, crates: [...crates] }, dir: null, pushed: false }];
  let undos = 0;
  for (const step of log) {
    if (step === PUSH_UNDO) {
      if (history.length > 1) {
        history.pop();
        undos += 1;
      }
      continue;
    }
    const top = history[history.length - 1]!;
    const result = movePusher(top.state, step, blocked);
    if (!result.moved) continue;
    history.push({ state: result.state, dir: step, pushed: result.pushed });
    if (cratesOnTargets(result.state.crates, targets) === targets.length) break;
  }
  const state = history[history.length - 1]!.state;
  const kept = history.slice(1).map((h) => h.dir!) as SlideDir[];
  const pushes = history.filter((h) => h.pushed).length;
  const on = cratesOnTargets(state.crates, targets);
  return { state, moves: kept.length, pushes, cratesOnTargets: on, solved: on === targets.length, undos, counted: pushes + undos, kept };
}
