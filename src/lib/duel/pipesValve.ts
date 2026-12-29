/**
 * Pipeline's controlled release (pipesRev 6, 22 Dec 2026, docs/gameplay/games/pipes.md). Shared by phone and server, pure:
 * whole milliseconds since the round began, no clock and no randomness, so the same log gives the same water everywhere.
 *
 * The water stays off until the source is opened. It then takes in one more layer of joined pipes every `layerMs`. A wet
 * pipe can't be turned. Water that reaches an opening nothing answers spills: the valve shuts and the board drains for
 * `drainMs` (the wet pipes stay locked while it does), every pipe keeping its turn. Water with nowhere left to go before
 * every pipe is wet shuts and drains the same way. Water moves before a turn made at the same millisecond.
 * The source is the valve: it is dealt as it lies in the solution and never turns.
 *
 * pipesRev 7 (26 Dec 2026): a board with `autoOpenMs` opens by itself then, if the player hasn't. From then on the water
 * also comes back by itself `restMs` after every drain, so an open end left near the valve buys no dry time, and each
 * spill counts as `spillTurns` turns. A board without them runs exactly as before.
 */
import { inLongRound, roomFor, timeDigits } from "./longRound";
import { pipesDims, rotateMask, tileOpenings, PIPE_BITS, PIPE_E, PIPE_N, PIPE_S, PIPE_W } from "./logic";
import type { PipesPuzzleData, PipeTile } from "./types";

export const PIPES_REV_VALVE = 6;
export const PIPES_REV_AUTO = 7;
/** How far a log may run past the time the server measured (a slow connection or clock). */
export const PIPES_CLOCK_SLACK_MS = 2_000;
/** Most events a log keeps (an answer stays inside the grader's 4,000 characters). */
export const PIPES_EVENT_CAP = 450;

export type PipesEvent = { t: number; k: "open" } | { t: number; k: "reset" } | { t: number; k: "turn"; cell: number; dir: 1 | -1 };

/** The square a side opens on to, or -1 off the board. */
export function pipeStep(cell: number, bit: number, cols: number, rows: number): number {
  const r = Math.floor(cell / cols), c = cell % cols;
  if (bit === PIPE_N) return r > 0 ? cell - cols : -1;
  if (bit === PIPE_S) return r < rows - 1 ? cell + cols : -1;
  if (bit === PIPE_E) return c < cols - 1 ? cell + 1 : -1;
  return bit === PIPE_W && c > 0 ? cell - 1 : -1;
}

/** The quarter turns, the shorter way, that take `now` to `to`. */
export function quarterTurns(now: number, to: number): number {
  for (let t = 0; t < 4; t++) if (rotateMask(now, t) === to) return Math.min(t, 4 - t);
  return 0;
}

/** The fewest quarter turns from the deal to the solution. */
export const pipesValvePar = (tiles: readonly PipeTile[], solution: readonly number[]): number =>
  tiles.reduce((sum, tile, i) => sum + quarterTurns(tileOpenings(tile), (solution[i] ?? 0) & 15), 0);

export interface PipesWater {
  sides: number[];
  /** Each wet pipe and when the water reached it. */
  wet: Map<number, number>;
  water: "off" | "on" | "drain";
  /** When the water next moves on, or the drain ends; while it is off, when it opens by itself (null: only by hand). */
  nextAt: number | null;
  /** The dry pipes it reaches then. */
  front: number[];
  turns: number;
  /** What par counts: the turns, and pipesRev 7's `spillTurns` for each spill. */
  counted: number;
  spills: number;
  /** Where the last spill was, while it drains. */
  spilled: number[];
  /** When the last pipe filled with every opening joined. */
  filledAt: number | null;
  /** When the valve was first opened. */
  openedAt: number | null;
}

