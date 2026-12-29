/**
 * What sports-2-controls-legacy-record writes and sports-2-controls-legacy-check replays: a stored round of one of the four
 * Sports 2 games on the stamp the December gameplay batch dealt, its input log, the score the server's own grading path
 * stored and a hash of the final state.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { downhillGameFor } from "../src/lib/arcade/downhill";
import { checkInputEvents, decodeInputEvents } from "../src/lib/arcade/engine";
import { parseRun, replayGameFor } from "../src/lib/replay/steppers";
import { stateHash } from "./comebacks-legacy-hash";

export const CONTROLS_TYPES = ["bintoss", "freekick", "curling", "downhill"] as const;
export type ControlsType = (typeof CONTROLS_TYPES)[number];

export interface ControlsLegacyRun {
  type: ControlsType;
  level: string;
  label: string;
  puzzle: PuzzleData;
  answer: string;
  score: number;
  tick: number;
  hash: string;
}

/** The sim a stored round replays on (Downhill has no replay stepper). */
export function controlsGameOf(puzzle: PuzzleData): any {
  const p = puzzle as any;
  if (p.type === "downhill") return downhillGameFor(p.level ?? "normal", p.downhillRev);
  const game = replayGameFor(puzzle);
  if (!game) throw new Error(`no replay for ${p.type}`);
  return game;
}

export function controlsOutcomeOf(puzzle: PuzzleData, answer: string): { score: number; tick: number; hash: string } {
  const log = console.error;
  console.error = () => {}; // the scripted logs carry no checkpoints, so the replay notes a desync on every one
  const graded = gradeAnswer(puzzle, answer, 0) as { score: number };
  console.error = log;
  const game = controlsGameOf(puzzle);
  const events = new Map(checkInputEvents(decodeInputEvents(parseRun(answer).inputField), game.runTicks, game.inputRanges ?? []).events.map((e) => [e.t, e]));
  let state = game.init((puzzle as any).seed);
  let tick = 0;
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) {
    state = game.step(state, events.get(t) ?? null);
    tick = t;
  }
  return { score: graded.score, tick, hash: stateHash(state) };
}
