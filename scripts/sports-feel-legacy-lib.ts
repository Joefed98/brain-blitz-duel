/**
 * What sports-feel-legacy-record writes and sports-feel-legacy-check replays: a stored round of one of the four "Sports
 * feel" games (30 Dec 2026: Flightpath, Top Bins, Curl Champ, Ringer) on the stamp rooms dealt before it, its input log,
 * the score the server's own grading path stored and a hash of the final state.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { gradeAnswer } from "../src/lib/duel/generate.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { checkInputEvents, decodeInputEvents } from "../src/lib/arcade/engine";
import { parseRun, replayGameFor } from "../src/lib/replay/steppers";
import { stateHash } from "./comebacks-legacy-hash";

export const FEEL_TYPES = ["bullseye", "freekick", "curling", "alleyroll"] as const;
export type FeelType = (typeof FEEL_TYPES)[number];
/** The stamp each was dealt on before the change. */
export const FEEL_BEFORE: Readonly<Record<FeelType, readonly [string, number]>> = {
  bullseye: ["bullRev", 11],
  freekick: ["freekickRev", 10],
  curling: ["curlRev", 8],
  alleyroll: ["alleyRollRev", 4],
};
/** Runs a type at a level: eight scripted, two flawless. */
export const RUNS_A_LEVEL = 10;

export interface FeelRun {
  type: FeelType;
  level: string;
  label: string;
  puzzle: PuzzleData;
  answer: string;
  score: number;
  tick: number;
  hash: string;
}

/** The sim a stored round replays on. */
export function feelGameOf(puzzle: PuzzleData): any {
  const p = puzzle as any;
  const game = replayGameFor(puzzle);
  if (!game) throw new Error(`no replay for ${p.type}`);
  return game;
}

export function feelOutcome(puzzle: PuzzleData, answer: string): { score: number; tick: number; hash: string } {
  const log = console.error;
  console.error = () => {}; // the scripted logs carry no checkpoints, so the replay notes a desync on every one
  const graded = gradeAnswer(puzzle, answer, 0) as { score: number };
  console.error = log;
  const game = feelGameOf(puzzle);
  const events = new Map(checkInputEvents(decodeInputEvents(parseRun(answer).inputField), game.runTicks, game.inputRanges ?? []).events.map((e) => [e.t, e]));
  let state = game.init((puzzle as any).seed);
  let tick = 0;
  for (let t = 1; t <= game.runTicks && !game.isOver(state); t++) {
    state = game.step(state, events.get(t) ?? null);
    tick = t;
  }
  return { score: graded.score, tick, hash: stateHash(state) };
}