/** The board and its water at `until`, from the deal and the log. */
export function runPipes(puzzle: PipesPuzzleData, events: readonly PipesEvent[], until: number): PipesWater {
  const { cols, rows } = pipesDims(puzzle);
  const dealt = puzzle.tiles.map((t) => tileOpenings(t));
  const layer = Math.max(1, puzzle.layerMs ?? 1_000), drain = Math.max(1, puzzle.drainMs ?? 3_000);
  // Practice with no clock (longRound.ts): nothing comes on a timer, so the valve opens by hand only, as on pipesRev 6.
  const auto = inLongRound() ? null : (puzzle.autoOpenMs ?? null);
  // Water that comes back by itself would run for ever: it stops with the clock.
  if (auto !== null) until = Math.min(until, puzzle.timeLimitMs ?? 120_000);
  const s: PipesWater = { sides: [...dealt], wet: new Map(), water: "off", nextAt: auto, front: [], turns: 0, counted: 0, spills: 0, spilled: [], filledAt: null, openedAt: null };
  let edge: number[] = [];
  let resetNext = false;
  /** What the water at the edge meets: the pipes it can enter and the pipes with an opening nothing answers. */
  const ahead = () => {
    const into = new Set<number>(), open = new Set<number>();
    for (const cell of edge) for (const bit of PIPE_BITS) {
      if (!(s.sides[cell]! & bit)) continue;
      const to = pipeStep(cell, bit, cols, rows);
      if (to < 0 || !(s.sides[to]! & rotateMask(bit, 2))) open.add(cell);
      else if (!s.wet.has(to)) into.add(to);
    }
    return { into: [...into], open: [...open] };
  };
  const turnBack = () => {
    s.turns += s.sides.reduce((sum, now, i) => sum + quarterTurns(now, dealt[i]!), 0);
    s.sides = [...dealt];
  };
  const shut = (at: number) => {
    s.water = "drain";
    s.nextAt = at + drain;
    edge = [];
  };
  const letIn = (at: number) => {
    s.water = "on";
    s.openedAt ??= at;
    s.wet.set(puzzle.source, at);
    edge = [puzzle.source];
    s.nextAt = at + layer;
  };
  const move = () => {
    const at = s.nextAt!;
    if (s.water === "off") return letIn(at);
    if (s.water === "drain") {
      s.wet.clear();
      s.spilled = [];
      s.water = "off";
      s.nextAt = auto === null ? null : Math.max(auto, at + (puzzle.restMs ?? 0));
      if (resetNext) turnBack();
      resetNext = false;
      return;
    }
    const { into, open } = ahead();
    if (open.length || !into.length) {
      s.spills++;
      s.spilled = open.length ? open : edge;
      shut(at);
      return;
    }
    for (const cell of into) s.wet.set(cell, at);
    edge = into;
    s.nextAt = at + layer;
    if (s.wet.size === dealt.length && !ahead().open.length) {
      s.filledAt = at;
      s.nextAt = null;
    }
  };
  const run = (to: number) => {
    while (s.nextAt !== null && s.nextAt <= to) move();
  };
  for (const e of events) {
    if (e.t > until) break;
    run(e.t);
    if (s.filledAt !== null) break;
    if (e.k === "open") {
      if (s.water === "off") letIn(e.t);
    } else if (e.k === "reset") {
      if (s.water === "off") turnBack();
      else {
        resetNext = true;
        if (s.water === "on") shut(e.t);
      }
    } else if (e.cell !== puzzle.source && !s.wet.has(e.cell) && s.sides[e.cell] !== undefined) {
      s.sides[e.cell] = rotateMask(s.sides[e.cell]!, e.dir === 1 ? 1 : 3);
      s.turns++;
    }
  }
  run(until);
  s.counted = s.turns + s.spills * (puzzle.spillTurns ?? 0);
  s.front = s.water === "on" && s.filledAt === null ? ahead().into : [];
  return s;
}

/** The pipes joined to the source, and those of them with every opening answered. */
export function sealedPipes(sides: readonly number[], source: number, cols: number, rows: number): { joined: Set<number>; sealed: number } {
  const joined = new Set([source]);
  let sealed = 0;
  for (const cell of joined) {
    let whole = true;
    for (const bit of PIPE_BITS) {
      if (!(sides[cell]! & bit)) continue;
      const to = pipeStep(cell, bit, cols, rows);
      if (to < 0 || !(sides[to]! & rotateMask(bit, 2))) whole = false;
      else joined.add(to);
    }
    if (whole) sealed++;
  }
  return { joined, sealed };
}

/* The answer: the side-sets as they stand (as every stamp before), "~", then each event after the one before it:
   milliseconds in base 36, then "!" opens the valve, "*" resets, "+" or "-" and the tile in base 36 turns it. */
export function encodePipesLog(sides: readonly number[], events: readonly PipesEvent[]): string {
  let last = 0;
  const log = events.slice(0, roomFor(PIPES_EVENT_CAP)).map((e) => {
    const gap = Math.max(0, Math.round(e.t) - last);
    last += gap;
    return `${gap.toString(36)}${e.k === "open" ? "!" : e.k === "reset" ? "*" : `${e.dir === 1 ? "+" : "-"}${e.cell.toString(36)}`}`;
  });
  return `${sides.map((m) => (m & 15).toString(16)).join("")}~${log.join(",")}`;
}

export function decodePipesLog(raw: string, cells: number): PipesEvent[] {
  const at = String(raw ?? "").indexOf("~");
  if (at < 0) return [];
  const out: PipesEvent[] = [];
  let t = 0;
  for (const part of String(raw).slice(at + 1).split(",")) {
    const m = /^([0-9a-z]{1,6})(?:([!*])|([+-])([0-9a-z]{1,2}))$/.exec(part);
    // A gap has five base-36 digits (16 h 47 min) as ever; six in a no-clock round.
    if (!m || m[1]!.length > timeDigits() - 2) continue;
    t += parseInt(m[1]!, 36);
    if (m[2]) out.push({ t, k: m[2] === "!" ? "open" : "reset" });
    else {
      const cell = parseInt(m[4]!, 36);
      if (cell < cells) out.push({ t, k: "turn", cell, dir: m[3] === "+" ? 1 : -1 });
    }
    if (out.length >= roomFor(PIPES_EVENT_CAP)) break;
  }
  return out;
}
