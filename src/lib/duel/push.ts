/**
 * Push rules. One step function used by the phone (to move the pusher live)
 * and by the server (to replay the moves a phone sends). No layouts and no
 * solutions live here.
 */

import { roomFor } from "./longRound";
import { PATTERN_ACTION_LIMIT } from "./patternTiming";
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
    .slice(0, roomFor(400));
}

export function encodePushMoves(moves: SlideDir[]): string {
  return moves.join("");
}

export interface PushState {
  pusher: number;
  crates: number[];
}

/* ------------------------------------------------------------------ pushRev 5 (22 Dec 2026): plates and shutters */

/** A shutter and its plate: open floor while a crate (`gold`: the gold crate only) stands on the plate, else a wall. */
export interface PushGate {
  cell: number;
  plate: number;
  gold?: true;
}
/** A warehouse's shutters and which crate is gold. */
export interface PushGates {
  gates: readonly PushGate[];
  gold: number;
}
/** A stored puzzle's shutters, or undefined when it has none (every stamp before 5). */
export function pushShutters(p: { gates?: readonly PushGate[]; goldCrate?: number }): PushGates | undefined {
  return p.gates?.length ? { gates: p.gates, gold: p.goldCrate ?? -1 } : undefined;
}
export const gateOpen = (g: PushGate, crates: readonly number[], gold: number): boolean => (g.gold ? crates[gold] === g.plate : crates.includes(g.plate));

/**
 * One step of the pusher. Walking into a crate pushes it when the cell beyond
 * is free — never into a wall and never into a second crate.
 */
