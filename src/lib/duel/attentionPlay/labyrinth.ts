/**
 * Labyrinth `mazeRev 8` (docs/gameplay/games/maze.md): reach the exit with every key, and decide at each rhythm gate
 * whether waiting beats its bypass. The gates keep mazeRev 7's beat and answer (mazeGates.ts); what is new:
 *
 *   - the ball walks one cell each `stepMs` whatever moves it (finger, joystick or arrows), so a route has one honest
 *     walking time. The server holds a trail to that pace;
 *   - every gate has a bypass (so no wait is ever forced), and the gates are timed together: on Normal, Hard and Expert
 *     a detour catches a later opening that the shortest corridor misses;
 *   - par is frozen with the deal: the fewest steps among the routes with the fastest finish (`mazeFastest`), waits,
 *     gates, keys and walking pace included. Steps back count, standing still never does;
 *   - unfinished: 130 × how much of the least legal walk left (missing keys included) has been walked off.
 *
 * Shared by phone and server, pure, integer ms.
 */
import type { Level } from "@/lib/levels/levels";
import { MAZE_LEVELS_GATES, type MazeLevel } from "@/lib/levels/attentionLevels.data";
import { mazeColsOf, mazeCorridorNeighbours } from "../maze";
import { GATE_BEAT_MS, GATE_OPEN_MS, gatePhase, mazeGatesOf, type MazeGate } from "../mazeGates";
import { mazeKeysOf } from "../mazeKeys";
import { puzzleScoreList } from "../scoreList";
import type { MazePuzzleData } from "../types";

export const MAZE_REV_PLAY = 8;

/** What a stored round is played and graded on. */
export interface MazePlayRules {
  /** One cell's walk, the same on every control. */
  stepMs: number;
  /** Speed is full when out by this many seconds. */
  fullByS: number;
  /** The step points fall to nothing at this many times par. */
  parZeroAt: number;
}

export interface MazePlayLevel extends MazeLevel {
  gates: number;
  /** How many more steps a gate's bypass takes than the corridor through it. */
  bypassMin: number;
  bypassMax: number;
  /** The gate stands at most this many cells past the junction its bypass leaves from (Easy's obvious bypass). */
  gateNearJunction?: number;
  /** Each gate's place in the beat after the first one's: neighbours half a beat apart, or spread evenly. */
  timing: "alternate" | "spread";
  /** A detour must beat the shortest corridor by at least this long (0: not asked for). */
  linkedMs: number;
  /** Expert: a second order to fetch the keys in is within this share of the best one's steps. */
  rivalOrderShare?: number;
}

/**
 * Agreed: one gate on Easy, two keys and 100 s on Hard, four keys in different quarters and 120 s on Expert, 60 s on
 * Normal. Trial: everything else here (boards and full-speed times are mazeRev 7's).
 */
export const MAZE_PLAY_LEVELS: Readonly<Record<Level, MazePlayLevel>> = {
  easy: { ...MAZE_LEVELS_GATES.easy, gates: 1, bypassMin: 4, bypassMax: 8, gateNearJunction: 3, timing: "alternate", linkedMs: 0 },
  normal: { ...MAZE_LEVELS_GATES.normal, fullByS: 34, gates: 3, bypassMin: 4, bypassMax: 8, timing: "alternate", linkedMs: 400 },
  hard: { ...MAZE_LEVELS_GATES.hard, gates: 3, bypassMin: 4, bypassMax: 8, timing: "spread", linkedMs: 400 },
  expert: { ...MAZE_LEVELS_GATES.expert, gates: 4, bypassMin: 4, bypassMax: 8, timing: "spread", linkedMs: 400, rivalOrderShare: 0.12 },
};

/** Trial: the ball's walk, 8 cells a second on every control. */
export const MAZE_STEP_MS = 125;
/** Par never asks for a gate in the last part of its opening: a person can't rely on it. */
export const MAZE_GATE_MARGIN_MS = 250;

