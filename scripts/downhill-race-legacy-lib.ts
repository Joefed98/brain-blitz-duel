/**
 * What downhill-race-legacy-record writes and downhill-race-legacy-check replays: a stored Downhill round on one of the four stamps dealt
 * before the race (downhillRev 5, 31 Dec 2026), or on the race as first built (downhill-steps-legacy-check), its input log, all the server's own grading gave it, and hashes of its dealt course, of
 * every tick on the way down and of the final state.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { downhillChecksum, downhillGameFor } from "../src/lib/arcade/downhill";
import { checkInputEvents, decodeInputEvents } from "../src/lib/arcade/engine";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { parseRun } from "../src/lib/replay/steppers";
import { stateHash } from "./comebacks-legacy-hash";

export const LEGACY_REVS = [1, 2, 3, 4] as const;
/** Runs a stamp at a level: six scripted by a seed, two flawless. */
export const RUNS_A_LEVEL = 8;

export interface LegacyRun {
  rev: number;
  level: string;
  label: string;
  puzzle: PuzzleData;
  answer: string;
  score: number;
  /** The whole grade, parts and details (without the replay's own timing), hashed. */
  grade: string;
  tick: number;
  course: string;
  way: string;
  end: string;
}

export function legacyOutcome(puzzle: PuzzleData, answer: string): Omit<LegacyRun, "rev" | "level" | "label" | "puzzle" | "answer"> {
  const log = console.error;
  console.error = () => {}; // the scripted logs carry no checkpoints, so the replay notes a desync on every one
  const graded = gradeAnswer(puzzle, answer, 0) as { score: number };
  console.error = log;
  const p = puzzle as any;
  const game = downhillGameFor(p.level ?? "normal", p.downhillRev, p.parAt);
  const events = new Map(checkInputEvents(decodeInputEvents(parseRun(answer).inputField), game.runTicks, game.inputRanges ?? []).events.map((e) => [e.t, e]));
  let state = game.init(p.seed);
  const course = stateHash(state);
  const sums: number[] = [];
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) {
    state = game.step(state, events.get(t) ?? null);
    sums.push(downhillChecksum(state));
  }
  // How long the replay took is a clock reading, not part of the grade.
  const { diag: _clock, ...extra } = (graded as any).extra ?? {};
  return { score: graded.score, grade: stateHash({ ...graded, extra }), tick: state.tick, course, way: stateHash(sums), end: stateHash(state) };
}
