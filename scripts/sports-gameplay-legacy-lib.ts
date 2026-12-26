/**
 * What sports-gameplay-legacy-record writes and sports-gameplay-legacy-check replays: a stored round of one of the 12
 * Arcade · Sports games, its input log, the score the server's own grading path stored and a hash of the final state.
 */
import { gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { downhillGameFor } from "../src/lib/arcade/downhill";
import { slipstreamGameFor } from "../src/lib/arcade/slipstream";
import { checkInputEvents, decodeInputEvents } from "../src/lib/arcade/engine";
import { parseRun, replayGameFor } from "../src/lib/replay/steppers";
import { stateHash } from "./comebacks-legacy-hash";

export const SPORTS_TYPES = ["racing", "minigolf", "curling", "pool", "downhill", "slipstream", "puckrush", "alleyroll", "bintoss", "bullseye", "homerun", "freekick"] as const;
export type SportsType = (typeof SPORTS_TYPES)[number];

export interface LegacyRun {
  type: SportsType;
  level: string;
  label: string;
  puzzle: PuzzleData;
  answer: string;
  score: number;
  tick: number;
  hash: string;
}

/** The sim a stored round replays on. Downhill and Slipstream had no stepper source on main; their rev 1 sims are named here. */
/* eslint-disable @typescript-eslint/no-explicit-any */
export function legacyGameOf(puzzle: PuzzleData): any {
  const level = (puzzle as any).level ?? "normal";
  if (puzzle.type === "downhill" && (puzzle as any).downhillRev === 1) return downhillGameFor(level);
  if (puzzle.type === "slipstream" && (puzzle as any).slipstreamRev === 1) return slipstreamGameFor(level);
  const game = replayGameFor(puzzle);
  if (!game) throw new Error(`no replay for ${puzzle.type}`);
  return game;
}

export function outcomeOf(puzzle: PuzzleData, answer: string): { score: number; tick: number; hash: string } {
  const log = console.error;
  console.error = () => {}; // the scripted logs carry no checkpoints, so the replay notes a desync on every one
  const graded = gradeAnswer(puzzle, answer, 0) as { score: number };
  console.error = log;
  const game = legacyGameOf(puzzle);
  const events = new Map(checkInputEvents(decodeInputEvents(parseRun(answer).inputField), game.runTicks, game.inputRanges ?? []).events.map((e) => [e.t, e]));
  let state = game.init((puzzle as any).seed);
  let tick = 0;
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) {
    state = game.step(state, events.get(t) ?? null);
    tick = t;
  }
  return { score: graded.score, tick, hash: stateHash(state) };
}