export function movePusher(
  state: PushState,
  dir: SlideDir,
  walls: Set<number>,
  shutters?: PushGates,
): { state: PushState; moved: boolean; pushed: boolean; heldBy?: "worker" | number } {
  if (shutters) walls = new Set([...walls, ...shutters.gates.filter((g) => !gateOpen(g, state.crates, shutters.gold)).map((g) => g.cell)]);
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
  // A push that would close a shutter on the worker or a crate is refused; `heldBy` is what stands in it.
  for (const g of shutters?.gates ?? []) {
    if (gateOpen(g, crates, shutters!.gold)) continue;
    const held = crates.indexOf(g.cell);
    if (held >= 0 || g.cell === ahead) return { state, moved: false, pushed: false, heldBy: held >= 0 ? held : "worker" };
  }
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
 * figure, the par bonus and the waste are worked out on `counted` = the pushes left on the board + the Undos + the
 * pushes Reset took off the board. Reset is logged too (`X`, round 2, 14 Dec 2026): it puts the board back to the deal
 * but keeps the count, so Undo's cost can't be dodged by a Reset; the server counts the moves made before it from the
 * log, never from the phone. Older stamps never read a `Z` or an `X` (decodePushMoves drops both), so they replay as
 * before.
 */
export const PUSH_UNDO = "Z";
/** pushRev 4: Reset, logged; the board goes back to the deal and the count stays. */
export const PUSH_RESET = "X";
export type PushLogStep = SlideDir | typeof PUSH_UNDO | typeof PUSH_RESET;
/** The log's cap (each Undo is an entry, so twice the move list's 400). */
export const PUSH_LOG_MAX = 800;

export function decodePushLog(raw: string, timingRev?: number): PushLogStep[] {
  return String(raw ?? "")
    .toUpperCase()
    .split("")
    .filter((char): char is PushLogStep => char === PUSH_UNDO || char === PUSH_RESET || (PUSH_DIRS as string[]).includes(char))
    .slice(0, roomFor(timingRev === 1 ? PATTERN_ACTION_LIMIT : PUSH_LOG_MAX));
}

export function encodePushLog(log: readonly PushLogStep[]): string {
  return log.join("");
}

export interface PushLogReplay extends PushReplay {
  /** Undos that put a step back (an Undo with nothing to undo is ignored). */
  undos: number;
  /** Resets that took the board back to the deal (a Reset with nothing on the board is ignored). */
  resets: number;
  /** The pushes Reset took off the board; they still count. */
  banked: number;
  /** What the figure, par and waste count: the pushes left on the board + the Undos + `banked`. */
  counted: number;
  /** The steps left on the board, in order (the move list an Undo-free player would have sent). */
  kept: SlideDir[];
}

/**
 * Replays a pushRev 4 log on the stored layout. Illegal steps are ignored; the log stops at the solve.
 * `undoPushes` (pushRev 6, 26 Dec 2026): an Undo takes back the last push with the walking after it, for the same one
 * move; with no push on the board it does nothing (walking is free, and any walk can be walked back).
 */
export function replayPushLog(
  walls: number[],
  targets: number[],
  pusher: number,
  crates: number[],
  log: readonly PushLogStep[],
  shutters?: PushGates,
  undoPushes = false,
): PushLogReplay {
  const blocked = new Set(walls);
  const history: { state: PushState; dir: SlideDir | null; pushed: boolean }[] = [{ state: { pusher, crates: [...crates] }, dir: null, pushed: false }];
  let undos = 0;
  let resets = 0;
  let banked = 0;
  for (const step of log) {
    if (step === PUSH_RESET) {
      if (history.length > 1) {
        banked += history.filter((h) => h.pushed).length;
        history.length = 1;
        resets += 1;
      }
      continue;
    }
    if (step === PUSH_UNDO) {
      if (undoPushes) {
        const last = history.map((h) => h.pushed).lastIndexOf(true);
        if (last < 0) continue;
        history.length = last;
        undos += 1;
      } else if (history.length > 1) {
        history.pop();
        undos += 1;
      }
      continue;
    }
    const top = history[history.length - 1]!;
    const result = movePusher(top.state, step, blocked, shutters);
    if (!result.moved) continue;
    history.push({ state: result.state, dir: step, pushed: result.pushed });
    if (cratesOnTargets(result.state.crates, targets) === targets.length) break;
  }
  const state = history[history.length - 1]!.state;
  const kept = history.slice(1).map((h) => h.dir!) as SlideDir[];
  const pushes = history.filter((h) => h.pushed).length;
  const on = cratesOnTargets(state.crates, targets);
  return { state, moves: kept.length, pushes, cratesOnTargets: on, solved: on === targets.length, undos, resets, banked, counted: pushes + undos + banked, kept };
}

/**
 * pushRev 6: the shortest way to an empty square without a push, as steps (none when the worker stands on it), or null
 * when a wall, a crate or a shut shutter is in every way. The phone logs these steps like any others, so the server
 * replays a tapped walk exactly as it replays a swiped one.
 */
export function walkRoute(state: PushState, goal: number, walls: Iterable<number>, shutters?: PushGates): SlideDir[] | null {
  const blocked = new Set([...walls, ...state.crates, ...(shutters?.gates ?? []).filter((g) => !gateOpen(g, state.crates, shutters!.gold)).map((g) => g.cell)]);
  if (blocked.has(goal)) return null;
  const from = new Map<number, [number, SlideDir] | null>([[state.pusher, null]]);
  const queue = [state.pusher];
  for (let at = 0; at < queue.length && !from.has(goal); at++)
    for (const dir of PUSH_DIRS) {
      const next = pushStep(queue[at]!, dir);
      if (next === null || blocked.has(next) || from.has(next)) continue;
      from.set(next, [queue[at]!, dir]);
      queue.push(next);
    }
  if (!from.has(goal)) return null;
  const route: SlideDir[] = [];
  for (let step = from.get(goal); step; step = from.get(step[0])) route.unshift(step[1]);
  return route;
}

/**
 * The stored pushes walked out step by step on the layout (a shortest walk to the square behind each crate, then the
 * push), for pictures of the solved board (round 2, 14 Dec 2026: the win drawn on the board it wins). Display only;
 * deterministic. Stops early if a stored push can't be reached (the steps so far are kept).
 */
export function walkPushSolution(walls: number[], pusher: number, crates: number[], solution: PushMove[], shutters?: PushGates): SlideDir[] {
  let blocked = new Set(walls);
  let state: PushState = { pusher, crates: [...crates] };
  const out: SlideDir[] = [];
  const back: Partial<Record<SlideDir, SlideDir>> = { U: "D", D: "U", L: "R", R: "L" };
  for (const move of solution) {
    if (shutters) blocked = new Set([...walls, ...shutters.gates.filter((g) => !gateOpen(g, state.crates, shutters.gold)).map((g) => g.cell)]);
    const goal = pushStep(move.cell, back[move.dir]!);
    if (goal === null || blocked.has(goal)) break;
    const prev = new Map<number, [number, SlideDir | null]>([[state.pusher, [-1, null]]]);
    const queue = [state.pusher];
    while (queue.length && !prev.has(goal)) {
      const cell = queue.shift()!;
      for (const dir of PUSH_DIRS) {
        const next = pushStep(cell, dir);
        if (next === null || blocked.has(next) || state.crates.includes(next) || prev.has(next)) continue;
        prev.set(next, [cell, dir]);
        queue.push(next);
      }
    }
    if (!prev.has(goal)) break;
    const path: SlideDir[] = [];
    for (let cell = goal; prev.get(cell)![0] !== -1; cell = prev.get(cell)![0]) path.unshift(prev.get(cell)![1]!);
    for (const dir of [...path, move.dir]) {
      const result = movePusher(state, dir, new Set(walls), shutters);
      if (!result.moved) return out;
      state = result.state;
      out.push(dir);
    }
  }
  return out;
}