export const MAZE_PLAY_STD = { speed: 30, steps: 20, share: 130 } as const;

/** The stored rules of a mazeRev 8 round, or null for every older stamp. */
export function mazePlay(p: unknown): MazePlayRules | null {
  const s = p as Partial<MazePuzzleData> | null | undefined;
  return s && s.type === "maze" && (s.mazeRev ?? 0) >= MAZE_REV_PLAY && s.play ? s.play : null;
}

type Board = Pick<MazePuzzleData, "type" | "cells" | "start" | "exit" | "cols" | "keys" | "gates" | "mazeRev">;

/** When a ball at a gate's mouth at `ms` is let in: at once if the gate is open for at least `margin` more, else at its next opening. */
function letIn(gate: MazeGate, ms: number, margin: number): number {
  const phase = gatePhase(gate, ms);
  return phase < GATE_OPEN_MS - margin ? ms : ms + GATE_BEAT_MS - phase;
}

export interface MazeFastest {
  /** The fastest finish of any route, ms from the start. */
  finishMs: number;
  /** The fewest steps of the routes that finish then: the par. */
  steps: number;
  /** That route's cells, the start first. */
  route: number[];
  /** The fewest steps of any route, and the soonest a route that short can finish (waits included). */
  shortestSteps: number;
  shortestFinishMs: number;
}

/**
 * The fastest way out by exact search over (cell, keys held): for every number of steps, the earliest each state can be
 * reached, waiting at gates included. A state is taken further only when more steps reach it sooner, so no route that is
 * faster or shorter is missed. `stepMs` and `margin` default to the round's own pace and the human margin.
 */
export function mazeFastest(p: Board, stepMs = MAZE_STEP_MS, margin = MAZE_GATE_MARGIN_MS): MazeFastest | null {
  const cols = mazeColsOf(p);
  const n = p.cells.length;
  const keyAt = new Map(mazeKeysOf(p).map((c, i) => [c, 1 << i]));
  const full = (1 << keyAt.size) - 1;
  const gates = new Map(mazeGatesOf(p).map((g) => [g.cell, g]));
  const near = p.cells.map((_, c) => mazeCorridorNeighbours(p.cells, c, cols));
  const soonest = new Float64Array(n * (full + 1)).fill(Number.POSITIVE_INFINITY);
  // Every improvement kept, so the route can be read back: [state, arrival, the improvement it came from].
  const at: number[] = [p.start + n * (keyAt.get(p.start) ?? 0)];
  const when: number[] = [0];
  const from: number[] = [-1];
  soonest[at[0]!] = 0;
  const goal = p.exit + n * full;
  let front = [0];
  let best: { node: number; steps: number } | null = null;
  let shortest: { steps: number; ms: number } | null = null;
  for (let steps = 1; front.length; steps++) {
    const next = new Map<number, number>();
    for (const node of front) {
      const t = when[node]!;
      if (best && t + stepMs >= when[best.node]!) continue;
      const cell = at[node]! % n;
      const mask = (at[node]! - cell) / n;
      for (const to of near[cell]!) {
        const gate = gates.get(to);
        const arrive = gate ? letIn(gate, t + stepMs, margin) : t + stepMs;
        const state = to + n * (mask | (keyAt.get(to) ?? 0));
        if (arrive >= soonest[state]!) continue;
        soonest[state] = arrive;
        const had = next.get(state);
        if (had !== undefined) {
          when[had] = arrive;
          from[had] = node;
        } else {
          next.set(state, at.length);
          at.push(state);
          when.push(arrive);
          from.push(node);
        }
      }
    }
    const done = next.get(goal);
    if (done !== undefined) {
      shortest ??= { steps, ms: when[done]! };
      best = { node: done, steps };
      next.delete(goal);
    }
    front = [...next.values()];
  }
  if (!best || !shortest) return null;
  const route: number[] = [];
  for (let node = best.node; node >= 0; node = from[node]!) route.push(at[node]! % n);
  return { finishMs: when[best.node]!, steps: best.steps, route: route.reverse(), shortestSteps: shortest.steps, shortestFinishMs: shortest.ms };
}

