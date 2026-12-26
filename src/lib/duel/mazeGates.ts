/**
 * Labyrinth's rhythm gates (the Attention redesign, `mazeRev 7`, 14 Dec 2026; Joe's signed-off gallery #719, option B):
 * gates on the best route that open and shut on the round clock, the same for everyone. Each gate cell stands open for
 * GATE_OPEN_MS of every GATE_BEAT_MS beat, from its own seeded offset (the gates spread evenly through the beat: a third
 * apart for three), and every gate
 * has a bypass: a corridor round it, 6–8 moves longer than waiting (mazeGates.server.ts carves it). Shared by the phone
 * (which stops the trail at a shut gate) and the server (which cuts a trail at a step into a shut gate).
 *
 * The answer is mazeRev 1's trail, then GATE_TIMES_MARK and the round-clock ms of every step into a gate cell, in
 * order ("tRRD…@4120,9310"). The times are the phone's word, held to the answer's receipt (GATE_TIME_SLACK_MS) and to
 * the order they were made in; a step into a gate with no time, a later time than the receipt, an earlier time than the
 * step before, or a time the gate was shut, ends the trail there, as a wall does.
 */
import { roomFor } from "./longRound";
import { decodeMazeTrail, encodeMazeTrail } from "./depth/labyrinth";
import { mazeKeysOf, mazeKeysWalk } from "./mazeKeys";
import type { MazePuzzleData } from "./types";

/** Labyrinth: the rhythm gates, the bigger Hard and Expert mazes. */
export const MAZE_REV_GATES = 7;
/** One gate's beat: open GATE_OPEN_MS, then shut the rest. */
export const GATE_BEAT_MS = 4_000;
export const GATE_OPEN_MS = 2_200;
/** The leaves start sliding this long before a gate shuts (display only). */
export const GATE_WARN_MS = 300;
/** The answer's gate times follow this mark. */
export const GATE_TIMES_MARK = "@";
/** A gate time may be this much later than the answer's receipt on the round clock (the room's trust slack). */
export const GATE_TIME_SLACK_MS = 1_500;
/** mazeRev 8: a gate time may be this much sooner than the walking pace allows (clock rounding). */
export const GATE_PACE_SLACK_MS = 60;
/** The most gate times read. */
export const GATE_TIMES_MAX = 400;

export interface MazeGate {
  /** The gate's cell, on the best route. */
  cell: number;
  /** Where in its beat the gate is at the round's start (ms into GATE_BEAT_MS; open while under GATE_OPEN_MS). */
  offsetMs: number;
}

/** True for a Labyrinth on mazeRev 7 or later. */
export function usesMazeGates(puzzle: unknown): puzzle is MazePuzzleData & { gates: MazeGate[] } {
  const p = puzzle as { type?: string; mazeRev?: number; gates?: unknown } | null;
  return p?.type === "maze" && typeof p.mazeRev === "number" && p.mazeRev >= MAZE_REV_GATES && Array.isArray(p.gates);
}

export function mazeGatesOf(puzzle: unknown): MazeGate[] {
  return usesMazeGates(puzzle) ? puzzle.gates : [];
}

/** Where the gate is in its beat at round-clock `ms`. */
export function gatePhase(gate: MazeGate, ms: number): number {
  return (((Math.floor(ms) + gate.offsetMs) % GATE_BEAT_MS) + GATE_BEAT_MS) % GATE_BEAT_MS;
}

/** True while the gate stands open at round-clock `ms`. */
export function gateOpenAt(gate: MazeGate, ms: number): boolean {
  return gatePhase(gate, ms) < GATE_OPEN_MS;
}

/** The ms until the gate next changes (opens if shut, shuts if open). */
export function gateMsToChange(gate: MazeGate, ms: number): number {
  const p = gatePhase(gate, ms);
  return p < GATE_OPEN_MS ? GATE_OPEN_MS - p : GATE_BEAT_MS - p;
}

/** The first round-clock ms at or after `ms` when the gate stands open. */
export function gateNextOpen(gate: MazeGate, ms: number): number {
  return gateOpenAt(gate, ms) ? ms : ms + gateMsToChange(gate, ms);
}

/** The answer's trail and gate times. */
export function splitGateTimes(answer: string): { trail: string; times: number[] } {
  const text = String(answer ?? "");
  const at = text.indexOf(GATE_TIMES_MARK);
  if (at < 0) return { trail: text, times: [] };
  const times = text
    .slice(at + 1)
    .split(",")
    .slice(0, roomFor(GATE_TIMES_MAX))
    .map((v) => Number.parseInt(v, 10));
  return { trail: text.slice(0, at), times };
}

export function joinGateTimes(trail: string, times: readonly number[]): string {
  return times.length ? `${trail}${GATE_TIMES_MARK}${times.map((t) => Math.max(0, Math.round(t))).join(",")}` : trail;
}

/**
 * The trail a gated answer stands for: its letters up to the first step into a gate the times don't let through (see
 * the file's note). `latestMs` is the answer's receipt on the round clock. Mazes without gates read `answer` unchanged.
 */
export function gatedTrailAnswer(puzzle: MazePuzzleData, answer: string, latestMs: number, cols: number): string {
  if (!usesMazeGates(puzzle)) return answer;
  const { trail, times } = splitGateTimes(answer);
  const gates = new Map(puzzle.gates.map((g) => [g.cell, g]));
  const prefix = trail.slice(0, 1);
  if (prefix !== "t") return trail;
  let cell = puzzle.start;
  let used = 0;
  let last = 0;
  let out = prefix;
  // mazeRev 8 (attentionPlay/labyrinth.ts): the ball walks one cell each `stepMs`, so a trail is no longer than the
  // clock allows and a gate is never entered before the steps to it could be walked.
  const stepMs = puzzle.play?.stepMs ?? 0;
  let steps = 0;
  for (const ch of trail.slice(1)) {
    steps += 1;
    if (stepMs && steps * stepMs > latestMs + GATE_TIME_SLACK_MS) break;
    const col = cell % cols;
    const next = ch === "U" ? cell - cols : ch === "D" ? cell + cols : ch === "L" && col > 0 ? cell - 1 : ch === "R" && col < cols - 1 ? cell + 1 : -1;
    if (next < 0 || next >= puzzle.cells.length) break;
    const gate = gates.get(next);
    if (gate && next !== cell) {
      const at = times[used];
      if (at === undefined || !Number.isFinite(at) || at < last || at > latestMs + GATE_TIME_SLACK_MS || !gateOpenAt(gate, at)) break;
      if (stepMs && at < steps * stepMs - GATE_PACE_SLACK_MS) break;
      used += 1;
      last = at;
    }
    out += ch;
    cell = next;
  }
  return out;
}

/** Keep only entries on the legal walk. A wall, the trail cap or a completed exit may
 * stop the walk before the last timestamp that passed the clock check. */
export function canonicalGateAnswer(
  puzzle: MazePuzzleData & { gates: MazeGate[] },
  body: string,
  trail: string,
  cols: number,
): string {
  const decoded = decodeMazeTrail(trail, puzzle.start, cols, puzzle.cells.length);
  const walk = mazeKeysWalk(
    puzzle.cells,
    puzzle.start,
    puzzle.exit,
    decoded,
    cols,
    mazeKeysOf(puzzle),
  );
  const gates = new Set(puzzle.gates.map((gate) => gate.cell));
  const entries = walk.slice(1).filter((cell) => gates.has(cell)).length;
  return joinGateTimes(encodeMazeTrail(walk, cols), splitGateTimes(body).times.slice(0, entries));
}
