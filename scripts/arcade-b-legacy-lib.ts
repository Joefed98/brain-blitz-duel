/**
 * What arcade-b-legacy-record writes and arcade-b-legacy-check replays: a stored round of one of the five "Game changes,
 * Arcade B" games (26 Dec 2026: Curl Champ, Downhill, Home Run, Rainbow Bridge, Mahjong Solitaire) on the stamp rooms
 * dealt before it, its input log, the score the server's own grading path stored and a hash of the final state.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { downhillGameFor } from "../src/lib/arcade/downhill";
import { checkInputEvents, decodeInputEvents } from "../src/lib/arcade/engine";
import { parseRun, replayGameFor } from "../src/lib/replay/steppers";
import { stateHash } from "./comebacks-legacy-hash";

export const ARCADE_B_TYPES = ["curling", "downhill", "homerun", "inkbridge", "mahjong"] as const;
export type ArcadeBType = (typeof ARCADE_B_TYPES)[number];
/** The stamp each was dealt on before the change. */
export const ARCADE_B_BEFORE: Readonly<Record<ArcadeBType, readonly [string, number]>> = {
  curling: ["curlRev", 7],
  downhill: ["downhillRev", 3],
  homerun: ["homerunRev", 9],
  inkbridge: ["inkRev", 19],
  mahjong: ["mahjongRev", 6],
};
/** Runs a type at a level: eight scripted, two flawless. */
export const RUNS_A_LEVEL = 10;

export interface ArcadeBRun {
  type: ArcadeBType;
  level: string;
  label: string;
  puzzle: PuzzleData;
  answer: string;
  score: number;
  tick: number;
  hash: string;
}

/** The sim a stored round replays on. */
export function arcadeBGameOf(puzzle: PuzzleData): any {
  const p = puzzle as any;
  if (p.type === "downhill") return downhillGameFor(p.level ?? "normal", p.downhillRev);
  const game = replayGameFor(puzzle);
  if (!game) throw new Error(`no replay for ${p.type}`);
  return game;
}

export function arcadeBOutcome(puzzle: PuzzleData, answer: string): { score: number; tick: number; hash: string } {
  const log = console.error;
  console.error = () => {}; // the scripted logs carry no checkpoints, so the replay notes a desync on every one
  const graded = gradeAnswer(puzzle, answer, 0) as { score: number };
  console.error = log;
  const game = arcadeBGameOf(puzzle);
  const events = new Map(checkInputEvents(decodeInputEvents(parseRun(answer).inputField), game.runTicks, game.inputRanges ?? []).events.map((e) => [e.t, e]));
  let state = game.init((puzzle as any).seed);
  let tick = 0;
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) {
    state = game.step(state, events.get(t) ?? null);
    tick = t;
  }
  return { score: graded.score, tick, hash: stateHash(state) };
}