/** The fewest legal steps still to walk from `cell` with these keys taken: through every key left, to the exit. */
export function mazeStepsLeft(p: Board, cell: number, taken: ReadonlySet<number>): number {
  const cols = mazeColsOf(p);
  const n = p.cells.length;
  const keyAt = new Map(mazeKeysOf(p).filter((k) => !taken.has(k)).map((c, i) => [c, 1 << i]));
  const full = (1 << keyAt.size) - 1;
  const seen = new Uint8Array(n * (full + 1));
  let front = [cell + n * (keyAt.get(cell) ?? 0)];
  seen[front[0]!] = 1;
  const goal = p.exit + n * full;
  for (let steps = 0; front.length; steps++) {
    const next: number[] = [];
    for (const state of front) {
      if (state === goal) return steps;
      const c = state % n;
      const mask = (state - c) / n;
      for (const to of mazeCorridorNeighbours(p.cells, c, cols)) {
        const s = to + n * (mask | (keyAt.get(to) ?? 0));
        if (!seen[s]) (seen[s] = 1), next.push(s);
      }
    }
    front = next;
  }
  return 0;
}

const secs = (ms: number) => `${ms / 1000} s`;

/** The help at a level; `total` is the caller's (the shared texts fill their own mark in). */
export function mazePlayHelp(level: Level, total: number, levelsLine: boolean) {
  const row = MAZE_PLAY_LEVELS[level];
  const keys = "keys" in row ? (row.keys ?? 0) : 0;
  return {
    goal: keys ? `Collect ${keys === 2 ? "both" : `all ${keys}`} keys, then lead the marble to the flag.` : "Lead the marble through the maze to the flag.",
    how: [
      { action: "Drag along the path and the marble follows.", detail: "Let go to stop; the clock runs on." },
      { action: "Gates", detail: `open for ${secs(GATE_OPEN_MS)}, then shut for ${secs(GATE_BEAT_MS - GATE_OPEN_MS)}. Wait, or take the longer way round.` },
      { action: "The ring on a gate’s post", detail: "runs down to its next change, open or shut.", helpOnly: true },
      { action: "Hold your finger past a shut gate", detail: "and the marble goes in as soon as it opens.", helpOnly: true },
      { action: "A gate", detail: "only stops you going in. It never traps you once you are through.", helpOnly: true },
      { action: "Steps", detail: "count both ways, steps back too. Waiting costs time, never steps.", helpOnly: true },
      { action: "All the step points:", detail: "use no more steps than the fastest way out (par). It is the same for everyone.", helpOnly: true },
      { action: "On a computer,", detail: "hold the arrows or WASD. The marble moves at the same speed as with a finger.", helpOnly: true },
      ...(levelsLine
        ? [{ action: "Levels:", detail: `Easy one gate; Hard ${MAZE_PLAY_LEVELS.hard.keys} keys, ${secs(MAZE_PLAY_LEVELS.hard.timeLimitMs)}; Expert ${MAZE_PLAY_LEVELS.expert.keys} keys in different corners, ${secs(MAZE_PLAY_LEVELS.expert.timeLimitMs)}.`, helpOnly: true }]
        : []),
    ],
    score: puzzleScoreList({
      finish: keys ? "reach the flag with every key" : "reach the flag",
      speed: { max: MAZE_PLAY_STD.speed, fullByS: row.fullByS },
      bonuses: [{ label: "Steps", how: "all of it with no more steps than the fastest way out", max: MAZE_PLAY_STD.steps }],
      unfinished: "how much of the way you have covered, keys included",
      total,
    }),
  };
}

export const MAZE_PLAY_INTRO = "Reach the flag; bonuses for speed and for few steps. Up to {max}.";
